import {
	bindClient as proxyBindClient,
	bindServer as proxyBindServer,
	type Descriptor,
	type ProxyType,
} from '../../../../proxy/index.js';
import { isRequest } from '../../types.js';
import { RpcError } from '../../errors.js';
import { createFailure } from '../../message/failure.js';
import { pump } from '../../../streams/readable/pump.js';
import { callable } from '../../../streams/writable/callable.js';
import type { Duplex } from '../../../streams/types.js';
import type { JsonRpcMessage } from '../../types.js';

import type { DescriptorMode, PeerBinding } from './types.js';
import { deriveClient } from './derived/client.js';
import { deriveServer } from './derived/server.js';
import { JsonRpcProxyRuntime } from './client/runtime.js';
import { JsonRpcServerRuntime } from './server/runtime.js';

export type {
	DescriptorMode,
	PeerBinding,
	ClientBindingState,
	ServerBindingState,
} from './types.js';

export { JsonRpcProxyRuntime } from './client/runtime.js';
export { JsonRpcServerRuntime } from './server/runtime.js';

/**
 * Create a two-phase peer binding.
 *
 * Phase 1 (immediate): returns `remote` — a typed proxy for calling methods
 * on the other side of the duplex.
 *
 * Phase 2 (`bind`): provide local handlers and start dispatching inbound
 * messages. Returns a close handle.
 */
export function createPeerBinding<
	TRemoteDesc extends Descriptor,
	TLocalDesc extends Descriptor,
>({
	duplex,
	remoteDescriptor,
	localDescriptor,
	mode = 'native',
}: {
	duplex: Duplex<JsonRpcMessage>;
	remoteDescriptor: TRemoteDesc;
	localDescriptor: TLocalDesc;
	mode?: DescriptorMode;
}): PeerBinding<ProxyType<TRemoteDesc>, ProxyType<TLocalDesc>> {
	const write = callable(duplex.writable);
	const send = (message: JsonRpcMessage) => {
		// Local in-memory duplexes preserve object identity. Clone at the RPC
		// boundary so local bindings keep the same by-value semantics as a
		// serialized wire transport.
		write(structuredClone(message));
	};

	const clientRuntime = new JsonRpcProxyRuntime(send);
	const remote = proxyBindClient(
		remoteDescriptor,
		mode === 'derived' ? deriveClient(clientRuntime) : clientRuntime,
	) as ProxyType<TRemoteDesc>;

	let bound = false;

	return {
		remote,

		bind(
			handlers: ProxyType<TLocalDesc>,
			onError?: (error: unknown) => void,
		): { close(): Promise<void> } {
			if (bound) throw new Error('Already bound');
			bound = true;

			const reportError = onError ?? console.error;
			const serverRuntime = new JsonRpcServerRuntime(send, reportError);
			const registrations = proxyBindServer(
				localDescriptor,
				handlers,
				mode === 'derived' ? deriveServer(serverRuntime) : serverRuntime,
			);

			let closed = false;

			const dispatch = (msg: JsonRpcMessage) => {
				if (closed) return;
				// A throwing handler must not end dispatch for the whole binding.
				try {
					if (clientRuntime.handleMessage(msg)) return;
					if (serverRuntime.handleMessage(msg)) return;
					if (isRequest(msg)) {
						send(
							createFailure(
								msg.id,
								RpcError.methodNotFound(msg.method).toPayload(),
							),
						);
					}
				} catch (error: unknown) {
					reportError(error);
				}
			};

			// When the peer goes away nothing will answer, so outstanding and
			// future calls reject instead of hanging.
			void pump(duplex.readable, dispatch).then(() => {
				if (!closed) clientRuntime.close();
			});

			return {
				async close() {
					if (closed) return;
					closed = true;
					clientRuntime.close();
					serverRuntime.close();
					await registrations.dispose();
					await duplex.dispose();
				},
			};
		},
	};
}
