import type { Density, LayoutSizes } from './types.js';

export const DENSITY_SIZES = {
	compact: { button: 'xs', iconButton: 'sm' },
	comfortable: { button: 'sm', iconButton: 'md' },
} as const satisfies Record<Density, Required<LayoutSizes>>;
