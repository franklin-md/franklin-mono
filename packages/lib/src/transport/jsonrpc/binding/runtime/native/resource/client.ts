import type {
	ProxyRuntime,
	ResourceBinding,
} from '../../../../../../proxy/index.js';
import { call } from '../../client/call.js';
import { encodeParams } from '../../params/encode.js';
import type { ClientBindingState } from '../../types.js';
import { createPaths } from '../paths.js';

export function bindResource(
	state: ClientBindingState,
	prefix: string,
	createInner: (prefix: string) => ProxyRuntime,
): ResourceBinding {
	const paths = createPaths(prefix);
	return async (...args: unknown[]) => {
		const id = (await call(
			state,
			paths.forConnect(),
			encodeParams(args),
		)) as string;
		return Object.assign(createInner(paths.forLease(id)), {
			dispose: () => call(state, paths.forKill(), { id }) as Promise<void>,
		});
	};
}
