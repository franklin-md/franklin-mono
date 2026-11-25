import type {
	ResourceFactory,
	ServerRuntime,
} from '../../../../../../proxy/index.js';
import { register } from '../../server/register.js';
import type { ServerBindingState } from '../../types.js';
import { createPaths } from '../paths.js';

interface LeaseEntry {
	unbind: Array<() => void>;
	dispose(): Promise<void>;
}

export function registerResource(
	state: ServerBindingState,
	prefix: string,
	factory: ResourceFactory,
	createInner: (
		prefix: string,
		onStreamRemoteClose: () => Promise<void>,
	) => ServerRuntime,
): () => Promise<void> {
	const paths = createPaths(prefix);
	const instances = new Map<string, LeaseEntry>();

	const kill = async (id: string) => {
		const entry = instances.get(id);
		if (!entry) return;
		instances.delete(id);
		for (const fn of entry.unbind) fn();
		await entry.dispose();
	};

	const offConnect = register(state, paths.forConnect(), {
		kind: 'request',
		handler: async (...args: unknown[]) => {
			const id = String(state.nextLeaseId++);
			const instance = await factory(...args);
			const inner = createInner(paths.forLease(id), () => kill(id));
			instances.set(id, {
				unbind: instance.bind(inner),
				dispose: () => instance.dispose(),
			});
			return id;
		},
	});

	const offKill = register(state, paths.forKill(), {
		kind: 'request',
		handler: async (params: unknown) => {
			await kill((params as { id: string }).id);
		},
	});

	return async () => {
		await Promise.allSettled([...instances.keys()].map((id) => kill(id)));
		offConnect();
		offKill();
	};
}
