import type { OnHandler } from '../../../../../../proxy/index.js';
import { createNotification } from '../../../../message/notification.js';
import { register } from '../../server/register.js';
import type { ServerBindingState } from '../../types.js';
import { createPaths } from '../paths.js';

export function registerOn(
	state: ServerBindingState,
	prefix: string,
	handler: OnHandler,
): () => void {
	const paths = createPaths(prefix);
	const subscriptions = new Map<number, () => void>();

	const offSubscribe = register(state, paths.forOnSubscribe(), {
		kind: 'notification',
		handler: async (params: unknown) => {
			const { id } = params as { id: number };
			const push = (data: unknown) => {
				state.send(createNotification(paths.forOnEvent(id), data));
			};
			subscriptions.set(id, handler(push));
		},
	});

	const offUnsubscribe = register(state, paths.forOnUnsubscribe(), {
		kind: 'notification',
		handler: async (params: unknown) => {
			const { id } = params as { id: number };
			const unsub = subscriptions.get(id);
			if (unsub) {
				unsub();
				subscriptions.delete(id);
			}
		},
	});

	return () => {
		for (const unsub of subscriptions.values()) unsub();
		subscriptions.clear();
		offSubscribe();
		offUnsubscribe();
	};
}
