import { useMemo, type PropsWithChildren } from 'react';
import { createDefaultContext } from '@franklin/react';
import { DENSITY_SIZES } from './defaults.js';
import type { LayoutProviderProps, LayoutSizes } from './types.js';

const ROOT_SIZES: LayoutSizes = Object.freeze({});
const [SizesProvider, useLayoutSizes] = createDefaultContext(
	'LayoutSizes',
	ROOT_SIZES,
);
export { useLayoutSizes };

/**
 * Publishes a region's control sizes. The density selects a preset and the
 * supplied sizes override individual families. The region sets its own spacing.
 */
export function LayoutProvider({
	density,
	sizes,
	children,
}: LayoutProviderProps) {
	const inherited = useLayoutSizes();
	const defaults = density ? DENSITY_SIZES[density] : inherited;
	const value = useMemo(() => {
		if (!sizes) return defaults;
		const overrides = Object.entries<LayoutSizes[keyof LayoutSizes]>(
			sizes,
		).filter(([, size]) => size !== undefined);
		return Object.freeze({ ...defaults, ...Object.fromEntries(overrides) });
	}, [defaults, sizes]);
	return <SizesProvider value={value}>{children}</SizesProvider>;
}

/** Floating surfaces use each control's standalone size. */
export function LayoutReset({ children }: PropsWithChildren) {
	return <SizesProvider value={ROOT_SIZES}>{children}</SizesProvider>;
}
