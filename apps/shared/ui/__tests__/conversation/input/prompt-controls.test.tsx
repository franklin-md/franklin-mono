import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { PromptProvider, type PromptContextValue } from '@franklin/react';
import { PromptSurface } from '../../../src/conversation/input/prompt-surface.js';
import { PromptStopButton } from '../../../src/conversation/input/prompt-stop-button.js';
import { PromptSubmitButton } from '../../../src/conversation/input/prompt-submit-button.js';
import { SharedPromptAgentControl } from '../../../src/conversation/input/shared-prompt-agent-control.js';
import { LayoutProvider } from '../../../src/layout/provider.js';

afterEach(cleanup);

function sizeOf(name: string) {
	const button = screen.getByRole('button', { name });
	return Array.from(button.classList)
		.filter((token) => /^[hw]-\d+$/.test(token))
		.sort();
}

describe('host-owned prompt submission', () => {
	it('excludes slotted composition from its fixed-content button contract', () => {
		expectTypeOf<
			ComponentProps<typeof PromptSubmitButton>
		>().not.toHaveProperty('asChild');
	});

	it('styles a form without adding a wrapper and delegates explicit submission', () => {
		const submit = vi.fn();
		const { container } = render(
			<PromptSurface asChild>
				<form
					onSubmit={(event) => {
						event.preventDefault();
						submit();
					}}
				>
					<textarea aria-label="Prompt" />
					<PromptSubmitButton type="submit" />
				</form>
			</PromptSurface>,
		);
		expect(container.firstElementChild?.tagName).toBe('FORM');
		const send = screen.getByRole('button', { name: 'Send' });
		expect(send.textContent).toBe('');
		fireEvent.click(send);
		expect(submit).toHaveBeenCalledOnce();
	});

	it('keeps compact submission labelled, optional and disabled by its owner', () => {
		const submit = vi.fn();
		const click = vi.fn();
		const { rerender } = render(
			<form onSubmit={submit}>
				<PromptSubmitButton compact onClick={click} />
			</form>,
		);
		fireEvent.click(screen.getByRole('button', { name: 'Send' }));
		expect(click).toHaveBeenCalledOnce();
		expect(submit).not.toHaveBeenCalled();
		rerender(<PromptSubmitButton compact disabled onClick={click} />);
		fireEvent.click(screen.getByRole('button', { name: 'Send' }));
		expect(click).toHaveBeenCalledOnce();
	});

	it('uses the caller label as the accessible name', () => {
		render(<PromptSubmitButton aria-label="Add question" />);
		expect(screen.getByRole('button', { name: 'Add question' })).toBeTruthy();
	});
});

describe('prompt control sizes', () => {
	it('render comfortable without a layout', () => {
		render(
			<>
				<PromptSubmitButton />
				<PromptStopButton />
			</>,
		);
		expect(sizeOf('Send')).toEqual(['h-8', 'w-8']);
		expect(sizeOf('Stop')).toEqual(['h-8', 'w-8']);
	});

	it('pins explicitly sized Send and Stop buttons in a comfortable layout', () => {
		render(
			<LayoutProvider density="comfortable">
				<PromptSubmitButton size="xs" />
				<PromptStopButton size="xs" />
			</LayoutProvider>,
		);
		expect(sizeOf('Send')).toEqual(['h-6', 'w-6']);
		expect(sizeOf('Stop')).toEqual(['h-6', 'w-6']);
	});

	it('render compact under a compact layout', () => {
		render(
			<LayoutProvider density="compact">
				<PromptSubmitButton />
				<PromptStopButton />
			</LayoutProvider>,
		);
		expect(sizeOf('Send')).toEqual(['h-7', 'w-7']);
		expect(sizeOf('Stop')).toEqual(['h-7', 'w-7']);
	});

	it('apply a layout override and let the caller className beat it', () => {
		render(
			<LayoutProvider density="compact" sizes={{ iconButton: 'xs' }}>
				<PromptSubmitButton />
				<PromptStopButton className="h-10 w-10" />
			</LayoutProvider>,
		);
		expect(sizeOf('Send')).toEqual(['h-6', 'w-6']);
		expect(sizeOf('Stop')).toEqual(['h-10', 'w-10']);
	});

	it('keep the compact submit override in a comfortable layout', () => {
		render(<PromptSubmitButton compact />);
		expect(sizeOf('Send')).toEqual(['h-7', 'w-7']);
	});
});

describe('shared agent control', () => {
	function renderControl(overrides: Partial<PromptContextValue>) {
		const value: PromptContextValue = {
			input: 'Hello',
			setInput: vi.fn(),
			sending: false,
			canSend: true,
			send: vi.fn(),
			cancel: vi.fn(),
			...overrides,
		};
		render(
			<PromptProvider value={value}>
				<SharedPromptAgentControl />
			</PromptProvider>,
		);
		return value;
	}

	it('sends from an icon-only Send button while idle', () => {
		const { send } = renderControl({ sending: false });
		expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();
		fireEvent.click(screen.getByRole('button', { name: 'Send' }));
		expect(send).toHaveBeenCalledOnce();
	});

	it('cancels from an icon-only Stop button while sending', () => {
		const { cancel } = renderControl({ sending: true });
		expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
		const stop = screen.getByRole('button', { name: 'Stop' });
		expect(stop.textContent).toBe('');
		fireEvent.click(stop);
		expect(cancel).toHaveBeenCalledOnce();
	});
});
