import { buttonSizeClasses } from '../primitives/button.js';
import type { ControlKind, Density, Layout } from './types.js';

export const ROOT_LAYOUT: Layout = { density: 'comfortable', classes: {} };

// Derived from Button's size steps so the Button scale stays the single
// source of truth for control dimensions.
export const DENSITY_CLASSES: Record<Density, Record<ControlKind, string>> = {
	compact: {
		button: buttonSizeClasses.xs,
		iconButton: buttonSizeClasses['icon-sm'],
	},
	comfortable: {
		button: buttonSizeClasses.sm,
		iconButton: buttonSizeClasses['icon-md'],
	},
};
