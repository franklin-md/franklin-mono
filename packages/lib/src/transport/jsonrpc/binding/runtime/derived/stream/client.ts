import type {
	EventHandler,
	NotificationHandler,
	Transport,
} from '../../../../../../proxy/index.js';

// stream() is an event for server-to-client chunks plus a notification for
// client-to-server chunks. The event's request opens the stream, its
// completion is the server closing, and cancelling it is the client closing.
export function bindTransport(
	read: EventHandler,
	write: NotificationHandler,
): Transport {
	const iterator = read()[Symbol.asyncIterator]();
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
		if (notifyPeer) void iterator.return?.();
	};

	const readable = new ReadableStream<unknown>({
		start(nextController) {
			controller = nextController;
			void (async () => {
				try {
					for (;;) {
						const step = await iterator.next();
						if (step.done || closed) break;
						nextController.enqueue(step.value);
					}
				} catch {
					// The stream ended with its connection.
				}
				close(false);
			})();
		},
		cancel() {
			close(true);
		},
	});

	const writable = new WritableStream<unknown>({
		async write(chunk) {
			if (closed) throw new Error('Stream is closed');
			await write(chunk);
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
