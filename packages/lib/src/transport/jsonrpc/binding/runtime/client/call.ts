import { createRequest } from '../../../message.js';
import type { ClientBindingState } from '../types.js';
import { connectionClosedError } from '../util.js';

export function call(
	state: ClientBindingState,
	method: string,
	params: unknown,
): Promise<unknown> {
	if (state.closed) return Promise.reject(connectionClosedError());
	const id = state.nextId++;
	return new Promise<unknown>((resolve, reject) => {
		state.pendingRequests.set(id, { resolve, reject });
		state.send(createRequest(id, method, params));
	});
}
