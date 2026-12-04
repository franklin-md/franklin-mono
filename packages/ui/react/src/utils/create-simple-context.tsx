import type { ReactNode } from 'react';

import { createDefaultContext } from './create-default-context.js';

/**
 * Factory for simple React contexts that hold a non-null value and throw
 * when consumed outside their provider.
 *
 * Returns a `[Provider, useValue]` tuple.
 *
 * @example
 * ```ts
 * const [AgentProvider, useAgent] = createSimpleContext<Agent>('Agent');
 * ```
 */
export function createSimpleContext<T>(
	name: string,
): [
	Provider: (props: { value: T; children: ReactNode }) => ReactNode,
	useValue: () => T,
] {
	const [Provider, useContextValue] = createDefaultContext<T | null>(
		name,
		null,
	);

	function useValue(): T {
		const value = useContextValue();
		if (value === null) {
			throw new Error(`use${name} must be used inside a <${name}Provider>`);
		}
		return value;
	}

	return [Provider, useValue];
}
