import type {
	ProxyRuntime,
	MethodHandler,
	NotificationHandler,
	EventHandler,
	OnHandler,
	ResourceBinding,
	Transport,
} from '../../../../../proxy/index.js';
import { createNotification } from '../../../message/notification.js';
import { createRequest } from '../../../message/request.js';
import { createStreamCancel } from '../../../message/stream-cancel.js';
import type { JsonRpcMessage } from '../../../types.js';
import { isNotification, isResponse } from '../../../types.js';
import { AsyncEventQueue } from '../../event-queue.js';
import { bindOn } from '../native/on/client.js';
import { bindResource } from '../native/resource/client.js';
import { bindTransport } from '../native/stream/client.js';
import { encodeParams } from '../params/encode.js';
import type { ClientBindingState, PendingRequest } from '../types.js';
import { call } from './call.js';
import { handleResponseForRequest } from './dispatch/request.js';
import {
	handleResponseForStream,
	handleStreamUpdateNotification,
} from './dispatch/stream.js';
import { closePending } from '../util.js';

export class JsonRpcProxyRuntime implements ProxyRuntime {
	private readonly state: ClientBindingState;
	private readonly prefix: string;

	constructor(
		send: (message: JsonRpcMessage) => void,
		prefix?: string,
		state?: ClientBindingState,
	) {
		this.prefix = prefix ?? '';
		this.state = state ?? {
			send,
			nextId: 0,
			pendingRequests: new Map<number, PendingRequest>(),
			pendingStreams: new Map<number, AsyncEventQueue<unknown>>(),
			routes: new Map<string, (params: unknown) => void>(),
			closed: false,
		};
	}

	bindNamespace(key: string): JsonRpcProxyRuntime {
		const childPrefix = this.prefix ? `${this.prefix}/${key}` : key;
		return new JsonRpcProxyRuntime(this.state.send, childPrefix, this.state);
	}

	bindMethod(): MethodHandler {
		const methodName = this.prefix;
		return (...args: unknown[]) =>
			call(this.state, methodName, encodeParams(args));
	}

	bindNotification(): NotificationHandler {
		const methodName = this.prefix;
		return (...args: unknown[]) => {
			this.state.send(createNotification(methodName, encodeParams(args)));
			return Promise.resolve();
		};
	}

	bindEvent(): EventHandler {
		const methodName = this.prefix;
		return (...args: unknown[]) => {
			const id = this.state.nextId++;
			// TODO: Do we actually want this stream cancel mechanism?
			const queue = new AsyncEventQueue<unknown>(() => {
				this.state.send(createStreamCancel(id));
				this.state.pendingStreams.delete(id);
			});
			this.state.pendingStreams.set(id, queue);
			this.state.send(createRequest(id, methodName, encodeParams(args)));
			return queue;
		};
	}

	bindOn(): OnHandler {
		return bindOn(this.state, this.prefix);
	}

	bindTransport(): Transport {
		return bindTransport(this.state, this.prefix);
	}

	bindResource(): ResourceBinding {
		return bindResource(
			this.state,
			this.prefix,
			(prefix) => new JsonRpcProxyRuntime(this.state.send, prefix, this.state),
		);
	}

	handleMessage(msg: JsonRpcMessage): boolean {
		if (isResponse(msg)) {
			if (handleResponseForStream(this.state, msg)) return true;
			if (handleResponseForRequest(this.state, msg)) return true;
			return false;
		}
		if (isNotification(msg)) {
			const route = this.state.routes.get(msg.method);
			if (route) {
				route(msg.params);
				return true;
			}
		}
		if (handleStreamUpdateNotification(this.state, msg)) return true;
		return false;
	}

	close(): void {
		closePending(this.state, new Error('Connection closed'));
	}
}
