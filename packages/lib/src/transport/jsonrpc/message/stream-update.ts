import type { JsonRpcStreamUpdateNotification } from '../types.js';

export function createStreamUpdate(
	method: string,
	requestId: number,
	body: unknown,
): JsonRpcStreamUpdateNotification {
	return {
		jsonrpc: '2.0',
		method: `${method}/update`,
		params: { requestId, body },
	};
}
