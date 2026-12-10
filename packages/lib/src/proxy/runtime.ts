import type {
	MethodHandler,
	NotificationHandler,
	EventHandler,
	OnHandler,
	Transport,
} from './types.js';
import type { ResourceBinding, ResourceFactory } from './resource.js';

// TODO: registerNamespace etc should be optional too
export interface ServerRuntime {
	// The key for the field within the namespace
	registerNamespace(key: string): ServerRuntime;

	registerMethod?(handler: MethodHandler): () => void;

	registerNotification?(handler: NotificationHandler): () => void;

	registerEvent?(handler: EventHandler): () => void;

	registerOn?(handler: OnHandler): () => void;

	// TODO: rename to registerTransport when stream() descriptor is renamed
	// Cleanup can be async when the transport needs to flush writes and close.
	registerTransport?(transport: Transport): () => void | Promise<void>;

	registerResource?(factory: ResourceFactory): () => Promise<void>;
}

export interface ProxyRuntime {
	// The key for the field within the namespace
	bindNamespace(key: string): ProxyRuntime;

	bindMethod?(): MethodHandler;

	bindNotification?(): NotificationHandler;

	bindEvent?(): EventHandler;

	bindOn?(): OnHandler;

	bindTransport?(): Transport;

	bindResource?(): ResourceBinding;
}
