import { diffArrays } from 'diff';

import { text, toContent } from './content.js';
import { contentEquals } from './equal.js';
import { addFile, binary, hunk, rmFile } from './patch.js';
import type { Content, ContentInput, Hunk, Patch } from './types.js';

// As in Darcs: a new file is an empty file and then a hunk with its text; a
// removed file is a hunk that takes its text away and then the removal.
export function diffFile(
	path: string,
	beforeInput: ContentInput | undefined,
	afterInput: ContentInput | undefined,
): Patch[] {
	const before = toContent(beforeInput);
	const after = toContent(afterInput);
	if (before === undefined) {
		return after === undefined
			? []
			: [addFile(path), ...diffContent(path, text(''), after)];
	}
	if (after === undefined) {
		return [...diffContent(path, before, text('')), rmFile(path)];
	}
	return diffContent(path, before, after);
}

function diffContent(path: string, before: Content, after: Content): Patch[] {
	if (before.kind === 'text' && after.kind === 'text') {
		return diffText(path, before.text, after.text);
	}
	return contentEquals(before, after) ? [] : [binary(path, before, after)];
}

// Each hunk's line is counted in the text the hunks before it have already
// changed, so the hunks apply one after another, as Darcs records them.
function diffText(path: string, before: string, after: string): Hunk[] {
	const hunks: Hunk[] = [];
	let line = 1;
	let old: string[] = [];
	let added: string[] = [];
	const finishHunk = () => {
		if (old.length > 0 || added.length > 0) {
			hunks.push(hunk(path, line, old, added));
			line += added.length;
			old = [];
			added = [];
		}
	};
	// diffArrays returns runs of removed, added, or unchanged lines. Unchanged
	// runs have neither flag and separate adjacent edits into distinct hunks.
	for (const change of diffArrays(before.split('\n'), after.split('\n'))) {
		if (change.removed) {
			old.push(...change.value);
		} else if (change.added) {
			added.push(...change.value);
		} else {
			finishHunk();
			line += change.value.length;
		}
	}
	finishHunk();
	return hunks;
}
