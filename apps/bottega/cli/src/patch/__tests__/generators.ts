import fc from 'fast-check';

import { raw, text } from '../content.js';
import { hunk } from '../patch.js';
import type { Content, Hunk } from '../types.js';

// fast-check uses these generators to exercise the patch laws and shrink
// failures. The Darcs recorder also uses edits() to sample valid hunk pairs.

export const path = 'f';

export type Edits = {
	readonly base: string;
	readonly hunks: readonly Hunk[];
};

/** A text of the given lines, each ending with a newline. */
export function joinTerminatedLines(lines: readonly string[]): string {
	return lines.map((line) => `${line}\n`).join('');
}

/**
 * A text of up to eight distinct lines and one hunk for each name, each on the
 * text the ones before it left. The lines a hunk adds are fresh (`p1`, `p2`,
 * … for the name `p`), so every line stays distinct and Darcs's own diff of
 * the texts finds exactly these hunks.
 */
export function edits(names: readonly string[]): fc.Arbitrary<Edits> {
	return fc.integer({ min: 0, max: 8 }).chain((count) => {
		const lines = Array.from({ length: count }, (_, index) => `b${index + 1}`);
		return hunksOn(lines, names).map((hunks) => ({
			base: joinTerminatedLines(lines),
			hunks,
		}));
	});
}

function hunksOn(
	lines: readonly string[],
	names: readonly string[],
): fc.Arbitrary<Hunk[]> {
	const [name, ...rest] = names;
	if (name === undefined) {
		return fc.constant([]);
	}
	const nextEdit = fc.integer({ min: 0, max: lines.length }).chain((start) =>
		fc
			.tuple(
				fc.integer({ min: 0, max: lines.length - start }),
				fc.integer({ min: 0, max: 3 }),
			)
			.filter(([removed, added]) => removed + added > 0)
			.map(([removed, added]) => {
				const after = [...lines];
				const inserted = Array.from(
					{ length: added },
					(_, i) => `${name}${i + 1}`,
				);
				const deleted = after.splice(start, removed, ...inserted);
				const edit = hunk(
					path,
					start + 1,
					joinTerminatedLines(deleted),
					joinTerminatedLines(inserted),
				);
				return { edit, after };
			}),
	);
	return nextEdit.chain(({ edit, after }) =>
		hunksOn(after, rest).map((more) => [edit, ...more]),
	);
}

/** Any text, repeated lines and a missing final newline included. */
export const anyText: fc.Arbitrary<string> = fc
	.array(fc.constantFrom('a', 'b', 'c', '', '\r'), { maxLength: 12 })
	.map((lines) => lines.join('\n'));

/** Explicit raw bytes can hold any sequence, including empty or valid UTF-8. */
export const anyContent: fc.Arbitrary<Content | undefined> = fc.oneof(
	fc.constant(undefined),
	anyText.map(text),
	fc.uint8Array({ maxLength: 4 }).map(raw),
);
