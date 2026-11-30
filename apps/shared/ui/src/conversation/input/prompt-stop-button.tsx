import { Square } from 'lucide-react';
import { useLayoutClass } from '../../layout/use-layout-class.js';
import { Button } from '../../primitives/button.js';
import type { ButtonProps } from '../../primitives/button.js';
import { cn } from '../../lib/cn.js';

type Props = Omit<ButtonProps, 'children' | 'asChild'>;

export function PromptStopButton({
	className,
	type = 'button',
	'aria-label': ariaLabel = 'Stop',
	...props
}: Props) {
	const layoutClass = useLayoutClass('iconButton');
	return (
		<Button
			type={type}
			aria-label={ariaLabel}
			variant="ghost"
			// `icon` gives the square shape; the layout class sets its dimensions.
			size="icon"
			className={cn(
				'shrink-0 rounded-lg bg-destructive/10 text-destructive ring-1 ring-inset ring-destructive/40 shadow-sm transition-colors hover:bg-destructive/20',
				layoutClass,
				className,
			)}
			{...props}
		>
			<Square className="h-3 w-3 fill-current" strokeWidth={2.4} />
		</Button>
	);
}
