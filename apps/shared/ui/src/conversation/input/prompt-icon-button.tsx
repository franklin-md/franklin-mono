import {
	IconButton,
	type IconButtonProps,
} from '../../components/icon-button.js';
import { useLayoutSizes } from '../../layout/provider.js';
import { cn } from '../../lib/cn.js';

type Props = Omit<IconButtonProps, 'asChild'>;
export type PromptButtonProps = Omit<Props, 'icon' | 'iconClassName'>;

export function PromptIconButton({
	size,
	className,
	type = 'button',
	...props
}: Props) {
	const { iconButton = 'md' } = useLayoutSizes();
	return (
		<IconButton
			type={type}
			size={size ?? iconButton}
			className={cn(
				'shrink-0 rounded-lg ring-1 ring-inset shadow-sm transition-colors',
				className,
			)}
			{...props}
		/>
	);
}
