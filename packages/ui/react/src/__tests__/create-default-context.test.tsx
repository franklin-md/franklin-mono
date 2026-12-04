import { renderHook } from '@testing-library/react';
import { describe, expect, expectTypeOf, it } from 'vitest';

import { createDefaultContext } from '../index.js';

describe('createDefaultContext', () => {
	it('returns the supplied default by reference outside a provider', () => {
		const fallback = { count: 0 };
		const [, useCount] = createDefaultContext('Count', fallback);

		const { result } = renderHook(useCount);

		expect(result.current).toBe(fallback);
		expectTypeOf(result.current).toEqualTypeOf<typeof fallback>();
	});

	it('accepts an explicit undefined default', () => {
		const [, useName] = createDefaultContext<string | undefined>(
			'Name',
			undefined,
		);

		const { result } = renderHook(useName);

		expect(result.current).toBeUndefined();
		expectTypeOf(result.current).toEqualTypeOf<string | undefined>();
	});

	it('reads the nearest provider even when its value is undefined', () => {
		const [Provider, useName] = createDefaultContext<string | undefined>(
			'Name',
			'fallback',
		);

		const { result } = renderHook(useName, {
			wrapper: ({ children }) => (
				<Provider value="outer">
					<Provider value={undefined}>{children}</Provider>
				</Provider>
			),
		});

		expect(result.current).toBeUndefined();
		expect(Provider).toHaveProperty('displayName', 'NameProvider');
	});
});
