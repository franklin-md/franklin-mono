import type { JsonRpcStreamCancelNotification } from '../types.js';

export function createStreamCancel(
	requestId: number,
): JsonRpcStreamCancelNotification {
	return { jsonrpc: '2.0', method: '$/stream/cancel', params: { requestId } };
}
