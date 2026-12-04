import { forwardRef, type ComponentType } from 'react';

import { cn } from '../lib/cn.js';
import { Button, type ButtonProps } from '../primitives/button.js';

const iconButtonSizes = {
	xs: 'h-6 w-6',
	sm: 'h-7 w-7',
	md: 'h-8 w-8',
	lg: 'h-9 w-9',
} as const;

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
	(props, ref) => {
		const {
			icon: Icon,
			iconClassName,
			size = 'sm',
			variant = 'ghost',
			className,
			...buttonProps
		} = props;
		return (
			<Button
				ref={ref}
				variant={variant}
				size={null}
				className={cn(iconButtonSizes[size], className)}
				{...buttonProps}
			>
				<Icon className={cn('h-3.5 w-3.5', iconClassName)} />
			</Button>
		);
	},
);
IconButton.displayName = 'IconButton';
