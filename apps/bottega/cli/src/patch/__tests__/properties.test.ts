import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { createPatchClient } from '../client.js';
import { applyPatches } from '../apply-all.js';
import type { Patch, Swapped } from '../types.js';
import type { Edits } from './arbitraries.js';
import { anyContent, edits } from './arbitraries.js';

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

// Two routes from p q r to r q p, each by three swaps.
function routes(p: Patch, q: Patch, r: Patch) {
	const swap = (a: Patch, b: Patch) => {
		const result = patches.commute(a, b);
		return result.kind === 'swapped' ? [result.q, result.p] : undefined;
	};
	const qrFirst = () => {
		const [r1, q1] = swap(q, r) ?? [];
		const [r2, p1] = r1 === undefined ? [] : (swap(p, r1) ?? []);
		const [q2, p2] =
			p1 === undefined || q1 === undefined ? [] : (swap(p1, q1) ?? []);
		return r2 && q2 && p2 ? [r2, q2, p2] : undefined;
	};
	const pqFirst = () => {
		const [q1, p1] = swap(p, q) ?? [];
		const [r1, p2] = p1 === undefined ? [] : (swap(p1, r) ?? []);
		const [r2, q2] =
			q1 === undefined || r1 === undefined ? [] : (swap(q1, r1) ?? []);
		return r2 && q2 && p2 ? [r2, q2, p2] : undefined;
	};
	return { qrFirst: qrFirst(), pqFirst: pqFirst() };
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

	it('reorders three patches to the same patches by either route', () => {
		fc.assert(
			fc.property(edits(['p', 'q', 'r']), ({ hunks: [p, q, r] }) => {
				if (p === undefined || q === undefined || r === undefined) {
					return;
				}
				const { qrFirst, pqFirst } = routes(p, q, r);
				expect(qrFirst).toEqual(pqFirst);
			}),
			runs,
		);
	});
});
