import { cleanup, render, renderHook, screen } from '@testing-library/react';
import { Copy } from 'lucide-react';
import { afterEach, describe, expect, expectTypeOf, it } from 'vitest';
import { IconButton } from '../../src/components/icon-button.js';
import { DENSITY_SIZES } from '../../src/layout/defaults.js';
import {
	LayoutProvider,
	LayoutReset,
	useLayoutSizes,
} from '../../src/layout/provider.js';
import type { LayoutSizes } from '../../src/layout/types.js';
import { Button } from '../../src/primitives/button.js';

afterEach(cleanup);

function Controls() {
	const sizes = useLayoutSizes();
	return (
		<>
			<Button size={sizes.button} className="rounded-full">
				Save
			</Button>
			<IconButton size={sizes.iconButton} icon={Copy} aria-label="Copy" />
		</>
	);
}

function expectControls(buttonHeight: string, iconHeight: string) {
	const save = screen.getByRole('button', { name: 'Save' });
	const copy = screen.getByRole('button', { name: 'Copy' });
	expect(save.classList.contains(buttonHeight)).toBe(true);
	expect(save.classList.contains('rounded-full')).toBe(true);
	expect(copy.classList.contains(iconHeight)).toBe(true);
	expect(copy.className).not.toMatch(/\bp[xy]-/);
}

describe('LayoutProvider', () => {
	it('publishes readonly sizes for standalone controls, density presets and overrides', () => {
		expectTypeOf(useLayoutSizes).returns.toEqualTypeOf<Readonly<LayoutSizes>>();
		const standalone = renderHook(useLayoutSizes);
		const overrides = { iconButton: 'xs' } as const;
		const custom = renderHook(useLayoutSizes, {
			wrapper: ({ children }) => (
				<LayoutProvider sizes={overrides}>{children}</LayoutProvider>
			),
		});

		for (const sizes of [
			standalone.result.current,
			...Object.values(DENSITY_SIZES),
			custom.result.current,
		]) {
			expect(Reflect.set(sizes, 'iconButton', 'lg')).toBe(false);
		}
		expect(Object.isFrozen(overrides)).toBe(false);
	});

	it('only sizes controls that opt in, even when both are in the same region', () => {
		render(
			<LayoutProvider sizes={{ button: 'xs', iconButton: 'lg' }}>
				<Controls />
				<Button>Plain button</Button>
				<IconButton icon={Copy} aria-label="Plain icon" />
			</LayoutProvider>,
		);
		expectControls('h-6', 'h-9');
		expect(
			screen.getByRole('button', { name: 'Plain button' }).classList,
		).toContain('h-9');
		expect(
			screen.getByRole('button', { name: 'Plain icon' }).classList,
		).toContain('h-7');
	});

	it('leaves standalone sizes to each primitive, including inside a reset', () => {
		const { rerender } = render(<Controls />);
		expectControls('h-9', 'h-7');
		rerender(
			<LayoutProvider density="comfortable">
				<LayoutReset>
					<Controls />
				</LayoutReset>
			</LayoutProvider>,
		);
		expectControls('h-9', 'h-7');
	});

	it.each([
		['compact', 'h-6', 'h-7'],
		['comfortable', 'h-8', 'h-8'],
	] as const)(
		'treats %s as shorthand for its size preset',
		(density, button, icon) => {
			const { rerender } = render(
				<LayoutProvider density={density}>
					<Controls />
				</LayoutProvider>,
			);
			expectControls(button, icon);
			rerender(
				<LayoutProvider sizes={DENSITY_SIZES[density]}>
					<Controls />
				</LayoutProvider>,
			);
			expectControls(button, icon);
		},
	);

	it('overrides individual families and inherits the rest', () => {
		render(
			<LayoutProvider density="compact" sizes={{ button: 'lg' }}>
				<LayoutProvider sizes={{ button: undefined, iconButton: 'xs' }}>
					<Controls />
				</LayoutProvider>
			</LayoutProvider>,
		);
		expectControls('h-10', 'h-6');
	});

	it('lets an inner density replace inherited sizes', () => {
		render(
			<LayoutProvider sizes={{ button: 'lg', iconButton: 'lg' }}>
				<LayoutProvider density="comfortable">
					<Controls />
				</LayoutProvider>
			</LayoutProvider>,
		);
		expectControls('h-8', 'h-8');
	});
});
