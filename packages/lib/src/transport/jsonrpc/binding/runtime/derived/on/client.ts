import type { EventHandler, OnHandler } from '../../../../../../proxy/index.js';

// on() is an event consumed by a callback; unsubscribing cancels it.
export function bindOn(event: EventHandler): OnHandler {
	return (callback: (data: unknown) => void) => {
		const iterator = event()[Symbol.asyncIterator]();

		void (async () => {
			try {
				for (;;) {
					const step = await iterator.next();
					if (step.done) return;
					callback(step.value);
				}
			} catch {
				// The subscription ended with its connection.
			}
		})();

		return () => {
			void iterator.return?.();
		};
	};
}
