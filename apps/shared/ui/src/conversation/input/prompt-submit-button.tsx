import { CornerDownLeft } from 'lucide-react';
import { useLayoutClass } from '../../layout/use-layout-class.js';
import { Button, buttonSizeClasses } from '../../primitives/button.js';
import type { ButtonProps } from '../../primitives/button.js';
import { cn } from '../../lib/cn.js';

type Props = Omit<ButtonProps, 'children' | 'asChild'> & { compact?: boolean };

export function PromptSubmitButton({
	compact = false,
	className,
	type = 'button',
	'aria-label': ariaLabel = 'Send',
	...props
}: Props) {
	const layoutClass = useLayoutClass('iconButton');
	// TODO(inbox-composer-density lane): remove once the Inbox composer sets density
	const sizeClass = compact
		? cn(buttonSizeClasses['icon-sm'], 'rounded-md')
		: layoutClass;
	return (
		<Button
			type={type}
			aria-label={ariaLabel}
			variant="ghost"
			// `icon` gives the square shape; the layout class sets its dimensions.
			size="icon"
			className={cn(
				'shrink-0 rounded-lg bg-background/80 text-muted-foreground ring-1 ring-inset ring-ring/40 shadow-sm transition-colors hover:bg-background hover:text-foreground disabled:opacity-35',
				sizeClass,
				className,
			)}
			{...props}
		>
			<CornerDownLeft className="h-3.5 w-3.5" strokeWidth={2.4} />
		</Button>
	);
}
