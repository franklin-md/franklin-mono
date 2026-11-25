import type { Duplex } from '@franklin/lib/transport';

import type { IpcBridge } from './bridge.js';
import { isIpcPacket } from './packet.js';

export function connectIpcDuplex<R, W = R>(bridge: IpcBridge): Duplex<R, W> {
	const session = crypto.randomUUID();
	let controller: ReadableStreamDefaultController<R> | null = null;
	let closed = false;

	const close = (notifyPeer: boolean) => {
		if (closed) return;
		closed = true;
		unsubscribe();
		try {
			controller?.close();
		} catch {
			// ReadableStream controllers throw if already closed.
		}
		if (notifyPeer) bridge.send({ kind: 'close', session });
	};

	const readable = new ReadableStream<R>({
		start(nextController) {
			controller = nextController;
		},
		cancel() {
			close(true);
		},
	});

	const unsubscribe = bridge.subscribe((packet) => {
		if (closed || !isIpcPacket(packet) || packet.session !== session) return;
		if (packet.kind === 'data') controller?.enqueue(packet.data as R);
		if (packet.kind === 'close') close(false);
	});
	// Subscribed first, so main can never push before the renderer listens.
	bridge.send({ kind: 'open', session });

	const writable = new WritableStream<W>({
		write(data) {
			if (closed) throw new Error('IPC duplex is closed');
			bridge.send({ kind: 'data', session, data });
		},
		close() {
			close(true);
		},
		abort() {
			close(true);
		},
	});

	return {
		readable,
		writable,
		dispose: () => {
			close(true);
			return Promise.resolve();
		},
	};
}
