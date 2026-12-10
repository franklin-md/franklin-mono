import type { Descriptor, ProxyType } from '../../../proxy/index.js';
import { createDuplexPair } from '../../in-memory/index.js';
import type { Duplex } from '../../streams/types.js';
import { bindJsonRpcClient, bindJsonRpcServer } from '../binding/index.js';
import type { JsonRpcMessage } from '../types.js';

interface Endpoint<D extends Descriptor> {
	descriptor: D;
	handlers: ProxyType<D>;
}

export function createPair<S extends Descriptor, C extends Descriptor>(
	server: Endpoint<S>,
	client: Endpoint<C>,
	{
		duplexes = createDuplexPair<JsonRpcMessage>(),
		onError,
	}: {
		duplexes?: { a: Duplex<JsonRpcMessage>; b: Duplex<JsonRpcMessage> };
		onError?: (error: unknown) => void;
	} = {},
) {
	const descriptors = { server: server.descriptor, client: client.descriptor };
	const clientBinding = bindJsonRpcClient({
		...descriptors,
		duplex: duplexes.a,
	});
	const serverBinding = bindJsonRpcServer({
		...descriptors,
		duplex: duplexes.b,
	});
	return {
		client: {
			remote: clientBinding.remote,
			...clientBinding.bind(client.handlers, onError),
		},
		server: {
			remote: serverBinding.remote,
			...serverBinding.bind(server.handlers, onError),
		},
	};
}
