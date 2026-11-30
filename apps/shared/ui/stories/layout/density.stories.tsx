import type { Meta, StoryObj } from '@storybook/react-vite';
import { Copy } from 'lucide-react';

import { IconButton } from '../../src/components/icon-button.js';
import { PromptStopButton } from '../../src/conversation/input/prompt-stop-button.js';
import { PromptSubmitButton } from '../../src/conversation/input/prompt-submit-button.js';
import { LayoutProvider } from '../../src/layout/provider.js';
import type { Density } from '../../src/layout/types.js';

type RowProps = { density: Density };

function Row({ density }: RowProps) {
	return (
		<LayoutProvider density={density}>
			<div className="flex items-center gap-2">
				<span className="w-24 text-xs text-muted-foreground">{density}</span>
				<IconButton icon={Copy} aria-label="Copy" />
				<PromptSubmitButton />
				<PromptStopButton />
			</div>
		</LayoutProvider>
	);
}

function Densities() {
	return (
		<div className="flex flex-col gap-3">
			<Row density="compact" />
			<Row density="comfortable" />
		</div>
	);
}

const meta = {
	title: 'Layout/Density',
	component: Densities,
} satisfies Meta<typeof Densities>;

export default meta;
type Story = StoryObj<typeof meta>;

// IconButton does not read the layout yet, so it keeps the same size in both rows.
export const CompactAndComfortable: Story = {};
