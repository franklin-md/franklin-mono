import type { EventHandler, OnHandler } from '../../../../../../proxy/index.js';
import { AsyncEventQueue } from '../../../event-queue.js';

export function registerOn(
	registerEvent: (handler: EventHandler) => () => void,
	handler: OnHandler,
): () => void {
	const live = new Set<AsyncEventQueue<unknown>>();

	const unregister = registerEvent(() => {
		const queue = new AsyncEventQueue<unknown>(() => {
			live.delete(queue);
			unsubscribe();
		});
		const unsubscribe = handler((data) => {
			queue.push(data);
		});
		live.add(queue);
		return queue;
	});

	return () => {
		unregister();
		for (const queue of [...live]) void queue.return();
	};
}
