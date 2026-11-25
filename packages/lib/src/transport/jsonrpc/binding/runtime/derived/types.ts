import type {
	EventHandler,
	MethodHandler,
	NotificationHandler,
} from '../../../../../proxy/index.js';

// The descriptors a runtime must implement natively for on(), stream() and
// resource() to be defined on top of it.
export interface BaseProxyRuntime {
	bindNamespace(key: string): BaseProxyRuntime;
	bindMethod(): MethodHandler;
	bindNotification(): NotificationHandler;
	bindEvent(): EventHandler;
}

export interface BaseServerRuntime {
	registerNamespace(key: string): BaseServerRuntime;
	registerMethod(handler: MethodHandler): () => void;
	registerNotification(handler: NotificationHandler): () => void;
	registerEvent(handler: EventHandler): () => void;
}
