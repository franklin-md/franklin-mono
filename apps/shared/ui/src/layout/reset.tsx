import { LayoutContext } from './context.js';
import { ROOT_LAYOUT } from './defaults.js';
import type { LayoutResetProps } from './types.js';

/**
 * Restores the default layout, ignoring every ancestor provider. Wrap portal
 * content in it: React context reaches through portals, so floating surfaces
 * would otherwise inherit the layout of whatever opened them.
 * `PopoverContent` and `DialogContent` already do this.
 */
export function LayoutReset({ children }: LayoutResetProps) {
	return (
		<LayoutContext.Provider value={ROOT_LAYOUT}>
			{children}
		</LayoutContext.Provider>
	);
}
