import { isDeepStrictEqual } from 'node:util';

import { describe, expect, it } from 'vitest';

import { createPatchClient } from '../../client.js';
import { hunk } from '../../patch.js';
import type { Commuted, Hunk } from '../../types.js';
import { joinTerminatedLines, path } from '../generators.js';
import type { DarcsCase, DarcsHunk } from './cases.js';
import { readDarcsCases } from './cases.js';

// The comparison with Darcs: on every recorded case our diff finds the hunks
// Darcs recorded, and our swap gives Darcs's answer, line numbers included.
const patches = createPatchClient();
const { header, cases } = readDarcsCases();

function fromDarcs(darcs: DarcsHunk): Hunk {
	return hunk(
		path,
		darcs.line,
		joinTerminatedLines(darcs.old),
		joinTerminatedLines(darcs.new),
	);
}

function expected(darcs: DarcsCase['darcs']): Commuted {
	return darcs.kind === 'swapped'
		? { kind: 'swapped', q: fromDarcs(darcs.q), p: fromDarcs(darcs.p) }
		: darcs;
}

describe(`matches Darcs behaviour (${header.darcs}, seed ${header.seed})`, () => {
	it('has cases of both kinds', () => {
		const kinds = new Set(cases.map((each) => each.darcs.kind));

		expect(cases.length).toBeGreaterThanOrEqual(300);
		expect(kinds).toEqual(new Set(['swapped', 'conflict']));
	});

	it('finds the hunks Darcs finds', () => {
		const differ = cases.filter(
			(each) =>
				!isDeepStrictEqual(patches.diff(path, each.base, each.afterP), [
					fromDarcs(each.p),
				]) ||
				!isDeepStrictEqual(patches.diff(path, each.afterP, each.afterQ), [
					fromDarcs(each.q),
				]),
		);

		expect(differ).toEqual([]);
	});

	it('swaps where Darcs swaps, with the same lines, and nowhere else', () => {
		const differ = cases.filter(
			(each) =>
				!isDeepStrictEqual(
					patches.commute(fromDarcs(each.p), fromDarcs(each.q)),
					expected(each.darcs),
				),
		);

		expect(differ).toEqual([]);
	});
});
