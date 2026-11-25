import type {
	EventHandler,
	MethodHandler,
	NotificationHandler,
} from '../../../../proxy/index.js';
import type { AsyncEventQueue } from '../event-queue.js';
import type { JsonRpcMessage } from '../../types.js';

/**
 * Two-phase binding: the remote proxy is available immediately.
 * Call `bind(handlers)` to provide local handlers and start dispatching.
 */
export interface PeerBinding<TRemote, TLocal> {
	readonly remote: TRemote;
	bind(
		handlers: TLocal,
		onError?: (error: unknown) => void,
	): { close(): Promise<void> };
}

// Which implementation of on(), stream() and resource() a binding uses.
// Both peers of a duplex must agree.
export type DescriptorMode = 'native' | 'derived';

export interface PendingRequest {
	resolve: (value: unknown) => void;
	reject: (reason: Error) => void;
}

// --- Server-side state (handles incoming calls) ---

export interface RequestRegistration {
	kind: 'request';
	handler: MethodHandler;
}

export interface NotificationRegistration {
	kind: 'notification';
	handler: NotificationHandler;
}

export interface EventRegistration {
	kind: 'event';
	handler: EventHandler;
}

export type RegisteredHandler =
	| RequestRegistration
	| NotificationRegistration
	| EventRegistration;

export interface ServerBindingState {
	send: (message: JsonRpcMessage) => void;
	onError: (error: unknown) => void;
	handlers: Map<string, RegisteredHandler>;
	activeStreams: Map<number, AsyncIterator<unknown>>;
	nextLeaseId: number;
}

// --- Client-side state (makes outgoing calls) ---

export interface ClientBindingState {
	send: (message: JsonRpcMessage) => void;
	nextId: number;
	pendingRequests: Map<number, PendingRequest>;
	pendingStreams: Map<number, AsyncEventQueue<unknown>>;
	// Inbound notifications addressed to a client-side listener, keyed by method.
	routes: Map<string, (params: unknown) => void>;
	closed: boolean;
}
