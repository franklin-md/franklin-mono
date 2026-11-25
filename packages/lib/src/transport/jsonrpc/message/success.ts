import type { JsonRpcSuccess } from '../types.js';

export function createSuccess(id: number, result: unknown): JsonRpcSuccess {
	return { jsonrpc: '2.0', id, result };
}
