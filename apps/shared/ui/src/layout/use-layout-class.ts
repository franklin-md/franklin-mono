import { useContext } from 'react';

import { LayoutContext } from './context.js';
import { DENSITY_CLASSES } from './defaults.js';
import type { ControlKind } from './types.js';

/**
 * The size class for a control kind: the nearest override, else the current
 * density's default. Controls opt in by placing it after their own look and
 * before the caller's `className`.
 */
export function useLayoutClass(kind: ControlKind): string {
	const { density, classes } = useContext(LayoutContext);
	return classes[kind] ?? DENSITY_CLASSES[density][kind];
}
