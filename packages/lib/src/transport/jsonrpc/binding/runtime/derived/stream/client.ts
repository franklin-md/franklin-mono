import type {
	EventHandler,
	NotificationHandler,
	Transport,
} from '../../../../../../proxy/index.js';
import { consume } from '../consume.js';

// stream() is an event for server-to-client chunks plus a notification for
// client-to-server chunks. The event's request opens the stream, its
// completion is the server closing, and cancelling it is the client closing.
export function bindTransport(
	read: EventHandler,
	write: NotificationHandler,
): Transport {
	const iterator = read()[Symbol.asyncIterator]();
	let controller: ReadableStreamDefaultController<unknown> | undefined;

	const endRead = () => {
		controller?.close();
		controller = undefined;
	};
	const cancel = () => {
		if (!controller) return;
		controller = undefined;
		void iterator.return?.();
	};
	const close = () => {
		controller?.close();
		cancel();
	};

	const readable = new ReadableStream<unknown>({
		start(nextController) {
			controller = nextController;
			// A chunk that arrives after a local close is dropped.
			void consume(iterator, (chunk) => controller?.enqueue(chunk)).then(
				endRead,
				endRead,
			);
		},
		cancel,
	});

	return {
		readable,
		writable: new WritableStream<unknown>({
			write(chunk) {
				if (!controller) throw new Error('Stream is closed');
				return write(chunk);
			},
			close,
			abort: close,
		}),
		dispose: async () => close(),
	};
}
