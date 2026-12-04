import { diffArrays } from 'diff';

import { contentEquals } from './equal.js';
import type { Content, Hunk, Patch } from './types.js';

// As in Darcs: a new file is an empty file and then a hunk with its text; a
// removed file is a hunk that takes its text away and then the removal.
export function diffFiles(
	path: string,
	before: Content | undefined,
	after: Content | undefined,
): Patch[] {
	if (before === undefined) {
		return after === undefined
			? []
			: [{ kind: 'addfile', path }, ...diffContent(path, '', after)];
	}
	if (after === undefined) {
		return [...diffContent(path, before, ''), { kind: 'rmfile', path }];
	}
	return diffContent(path, before, after);
}

function diffContent(path: string, before: Content, after: Content): Patch[] {
	if (typeof before === 'string' && typeof after === 'string') {
		return diffText(path, before, after);
	}
	return contentEquals(before, after)
		? []
		: [{ kind: 'binary', path, old: before, new: after }];
}

// Each hunk's line is counted in the text the hunks before it have already
// changed, so the hunks apply one after another, as Darcs records them.
function diffText(path: string, before: string, after: string): Hunk[] {
	const hunks: Hunk[] = [];
	let line = 1;
	let old: string[] = [];
	let added: string[] = [];
	const close = () => {
		if (old.length > 0 || added.length > 0) {
			hunks.push({ kind: 'hunk', path, line, old, new: added });
			line += added.length;
			old = [];
			added = [];
		}
	};
	for (const change of diffArrays(before.split('\n'), after.split('\n'))) {
		if (change.removed) {
			old.push(...change.value);
		} else if (change.added) {
			added.push(...change.value);
		} else {
			close();
			line += change.value.length;
		}
	}
	close();
	return hunks;
}
