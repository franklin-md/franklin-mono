import type { Duplex } from '@franklin/lib/transport';

import type { IpcPacket } from './packet.js';

export interface IpcSession<R, W> {
	id: string;
	duplex: Duplex<R, W>;
	receive(data: unknown): void;
	end(notifyPeer: boolean): void;
}

interface IpcSessionOptions {
	// Main drops writes after the session ends, because teardown still writes
	// to a renderer document that may be gone. The renderer rejects them.
	lateWrites: 'drop' | 'reject';
	onEnd?: () => void;
}

// One renderer document's duplex, carried as IPC packets; main and the
// renderer each hold one end. Ending it locally sends a close packet;
// end(false) is for when the peer has already gone.
export function createIpcSession<R, W = R>(
	id: string,
	send: (packet: IpcPacket) => void,
	{ lateWrites, onEnd }: IpcSessionOptions,
): IpcSession<R, W> {
	let controller: ReadableStreamDefaultController<R> | null = null;
	let ended = false;

	const end = (notifyPeer: boolean) => {
		if (ended) return;
		ended = true;
		onEnd?.();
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
			if (ended) {
				if (lateWrites === 'drop') return;
				throw new Error('IPC duplex is closed');
			}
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
