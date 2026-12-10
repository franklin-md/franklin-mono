import type { EventHandler, OnHandler } from '../../../../../../proxy/index.js';
import { consume } from '../consume.js';

// on() is an event consumed by a callback; unsubscribing cancels it.
export function bindOn(event: EventHandler): OnHandler {
	return (callback: (data: unknown) => void) => {
		const iterator = event()[Symbol.asyncIterator]();

		// As with a local listener, a throwing callback loses only that
		// event; the subscription keeps running.
		const deliver = (data: unknown) => {
			try {
				callback(data);
			} catch (error: unknown) {
				console.error(error);
			}
		};

		void consume(iterator, deliver).catch(() => {
			// The subscription ended with its connection.
		});

		return () => {
			void iterator.return?.();
		};
	};
}
