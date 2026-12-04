import { useMemo, type PropsWithChildren } from 'react';
import { createDefaultContext } from '@franklin/react';
import { DENSITY_SIZES } from './defaults.js';
import type { LayoutProviderProps, LayoutSizes } from './types.js';

const ROOT_SIZES: LayoutSizes = {};
const [LayoutSizeProvider, useLayoutSizes] = createDefaultContext(
	'LayoutSizes',
	ROOT_SIZES,
);
export { useLayoutSizes };

/**
 * Inherit per-control defaults, apply the density preset, then override
 * individual families with the supplied sizes.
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
		return { ...defaults, ...Object.fromEntries(overrides) };
	}, [defaults, sizes]);
	return <LayoutSizeProvider value={value}>{children}</LayoutSizeProvider>;
}

/** Floating surfaces use each control's standalone size. */
export function LayoutReset({ children }: PropsWithChildren) {
	return <LayoutSizeProvider value={ROOT_SIZES}>{children}</LayoutSizeProvider>;
}
