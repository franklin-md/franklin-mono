import type { EventHandler, OnHandler } from '../../../../../../proxy/index.js';
import { consume } from '../consume.js';

// on() is an event consumed by a callback; unsubscribing cancels it.
export function bindOn(event: EventHandler): OnHandler {
	return (callback: (data: unknown) => void) => {
		const iterator = event()[Symbol.asyncIterator]();

		void consume(iterator, callback).catch(() => {
			// The subscription ended with its connection.
		});

		return () => {
			void iterator.return?.();
		};
	};
}
