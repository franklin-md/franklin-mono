import type {
	MethodHandler,
	ResourceFactory,
	ServerRuntime,
} from '../../../../../../proxy/index.js';
import type { ResourceRequest } from './request.js';

interface LeaseEntry {
	unbind: Array<() => void>;
	dispose(): Promise<void>;
}

export function registerResource(
	registerMethod: (handler: MethodHandler) => () => void,
	lease: (
		id: string,
		onStreamRemoteClose: () => Promise<void>,
	) => ServerRuntime,
	factory: ResourceFactory,
): () => Promise<void> {
	const instances = new Map<string, LeaseEntry>();
	let nextId = 0;

	const kill = async (id: string) => {
		const entry = instances.get(id);
		if (!entry) return;
		instances.delete(id);
		for (const fn of entry.unbind) fn();
		await entry.dispose();
	};

	const unregister = registerMethod(async (message: unknown) => {
		const request = message as ResourceRequest;
		switch (request.kind) {
			case 'connect': {
				const id = String(nextId++);
				const instance = await factory(...request.args);
				instances.set(id, {
					unbind: instance.bind(lease(id, () => kill(id))),
					dispose: () => instance.dispose(),
				});
				return id;
			}
			case 'dispose':
				return kill(request.lease);
		}
		// The cast above is unchecked, so a malformed request lands here.
		throw new Error('Unknown resource request kind');
	});

	return async () => {
		await Promise.allSettled([...instances.keys()].map((id) => kill(id)));
		unregister();
	};
}
