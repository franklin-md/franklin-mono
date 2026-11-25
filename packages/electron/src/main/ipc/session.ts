import type { Duplex } from '@franklin/lib/transport';
import type { WebContents } from 'electron';

import type { IpcPacket } from '../../shared/ipc/packet.js';

export interface IpcSession<R, W> {
	id: string;
	duplex: Duplex<R, W>;
	receive(data: unknown): void;
	end(notifyPeer: boolean): void;
}

export function createIpcSession<R, W = R>(
	webContents: WebContents,
	channel: string,
	id: string,
): IpcSession<R, W> {
	let controller: ReadableStreamDefaultController<R> | null = null;
	let ended = false;

	const send = (packet: IpcPacket) => {
		if (!webContents.isDestroyed()) webContents.send(channel, packet);
	};

	const end = (notifyPeer: boolean) => {
		if (ended) return;
		ended = true;
		try {
			controller?.close();
		} catch {
			// ReadableStream controllers throw if already closed.
		}
		if (notifyPeer) send({ kind: 'close', session: id });
	};

	const readable = new ReadableStream<R>({
		start(nextController) {
			controller = nextController;
		},
		cancel() {
			end(true);
		},
	});

	const writable = new WritableStream<W>({
		write(data) {
			// The renderer document is gone; teardown writes have no reader.
			if (ended) return;
			send({ kind: 'data', session: id, data });
		},
		close() {
			end(true);
		},
		abort() {
			end(true);
		},
	});

	return {
		id,
		duplex: {
			readable,
			writable,
			dispose: () => {
				end(true);
				return Promise.resolve();
			},
		},
		receive(data) {
			if (!ended) controller?.enqueue(data as R);
		},
		end,
	};
}
