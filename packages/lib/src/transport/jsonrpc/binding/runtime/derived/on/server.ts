import type { EventHandler, OnHandler } from '../../../../../../proxy/index.js';
import { AsyncEventQueue } from '../../../event-queue.js';

// on() is served as an event. Every remote subscription gets its own queue,
// fed by its own local listener.
export function registerOn(
	registerEvent: (handler: EventHandler) => () => void,
	handler: OnHandler,
): () => void {
	const subscriptions = new Set<AsyncEventQueue<unknown>>();

	// Runs once per remote subscription, not when the endpoint registers.
	const subscribe = () => {
		// The queue ends when the client unsubscribes or the endpoint
		// unregisters. That is always after removeListener below is assigned.
		const queue = new AsyncEventQueue<unknown>(() => {
			subscriptions.delete(queue);
			removeListener();
		});
		const removeListener = handler((data) => {
			queue.push(data);
		});
		subscriptions.add(queue);
		return queue;
	};

	const unregister = registerEvent(subscribe);

	return () => {
		unregister();
		// Iterate a copy: ending a queue removes it from the set.
		for (const queue of [...subscriptions]) void queue.return();
	};
}
