import type {
	JsonRpcErrorPayload,
	JsonRpcErrorResponse,
	JsonRpcNotification,
	JsonRpcRequest,
	JsonRpcStreamCancelNotification,
	JsonRpcStreamUpdateNotification,
	JsonRpcSuccess,
} from './types.js';

export function createRequest(
	id: number,
	method: string,
	params: unknown,
): JsonRpcRequest {
	return { jsonrpc: '2.0', id, method, params };
}

export function createNotification(
	method: string,
	params: unknown,
): JsonRpcNotification {
	return { jsonrpc: '2.0', method, params };
}

export function createSuccess(id: number, result: unknown): JsonRpcSuccess {
	return { jsonrpc: '2.0', id, result };
}

export function createFailure(
	id: number,
	error: JsonRpcErrorPayload,
): JsonRpcErrorResponse {
	return { jsonrpc: '2.0', id, error };
}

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

export function createStreamCancel(
	requestId: number,
): JsonRpcStreamCancelNotification {
	return { jsonrpc: '2.0', method: '$/stream/cancel', params: { requestId } };
}
