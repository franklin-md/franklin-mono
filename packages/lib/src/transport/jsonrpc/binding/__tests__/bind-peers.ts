import type { Descriptor, ProxyType } from '../../../../proxy/index.js';
import { namespace } from '../../../../proxy/index.js';
import { createDuplexPair } from '../../../in-memory/index.js';
import type { JsonRpcMessage } from '../../types.js';
import { bindJsonRpcClient, bindJsonRpcServer } from '../index.js';

export function bindPeers<D extends Descriptor>(
	descriptor: D,
	handlers: ProxyType<D>,
	onError: (error: unknown) => void = () => {},
) {
	const { a, b } = createDuplexPair<JsonRpcMessage>();
	const client = bindJsonRpcClient({
		duplex: a,
		server: descriptor,
		client: namespace({}),
	});
	const server = bindJsonRpcServer({
		duplex: b,
		server: descriptor,
		client: namespace({}),
	});
	const clientHandle = client.bind({}, onError);
	const serverHandle = server.bind(handlers, onError);

	return {
		remote: client.remote,
		closeClient: () => clientHandle.close(),
		closeServer: () => serverHandle.close(),
	};
}

export function flush(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}
