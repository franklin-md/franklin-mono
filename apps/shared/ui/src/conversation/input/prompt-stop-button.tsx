import { Square } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import {
	PromptIconButton,
	type PromptButtonProps,
} from './prompt-icon-button.js';

export function PromptStopButton({
	className,
	'aria-label': label = 'Stop',
	...props
}: PromptButtonProps) {
	return (
		<PromptIconButton
			aria-label={label}
			icon={Square}
			iconClassName="h-3 w-3 fill-current stroke-[2.4]"
			className={cn(
				'bg-destructive/10 text-destructive ring-destructive/40 hover:bg-destructive/20',
				className,
			)}
			{...props}
		/>
	);
}
