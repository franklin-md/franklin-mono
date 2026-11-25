import type { JsonRpcErrorPayload, JsonRpcErrorResponse } from '../types.js';

export function createFailure(
	id: number,
	error: JsonRpcErrorPayload,
): JsonRpcErrorResponse {
	return { jsonrpc: '2.0', id, error };
}
