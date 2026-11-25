import type { Descriptor, ProxyType } from '../../../proxy/index.js';
import type { Duplex } from '../../streams/types.js';
import type { JsonRpcMessage } from '../types.js';

import { createPeerBinding } from './runtime/index.js';
import type { DescriptorMode, PeerBinding } from './runtime/index.js';

export type { DescriptorMode, PeerBinding } from './runtime/index.js';
export { JsonRpcProxyRuntime, JsonRpcServerRuntime } from './runtime/index.js';

// TODO: Maybe we should really reduce this just to a single Client->Server RPC and just require
// using 2 duplexes to implement the Client->Server and Server->Client RPCs.

/**
 * Bind as the client (calling the server).
 *
 * Returns `remote` (server proxy) immediately. Call `bind(handlers)` to
 * provide client-side handlers and start message dispatch.
 */
export function bindJsonRpcClient<
	TServerDesc extends Descriptor,
	TClientDesc extends Descriptor,
>(options: {
	duplex: Duplex<JsonRpcMessage>;
	server: TServerDesc;
	client: TClientDesc;
	mode?: DescriptorMode;
}): PeerBinding<ProxyType<TServerDesc>, ProxyType<TClientDesc>> {
	return createPeerBinding({
		duplex: options.duplex,
		remoteDescriptor: options.server,
		localDescriptor: options.client,
		mode: options.mode,
	});
}

/**
 * Bind as the server (handling client requests).
 *
 * Returns `remote` (client proxy) immediately. Call `bind(handlers)` to
 * provide server-side handlers and start message dispatch.
 */
export function bindJsonRpcServer<
	TServerDesc extends Descriptor,
	TClientDesc extends Descriptor,
>(options: {
	duplex: Duplex<JsonRpcMessage>;
	server: TServerDesc;
	client: TClientDesc;
	mode?: DescriptorMode;
}): PeerBinding<ProxyType<TClientDesc>, ProxyType<TServerDesc>> {
	return createPeerBinding({
		duplex: options.duplex,
		remoteDescriptor: options.client,
		localDescriptor: options.server,
		mode: options.mode,
	});
}
