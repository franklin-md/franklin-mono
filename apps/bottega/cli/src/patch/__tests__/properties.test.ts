import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { createPatchClient } from '../client.js';
import { applyPatches } from '../apply.js';
import { hunk } from '../patch.js';
import type { Patch, Swapped } from '../types.js';
import type { Edits } from './generators.js';
import { anyContent, edits } from './generators.js';

// The laws the brief holds the client to, on random texts and hunks. When one
// fails, fast-check prints the smallest case it found and the seed to replay it.
const patches = createPatchClient();
const runs = { numRuns: 2000 };

type Swap = {
	readonly base: string;
	readonly p: Patch;
	readonly q: Patch;
	readonly swapped: Swapped;
};

function swapOf({ base, hunks: [p, q] }: Edits): Swap | undefined {
	if (p === undefined || q === undefined) {
		return undefined;
	}
	const result = patches.commute(p, q);
	return result.kind === 'swapped'
		? { base, p, q, swapped: result }
		: undefined;
}

// Pairs of hunks that swap; about three in ten random pairs do.
const swaps: fc.Arbitrary<Swap> = edits(['p', 'q'])
	.map(swapOf)
	.filter((swap): swap is Swap => swap !== undefined);

// Swap the left pair (0) or the right pair (1) to go from P Q R to R Q P.
const leftFirst = [0, 1, 0] as const;
const rightFirst = [1, 0, 1] as const;

function followRoute(
	start: readonly [Patch, Patch, Patch],
	route: readonly (0 | 1)[],
): [Patch, Patch, Patch] | undefined {
	const ordered: [Patch, Patch, Patch] = [...start];
	for (const left of route) {
		const right = left === 0 ? 1 : 2;
		const result = patches.commute(ordered[left], ordered[right]);
		if (result.kind === 'conflict') {
			return undefined;
		}
		ordered[left] = result.q;
		ordered[right] = result.p;
	}
	return ordered;
}

describe('diff', () => {
	it('gives patches that take before to after', () => {
		fc.assert(
			fc.property(anyContent, anyContent, (before, after) => {
				const result = applyPatches(before, patches.diff('f', before, after));
				expect(result).toEqual({ applies: true, content: after });
			}),
			runs,
		);
	});
});

describe('invert', () => {
	it('undoes a patch', () => {
		fc.assert(
			fc.property(anyContent, anyContent, (before, after) => {
				const list = patches.diff('f', before, after);
				const undo = list.map((patch) => patches.invert(patch)).reverse();
				expect(patches.sameEffect(before, [...list, ...undo], [])).toBe(true);
			}),
			runs,
		);
	});
});

describe('commute', () => {
	it('keeps the result: p then q, and q′ then p′, give the same text', () => {
		fc.assert(
			fc.property(swaps, ({ base, p, q, swapped }) => {
				expect(patches.sameEffect(base, [p, q], [swapped.q, swapped.p])).toBe(
					true,
				);
			}),
			runs,
		);
	});

	it('gives the first pair again when swapped back', () => {
		fc.assert(
			fc.property(swaps, ({ p, q, swapped }) => {
				expect(patches.commute(swapped.q, swapped.p)).toEqual({
					kind: 'swapped',
					q: p,
					p: q,
				});
			}),
			runs,
		);
	});

	it('moves both replacements up one line when they cross an insertion', () => {
		// In a b c d e, insert at the top, then replace c and e at lines 4 and 6.
		const insert = hunk('f', 1, [], ['new']);
		const original = [
			insert,
			hunk('f', 4, ['c'], ['C']),
			hunk('f', 6, ['e'], ['E']),
		] as const;
		const expected = [
			hunk('f', 5, ['e'], ['E']),
			hunk('f', 3, ['c'], ['C']),
			insert,
		];
		expect(followRoute(original, leftFirst)).toEqual(expected);
		expect(followRoute(original, rightFirst)).toEqual(expected);
	});

	it('reorders three patches to the same patches by either route', () => {
		fc.assert(
			fc.property(edits(['p', 'q', 'r']), ({ hunks: [p, q, r] }) => {
				if (p === undefined || q === undefined || r === undefined) {
					throw new Error('Expected three generated hunks');
				}
				const original = [p, q, r] as const;
				expect(followRoute(original, leftFirst)).toEqual(
					followRoute(original, rightFirst),
				);
			}),
			runs,
		);
	});
});
