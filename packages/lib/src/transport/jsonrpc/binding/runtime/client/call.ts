import { createRequest } from '../../../message/request.js';
import type { ClientBindingState } from '../types.js';

export function call(
	state: ClientBindingState,
	method: string,
	params: unknown,
): Promise<unknown> {
	if (state.closed) return Promise.reject(new Error('Connection closed'));
	const id = state.nextId++;
	return new Promise<unknown>((resolve, reject) => {
		state.pendingRequests.set(id, { resolve, reject });
		state.send(createRequest(id, method, params));
	});
}
