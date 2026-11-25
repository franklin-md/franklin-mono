import type {
	MethodHandler,
	ProxyRuntime,
	ResourceBinding,
} from '../../../../../../proxy/index.js';
import type { ResourceRequest } from './request.js';

// resource() is one method that connects and disposes leases, with each
// lease's inner descriptor bound under a namespace named after its id.
export function bindResource(
	control: MethodHandler,
	lease: (id: string) => ProxyRuntime,
): ResourceBinding {
	const request = (message: ResourceRequest) => control(message);
	return async (...args: unknown[]) => {
		const id = (await request({ kind: 'connect', args })) as string;
		return Object.assign(lease(id), {
			dispose: () => request({ kind: 'dispose', lease: id }) as Promise<void>,
		});
	};
}
