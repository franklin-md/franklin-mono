import type { JsonRpcRequest } from '../types.js';

export function createRequest(
	id: number,
	method: string,
	params: unknown,
): JsonRpcRequest {
	return { jsonrpc: '2.0', id, method, params };
}
