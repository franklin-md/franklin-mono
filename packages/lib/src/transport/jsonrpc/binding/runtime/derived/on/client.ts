import type { EventHandler, OnHandler } from '../../../../../../proxy/index.js';
import { consume } from '../consume.js';

// on() is an event consumed by a callback; unsubscribing cancels it.
export function bindOn(event: EventHandler): OnHandler {
	return (callback: (data: unknown) => void) => {
		const iterator = event()[Symbol.asyncIterator]();

		// A throwing callback ends the subscription, so the server stops
		// sending; after a connection failure this is a no-op.
		void consume(iterator, callback).catch(() => iterator.return?.());

		return () => {
			void iterator.return?.();
		};
	};
}
