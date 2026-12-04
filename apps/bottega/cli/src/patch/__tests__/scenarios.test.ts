import { describe, expect, it } from 'vitest';

import { createPatchClient } from '../client.js';
import type { Patch } from '../types.js';
import { hunk } from '../patch.js';

// The scenarios of the brief (apps/bottega/spec/cli/patch.md), each as two
// branches' patches in the log: A's first, then B's. "Swap" means B's patch
// can move in front of A's on its own, as it must when B commits first.
const patches = createPatchClient();
const base = 'a\nb\nc\nd\ne\n';

function only(list: readonly Patch[], kind: Patch['kind']): Patch {
	const found = list.find((patch) => patch.kind === kind);
	if (found === undefined) {
		throw new Error(`no ${kind} patch in ${JSON.stringify(list)}`);
	}
	return found;
}

describe('the brief’s scenarios', () => {
	it('A changes one line, B another, far apart: swap', () => {
		const a = hunk('f', 2, ['b'], ['B']);
		const b = hunk('f', 4, ['d'], ['D']);

		expect(patches.commute(a, b)).toEqual({ kind: 'swapped', q: b, p: a });
	});

	it('B rewrites the line A changed: conflict', () => {
		const a = hunk('f', 2, ['b'], ['B']);
		const b = hunk('f', 2, ['B'], ['X']);

		expect(patches.commute(a, b).kind).toBe('conflict');
	});

	// The brief's table said "conflict, for now"; the person chose Darcs's rule
	// on 2026-12-04, under which two replacements side by side swap.
	it('A and B change neighbouring lines: swap, as in Darcs', () => {
		const a = hunk('f', 2, ['b'], ['B']);
		const b = hunk('f', 3, ['c'], ['C']);

		expect(patches.commute(a, b)).toEqual({ kind: 'swapped', q: b, p: a });
	});

	it('A inserts a line next to a line B changes: conflict, as in Darcs', () => {
		const a = hunk('f', 3, [], ['x']);
		const b = hunk('f', 4, ['c'], ['C']);

		expect(patches.commute(a, b).kind).toBe('conflict');
	});

	it('A adds five lines, B changes the third: conflict', () => {
		const a = hunk('f', 2, [], ['n1', 'n2', 'n3', 'n4', 'n5']);
		const b = hunk('f', 4, ['n3'], ['N3']);

		expect(patches.commute(a, b).kind).toBe('conflict');
	});

	it('A deletes two lines, B the next two: conflict', () => {
		const a = hunk('f', 2, ['b', 'c'], []);
		const b = hunk('f', 2, ['d', 'e'], []);

		expect(patches.commute(a, b).kind).toBe('conflict');
	});

	it('A adds a line, B removes it: conflict, and both patches stay', () => {
		const a = hunk('f', 2, [], ['x']);
		const b = hunk('f', 2, ['x'], []);

		expect(patches.commute(a, b).kind).toBe('conflict');
		// The disk shows nothing, but each branch still has its patch.
		expect(patches.sameEffect(base, [a, b], [])).toBe(true);
	});

	// Joining A's two patches waits (the person, 2026-12-04); what holds now is
	// that neither of A's patches can pass B's on its own.
	it('A, then B, then A again on one line: neither of A’s patches passes B’s', () => {
		const a1 = hunk('f', 2, ['b'], ['b1']);
		const b = hunk('f', 2, ['b1'], ['b2']);
		const a2 = hunk('f', 2, ['b2'], ['b3']);

		expect(patches.commute(a1, b).kind).toBe('conflict');
		expect(patches.commute(b, a2).kind).toBe('conflict');
	});

	// The person's note "Contested hunk, both uncommitted": A appends a class,
	// then R replaces the token, and R commits first.
	it('contested hunk: conflict, and the stated swap passes the same-effect check', () => {
		const start = 'text-[var(--x)]\n';
		const a = hunk('f', 1, ['text-[var(--x)]'], ['text-[var(--x)] font-bold']);
		const r = hunk(
			'f',
			1,
			['text-[var(--x)] font-bold'],
			['text-destructive font-bold'],
		);
		const rStated = hunk('f', 1, ['text-[var(--x)]'], ['text-destructive']);
		const aStated = hunk(
			'f',
			1,
			['text-destructive'],
			['text-destructive font-bold'],
		);
		const aWrong = hunk('f', 1, ['text-destructive'], ['text-destructive']);

		expect(patches.commute(a, r).kind).toBe('conflict');
		expect(patches.sameEffect(start, [a, r], [rStated, aStated])).toBe(true);
		expect(patches.sameEffect(start, [a, r], [rStated, aWrong])).toBe(false);
	});

	it('A and B change different files: swap, and neither changes', () => {
		const a = hunk('f', 2, ['b'], ['B']);
		const b = hunk('g', 2, ['b'], ['X']);

		expect(patches.commute(a, b)).toEqual({ kind: 'swapped', q: b, p: a });
	});

	it('A creates a file, B changes a line in it: conflict', () => {
		const created = patches.diff('g', undefined, 'one\ntwo\n');
		const b = hunk('g', 2, ['two'], ['TWO']);

		expect(created.map((patch) => patch.kind)).toEqual(['addfile', 'hunk']);
		expect(patches.commute(only(created, 'hunk'), b).kind).toBe('conflict');
		expect(patches.commute(only(created, 'addfile'), b).kind).toBe('conflict');
	});

	// Until Darcs's `Move` is built, a rename is a removal and an addition.
	it('A renames a file B is editing: conflict', () => {
		const b = hunk('f', 2, ['b'], ['B']);
		const edited = 'a\nB\nc\nd\ne\n';
		const removed = patches.diff('f', edited, undefined);
		const added = patches.diff('g', undefined, edited);

		expect(removed.map((patch) => patch.kind)).toEqual(['hunk', 'rmfile']);
		expect(patches.commute(b, only(removed, 'hunk')).kind).toBe('conflict');
		expect(patches.commute(b, only(added, 'hunk')).kind).toBe('swapped');
	});
});
