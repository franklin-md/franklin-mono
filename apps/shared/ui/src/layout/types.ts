import type { ReactNode } from 'react';
import type { IconButtonSize } from '../components/icon-button.js';
import type { ButtonSize } from '../primitives/button.js';

export type Density = 'compact' | 'comfortable';

/** Each family supplies the same size variants its primitive accepts. */
export type LayoutSizes = {
	readonly button?: ButtonSize;
	readonly iconButton?: IconButtonSize;
};

export type LayoutProviderProps = {
	children: ReactNode;
	density?: Density;
	sizes?: LayoutSizes;
};
