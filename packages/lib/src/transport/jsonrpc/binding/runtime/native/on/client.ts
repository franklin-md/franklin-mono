import type { OnHandler } from '../../../../../../proxy/index.js';
import { createNotification } from '../../../../message/notification.js';
import type { ClientBindingState } from '../../types.js';
import { createPaths } from '../paths.js';

export function bindOn(state: ClientBindingState, prefix: string): OnHandler {
	const paths = createPaths(prefix);
	return (callback: (data: unknown) => void) => {
		const id = state.nextId++;
		const eventPath = paths.forOnEvent(id);
		state.routes.set(eventPath, callback);
		state.send(createNotification(paths.forOnSubscribe(), { id }));
		return () => {
			state.routes.delete(eventPath);
			state.send(createNotification(paths.forOnUnsubscribe(), { id }));
		};
	};
}
