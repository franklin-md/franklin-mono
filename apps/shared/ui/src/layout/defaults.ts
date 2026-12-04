import type { Density, LayoutSizes } from './types.js';

export const DENSITY_SIZES = Object.freeze({
	compact: Object.freeze({ button: 'xs', iconButton: 'sm' }),
	comfortable: Object.freeze({ button: 'sm', iconButton: 'md' }),
} satisfies Record<Density, Required<LayoutSizes>>);
