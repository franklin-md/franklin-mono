import { useContext, useMemo } from 'react';

import { LayoutContext } from './context.js';
import type { LayoutProviderProps } from './types.js';

/**
 * Sets the density that opted-in controls size themselves from. Nested
 * providers inherit the parent's density and class overrides unless they set
 * their own. `classes` overrides are for size and spacing only.
 */
export function LayoutProvider({
	density,
	classes,
	children,
}: LayoutProviderProps) {
	const parent = useContext(LayoutContext);
	const layout = useMemo(
		() => ({
			density: density ?? parent.density,
			classes: { ...parent.classes, ...classes },
		}),
		[parent, density, classes],
	);
	return (
		<LayoutContext.Provider value={layout}>{children}</LayoutContext.Provider>
	);
}
