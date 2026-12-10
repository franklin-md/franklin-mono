import type {
	ServerRuntime as IServerRuntime,
	MethodHandler,
	NotificationHandler,
	EventHandler,
} from '../../../../../proxy/index.js';
import {
	createFailure,
	createStreamUpdate,
	createSuccess,
} from '../../../message.js';
import type { JsonRpcMessage } from '../../../types.js';
import {
	isRequest,
	isNotification,
	isStreamCancelNotification,
} from '../../../types.js';
import { decodeParams } from '../params/decode.js';
import type { ServerBindingState } from '../types.js';
import { toErrorPayload } from '../util.js';
import { register } from './register.js';

export class JsonRpcServerRuntime implements IServerRuntime {
	private readonly state: ServerBindingState;
	private readonly prefix: string;

	constructor(
		send: (message: JsonRpcMessage) => void,
		onError: (error: unknown) => void,
		prefix?: string,
		state?: ServerBindingState,
	) {
		this.prefix = prefix ?? '';
		this.state = state ?? {
			send,
			onError,
			handlers: new Map(),
			activeStreams: new Map(),
		};
	}

	registerNamespace(key: string): JsonRpcServerRuntime {
		const childPrefix = this.prefix ? `${this.prefix}/${key}` : key;
		return new JsonRpcServerRuntime(
			this.state.send,
			this.state.onError,
			childPrefix,
			this.state,
		);
	}

	registerMethod(handler: MethodHandler): () => void {
		return register(this.state, this.prefix, { kind: 'request', handler });
	}

	registerNotification(handler: NotificationHandler): () => void {
		return register(this.state, this.prefix, {
			kind: 'notification',
			handler,
		});
	}

	registerEvent(handler: EventHandler): () => void {
		return register(this.state, this.prefix, { kind: 'event', handler });
	}

	handleMessage(msg: JsonRpcMessage): boolean {
		// Stream cancel is handler-independent
		if (isStreamCancelNotification(msg)) {
			const iterator = this.state.activeStreams.get(msg.params.requestId);
			if (!iterator) return true;
			void iterator.return?.();
			this.state.activeStreams.delete(msg.params.requestId);
			return true;
		}

		if (isRequest(msg)) {
			const registered = this.state.handlers.get(msg.method);
			if (!registered) return false;

			if (registered.kind === 'request') {
				this.dispatchRequest(msg.id, msg.params, registered.handler);
				return true;
			}
			if (registered.kind === 'event') {
				this.dispatchStream(msg.id, msg.method, msg.params, registered.handler);
				return true;
			}
			return false;
		}

		if (isNotification(msg)) {
			const registered = this.state.handlers.get(msg.method);
			if (!registered || registered.kind !== 'notification') return false;
			void Promise.resolve(
				registered.handler(...decodeParams(msg.params)),
			).catch((error: unknown) => {
				this.state.onError(error);
			});
			return true;
		}

		return false;
	}

	close(): void {
		for (const [, iterator] of this.state.activeStreams) {
			void iterator.return?.();
		}
		this.state.activeStreams.clear();
	}

	private dispatchRequest(
		id: number,
		params: unknown,
		handler: MethodHandler,
	): void {
		void (async () => {
			try {
				const result = await handler(...decodeParams(params));
				this.state.send(createSuccess(id, result));
			} catch (error: unknown) {
				// Also covers a result that cannot be sent, so the caller is
				// answered instead of waiting forever.
				this.state.send(createFailure(id, toErrorPayload(error)));
			}
		})();
	}

	private dispatchStream(
		requestId: number,
		method: string,
		params: unknown,
		handler: EventHandler,
	): void {
		const iterator = handler(...decodeParams(params))[Symbol.asyncIterator]();
		this.state.activeStreams.set(requestId, iterator);

		void (async () => {
			try {
				for (;;) {
					const step = await iterator.next();
					if (step.done) {
						this.state.send(createSuccess(requestId, null));
						return;
					}
					this.state.send(createStreamUpdate(method, requestId, step.value));
				}
			} catch (error: unknown) {
				this.state.send(createFailure(requestId, toErrorPayload(error)));
			} finally {
				this.state.activeStreams.delete(requestId);
			}
		})();
	}
}
