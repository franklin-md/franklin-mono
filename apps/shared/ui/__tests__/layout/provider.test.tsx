import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { LayoutProvider } from '../../src/layout/provider.js';
import { LayoutReset } from '../../src/layout/reset.js';
import type { ControlKind } from '../../src/layout/types.js';
import { useLayoutClass } from '../../src/layout/use-layout-class.js';
import { buttonSizeClasses } from '../../src/primitives/button.js';

afterEach(cleanup);

function Probe() {
	return (
		<>
			<output aria-label="button">{useLayoutClass('button')}</output>
			<output aria-label="iconButton">{useLayoutClass('iconButton')}</output>
		</>
	);
}

function layoutClass(kind: ControlKind) {
	return screen.getByRole('status', { name: kind }).textContent;
}

describe('LayoutProvider', () => {
	it('uses the comfortable Button sizes without a provider', () => {
		render(<Probe />);
		expect(layoutClass('button')).toBe(buttonSizeClasses.sm);
		expect(layoutClass('iconButton')).toBe(buttonSizeClasses['icon-md']);
	});

	it('uses the compact Button sizes under a compact layout', () => {
		render(
			<LayoutProvider density="compact">
				<Probe />
			</LayoutProvider>,
		);
		expect(layoutClass('button')).toBe(buttonSizeClasses.xs);
		expect(layoutClass('iconButton')).toBe(buttonSizeClasses['icon-sm']);
	});

	it('inherits density and overrides per kind in nested providers', () => {
		render(
			<LayoutProvider density="compact" classes={{ button: 'h-5 px-1' }}>
				<LayoutProvider classes={{ iconButton: 'h-10 w-10' }}>
					<Probe />
				</LayoutProvider>
			</LayoutProvider>,
		);
		expect(layoutClass('button')).toBe('h-5 px-1');
		expect(layoutClass('iconButton')).toBe('h-10 w-10');
	});

	it('lets an inner density replace the parent density but keep its overrides', () => {
		render(
			<LayoutProvider density="compact" classes={{ button: 'h-5 px-1' }}>
				<LayoutProvider density="comfortable">
					<Probe />
				</LayoutProvider>
			</LayoutProvider>,
		);
		expect(layoutClass('button')).toBe('h-5 px-1');
		expect(layoutClass('iconButton')).toBe(buttonSizeClasses['icon-md']);
	});

	it('ignores every ancestor inside a reset', () => {
		render(
			<LayoutProvider density="compact" classes={{ iconButton: 'h-10 w-10' }}>
				<LayoutReset>
					<Probe />
				</LayoutReset>
			</LayoutProvider>,
		);
		expect(layoutClass('button')).toBe(buttonSizeClasses.sm);
		expect(layoutClass('iconButton')).toBe(buttonSizeClasses['icon-md']);
	});
});
