import type { ReactNode } from 'react';
import type { IconButtonSize } from '../components/icon-button.js';
import type { ButtonProps } from '../primitives/button.js';

export type Density = 'compact' | 'comfortable';

/** Each family supplies the same size variants its primitive accepts. */
export type LayoutSizes = {
	button?: Exclude<NonNullable<ButtonProps['size']>, `icon${string}`>;
	iconButton?: IconButtonSize;
};

export type LayoutProviderProps = {
	children: ReactNode;
	density?: Density;
	sizes?: LayoutSizes;
};
