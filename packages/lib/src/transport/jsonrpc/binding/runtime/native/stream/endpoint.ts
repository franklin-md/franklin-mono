import type { Duplex } from '../../../../../streams/types.js';
import type { StreamFrame } from './frame.js';

export interface StreamEndpoint {
	duplex: Duplex<unknown, unknown>;
	receive(frame: StreamFrame): void;
}

export interface StreamEndpointOptions {
	send(frame: StreamFrame): void;
	onRemoteClose?(): void;
	onClose?(): void;
}

// One end of a logical stream carried inside the outer JSON-RPC duplex.
// Closing either direction closes the whole stream, locally and remotely.
export function createStreamEndpoint(
	options: StreamEndpointOptions,
): StreamEndpoint {
	let controller: ReadableStreamDefaultController<unknown> | null = null;
	let closed = false;

	const close = (notifyPeer: boolean) => {
		if (closed) return;
		closed = true;
		try {
			controller?.close();
		} catch {
			// ReadableStream controllers throw if already closed.
		}
		if (notifyPeer) options.send({ kind: 'close' });
		options.onClose?.();
	};

	const readable = new ReadableStream<unknown>({
		start(nextController) {
			controller = nextController;
		},
		cancel() {
			close(true);
		},
	});

	const writable = new WritableStream<unknown>({
		write(data) {
			if (closed) throw new Error('Stream is closed');
			options.send({ kind: 'data', data });
		},
		close() {
			close(true);
		},
		abort() {
			close(true);
		},
	});

	return {
		duplex: {
			readable,
			writable,
			dispose: () => {
				close(true);
				return Promise.resolve();
			},
		},
		receive(frame) {
			if (closed) return;
			if (frame.kind === 'data') {
				controller?.enqueue(frame.data);
				return;
			}
			if (frame.kind === 'close') {
				close(false);
				options.onRemoteClose?.();
			}
		},
	};
}
