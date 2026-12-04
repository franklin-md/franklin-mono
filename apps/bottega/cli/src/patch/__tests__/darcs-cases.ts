import { readFileSync } from 'node:fs';

// Darcs's answers on random pairs of hunks, recorded once by
// darcs-record.test.ts and checked in, so the comparison runs without Darcs.
// The first line names the Darcs version and the seed; each other line is one
// case.
export const casesFile = new URL('./darcs-cases.jsonl', import.meta.url);

export type DarcsHunk = {
	readonly line: number;
	readonly old: readonly string[];
	readonly new: readonly string[];
};

export type DarcsCase = {
	readonly base: string;
	readonly afterP: string;
	readonly afterQ: string;
	/** p and q as Darcs recorded them from the three texts. */
	readonly p: DarcsHunk;
	readonly q: DarcsHunk;
	/** q′ then p′ as Darcs stored them after the swap, or no swap. */
	readonly darcs:
		| { readonly kind: 'swapped'; readonly q: DarcsHunk; readonly p: DarcsHunk }
		| { readonly kind: 'conflict' };
};

export type DarcsCasesHeader = {
	readonly darcs: string;
	readonly seed: number;
};

export function readDarcsCases(): {
	header: DarcsCasesHeader;
	cases: DarcsCase[];
} {
	const [header, ...cases] = readFileSync(casesFile, 'utf8')
		.split('\n')
		.filter((line) => line !== '')
		.map((line): unknown => JSON.parse(line));
	return {
		header: header as DarcsCasesHeader,
		cases: cases as DarcsCase[],
	};
}
