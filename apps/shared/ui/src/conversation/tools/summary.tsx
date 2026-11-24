import type { ElementType, ReactNode } from 'react';

import { cn } from '../../lib/cn.js';

export type ToolSummaryIcon = ElementType<{ className?: string }>;

export interface ToolSummaryProps {
	icon: ToolSummaryIcon;
	label?: ReactNode;
	children?: ReactNode;
	labelClassName?: string;
}

export function ToolSummary({
	icon: Icon,
	label,
	children,
	labelClassName,
}: ToolSummaryProps) {
	return (
		<>
			<Icon className="h-3 w-3 shrink-0" />
			{label != null && (
				<span className={cn('shrink-0 shimmerable', labelClassName)}>
					{label}
				</span>
			)}
			{children}
		</>
	);
}

export interface ToolSummaryBadgeProps {
	children?: ReactNode;
	className?: string;
}

/** A named subject of a tool call, such as a child agent or a skill. */
export function ToolSummaryBadge({
	children,
	className,
}: ToolSummaryBadgeProps) {
	return (
		<span
			className={cn(
				'min-w-0 truncate rounded-sm bg-accent px-1.5 py-0.5 font-medium text-accent-foreground ring-1 ring-inset ring-ring/10',
				className,
			)}
		>
			{children}
		</span>
	);
}

export function ToolSummaryDetail({
	children,
	className,
}: {
	children?: ReactNode;
	className?: string;
}) {
	return (
		<span
			className={cn('truncate text-current opacity-50 shimmerable', className)}
		>
			{children}
		</span>
	);
}
