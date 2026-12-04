import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PromptStopButton } from '../../src/conversation/input/prompt-stop-button.js';
import { LayoutProvider } from '../../src/layout/provider.js';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from '../../src/primitives/dialog.js';
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '../../src/primitives/popover.js';

beforeEach(() => {
	vi.stubGlobal(
		'ResizeObserver',
		class {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	);
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

function heightOf(name: string) {
	const button = screen.getByRole('button', { name });
	return Array.from(button.classList).filter((token) => /^h-\d+$/.test(token));
}

describe('floating content under a compact layout', () => {
	it('keeps popover controls at their default size', () => {
		render(
			<LayoutProvider density="compact">
				<PromptStopButton aria-label="Outside" />
				<Popover open>
					<PopoverTrigger>Open</PopoverTrigger>
					<PopoverContent aria-label="Tools">
						<PromptStopButton aria-label="Inside" />
					</PopoverContent>
				</Popover>
			</LayoutProvider>,
		);
		expect(heightOf('Outside')).toEqual(['h-7']);
		expect(heightOf('Inside')).toEqual(['h-8']);
	});

	it('keeps dialog controls at their default size', () => {
		render(
			<LayoutProvider density="compact">
				<Dialog open>
					<DialogContent>
						<DialogTitle>Settings</DialogTitle>
						<DialogDescription>Change settings.</DialogDescription>
						<PromptStopButton aria-label="Inside" />
					</DialogContent>
				</Dialog>
			</LayoutProvider>,
		);
		expect(heightOf('Inside')).toEqual(['h-8']);
	});

	it('forwards props and ref to the slotted section and resets compact controls inside it', () => {
		const ref = createRef<HTMLDivElement>();
		const click = vi.fn();
		render(
			<LayoutProvider density="compact">
				<Popover open>
					<PopoverTrigger>Open</PopoverTrigger>
					<PopoverContent
						asChild
						aria-label="Tools"
						onClick={click}
						className="w-80"
						ref={ref}
					>
						<section className="custom-surface">
							<PromptStopButton />
						</section>
					</PopoverContent>
				</Popover>
			</LayoutProvider>,
		);
		const content = screen.getByRole('dialog', { name: 'Tools' });
		expect(content.tagName).toBe('SECTION');
		expect(ref.current).toBe(content);
		expect(content.classList.contains('w-80')).toBe(true);
		expect(content.classList.contains('custom-surface')).toBe(true);
		fireEvent.click(content);
		expect(click).toHaveBeenCalledOnce();
		// Stop uses its standalone 32px size inside the portal, even with asChild.
		expect(heightOf('Stop')).toEqual(['h-8']);
	});
});
