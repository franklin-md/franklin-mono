import type { Descriptor, ProxyType } from '../../../../proxy/index.js';
import { namespace } from '../../../../proxy/index.js';
import { createPair } from '../../__tests__/create-pair.js';

export function bindPeers<D extends Descriptor>(
	descriptor: D,
	handlers: ProxyType<D>,
	onError: (error: unknown) => void = () => {},
) {
	const { client, server } = createPair(
		{ descriptor, handlers },
		{ descriptor: namespace({}), handlers: {} },
		{ onError },
	);

	return {
		remote: client.remote,
		closeClient: () => client.close(),
		closeServer: () => server.close(),
	};
}

export function flush(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}
