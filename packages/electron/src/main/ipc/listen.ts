import type { Duplex } from '@franklin/lib/transport';
import type { IpcMainEvent, WebContents } from 'electron';

import { isIpcPacket, type IpcPacket } from '../../shared/ipc/packet.js';
import { createIpcSession, type IpcSession } from '../../shared/ipc/session.js';

interface ActiveSession<R, W> {
	session: IpcSession<R, W>;
	teardown(): Promise<void>;
}

/**
 * Serves one duplex per renderer document on a reserved IPC channel.
 *
 * `onSession` runs each time a renderer document connects and returns the
 * teardown for whatever it bound to that duplex. A reload, a crash, or the
 * window closing ends the session and runs its teardown.
 */
export function listenIpcDuplex<R, W = R>(
	webContents: WebContents,
	channel: string,
	onSession: (duplex: Duplex<R, W>) => () => Promise<void>,
): () => Promise<void> {
	let active: ActiveSession<R, W> | null = null;

	const send = (packet: IpcPacket) => {
		if (!webContents.isDestroyed()) webContents.send(channel, packet);
	};

	const end = async (notifyPeer: boolean) => {
		const ending = active;
		if (!ending) return;
		active = null;
		// A renderer that is already gone must not receive teardown traffic.
		if (!notifyPeer) ending.session.end(false);
		await ending.teardown();
		ending.session.end(notifyPeer);
	};

	const endSilently = () => {
		void end(false).catch(console.error);
	};

	const onPacket = (_event: IpcMainEvent, packet: unknown) => {
		if (!isIpcPacket(packet)) return;
		if (packet.kind === 'open') {
			if (active?.session.id === packet.session) return;
			endSilently();
			const session = createIpcSession<R, W>(packet.session, send, {
				lateWrites: 'drop',
			});
			active = { session, teardown: onSession(session.duplex) };
			return;
		}
		if (packet.session !== active?.session.id) return;
		if (packet.kind === 'data') active.session.receive(packet.data);
		else endSilently();
	};

	webContents.ipc.on(channel, onPacket);
	webContents.on('destroyed', endSilently);
	webContents.on('render-process-gone', endSilently);

	return async () => {
		if (!webContents.isDestroyed()) {
			webContents.ipc.removeListener(channel, onPacket);
			webContents.removeListener('destroyed', endSilently);
			webContents.removeListener('render-process-gone', endSilently);
		}
		await end(true);
	};
}
