import { forwardRef, type ComponentType } from 'react';

import { useLayoutSizes } from '../layout/provider.js';
import { cn } from '../lib/cn.js';
import { Button, type ButtonProps } from '../primitives/button.js';

export const iconButtonSizes = {
	xs: 'icon-xs',
	sm: 'icon-sm',
	md: 'icon-md',
	lg: 'icon',
} as const satisfies Record<string, NonNullable<ButtonProps['size']>>;

export type IconButtonSize = keyof typeof iconButtonSizes;

export interface IconButtonProps extends Omit<
	ButtonProps,
	'children' | 'size'
> {
	icon: ComponentType<{ className?: string }>;
	iconClassName?: string;
	size?: IconButtonSize;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
	({ icon: Icon, iconClassName, variant = 'ghost', size, ...props }, ref) => {
		const layout = useLayoutSizes();
		return (
			<Button
				ref={ref}
				variant={variant}
				size={iconButtonSizes[size ?? layout.iconButton ?? 'sm']}
				{...props}
			>
				<Icon className={cn('h-3.5 w-3.5', iconClassName)} />
			</Button>
		);
	},
);
IconButton.displayName = 'IconButton';
