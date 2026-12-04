import { describe, expect, it } from 'vitest';

import { err, ok } from '../result.js';
import type { Result } from '../result.js';

function half(n: number): Result<number, string> {
	return n % 2 === 0 ? ok(n / 2) : err(`${n} is odd`);
}

describe('Result', () => {
	it('carries a value when ok', () => {
		expect(half(4)).toEqual({ ok: true, value: 2 });
	});

	it('carries an error when not', () => {
		expect(half(3)).toEqual({ ok: false, error: '3 is odd' });
	});

	it('narrows on ok', () => {
		const result = half(8);
		expect(result.ok ? result.value + 1 : result.error).toBe(5);
	});
});
