import type { ReactNode } from 'react';

export type Density = 'compact' | 'comfortable';

export type ControlKind = 'button' | 'iconButton';

export type LayoutClasses = Partial<Record<ControlKind, string>>;

export type Layout = {
	density: Density;
	classes: LayoutClasses;
};

export type LayoutProviderProps = {
	/** Inherited from the nearest provider; `'comfortable'` without one. */
	density?: Density;
	/**
	 * Replace a control kind's size class. For size and spacing only; colors
	 * and shape stay with the control. Merged per kind over the parent's.
	 */
	classes?: LayoutClasses;
	children: ReactNode;
};

export type LayoutResetProps = {
	children: ReactNode;
};
