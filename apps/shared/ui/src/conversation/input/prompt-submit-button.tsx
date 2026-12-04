import { CornerDownLeft } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import {
	PromptIconButton,
	type PromptButtonProps,
} from './prompt-icon-button.js';

type Props = PromptButtonProps & { compact?: boolean };

export function PromptSubmitButton({
	className,
	compact = false,
	size,
	'aria-label': label = 'Send',
	...props
}: Props) {
	// TODO(inbox-composer-density lane): remove once the Inbox composer sets density
	return (
		<PromptIconButton
			aria-label={label}
			icon={CornerDownLeft}
			iconClassName="stroke-[2.4]"
			size={size ?? (compact ? 'sm' : undefined)}
			className={cn(
				'bg-background/80 text-muted-foreground ring-ring/40 hover:bg-background hover:text-foreground disabled:opacity-35',
				compact && 'rounded-md',
				className,
			)}
			{...props}
		/>
	);
}
