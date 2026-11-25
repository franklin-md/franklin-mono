import type { JsonRpcNotification } from '../types.js';

export function createNotification(
	method: string,
	params: unknown,
): JsonRpcNotification {
	return { jsonrpc: '2.0', method, params };
}
