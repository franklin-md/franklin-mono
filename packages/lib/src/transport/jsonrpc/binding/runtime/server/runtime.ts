import type {
	ServerRuntime as IServerRuntime,
	MethodHandler,
	NotificationHandler,
	EventHandler,
	OnHandler,
	ResourceFactory,
	Transport,
} from '../../../../../proxy/index.js';
import { createFailure } from '../../../message/failure.js';
import { createStreamUpdate } from '../../../message/stream-update.js';
import { createSuccess } from '../../../message/success.js';
import type { JsonRpcMessage } from '../../../types.js';
import {
	isRequest,
	isNotification,
	isStreamCancelNotification,
} from '../../../types.js';
import { registerOn } from '../native/on/server.js';
import { registerResource } from '../native/resource/server.js';
import { registerTransport } from '../native/stream/server.js';
import { decodeParams } from '../params/decode.js';
import type { ServerBindingState } from '../types.js';
import { toErrorPayload } from '../util.js';
import { register } from './register.js';

interface CursorOptions {
	onStreamRemoteClose?: () => Promise<void>;
}

export class JsonRpcServerRuntime implements IServerRuntime {
	private readonly state: ServerBindingState;
	private readonly prefix: string;
	private readonly options: CursorOptions;

	constructor(
		send: (message: JsonRpcMessage) => void,
		onError: (error: unknown) => void,
		prefix?: string,
		state?: ServerBindingState,
		options?: CursorOptions,
	) {
		this.prefix = prefix ?? '';
		this.options = options ?? {};
		this.state = state ?? {
			send,
			onError,
			handlers: new Map(),
			activeStreams: new Map(),
			nextLeaseId: 0,
		};
	}

	registerNamespace(key: string): JsonRpcServerRuntime {
		const childPrefix = this.prefix ? `${this.prefix}/${key}` : key;
		return this.cursor(childPrefix, this.options);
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

	registerOn(handler: OnHandler): () => void {
		return registerOn(this.state, this.prefix, handler);
	}

	// TODO: rename to registerTransport when stream() descriptor is renamed
	registerTransport(transport: Transport): () => Promise<void> {
		return registerTransport(
			this.state,
			this.prefix,
			transport,
			this.options.onStreamRemoteClose,
		);
	}

	registerResource(factory: ResourceFactory): () => Promise<void> {
		return registerResource(
			this.state,
			this.prefix,
			factory,
			(prefix, onStreamRemoteClose) =>
				this.cursor(prefix, { onStreamRemoteClose }),
		);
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

	private cursor(prefix: string, options: CursorOptions): JsonRpcServerRuntime {
		return new JsonRpcServerRuntime(
			this.state.send,
			this.state.onError,
			prefix,
			this.state,
			options,
		);
	}

	private dispatchRequest(
		id: number,
		params: unknown,
		handler: MethodHandler,
	): void {
		void Promise.resolve(handler(...decodeParams(params))).then(
			(result) => this.state.send(createSuccess(id, result)),
			(error: unknown) =>
				this.state.send(createFailure(id, toErrorPayload(error))),
		);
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
