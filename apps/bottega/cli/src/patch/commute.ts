import { hunk } from './patch.js';
import type { Commuted, Hunk, Patch } from './types.js';

const conflict: Commuted = { kind: 'conflict' };

// Darcs 2.18.5, Darcs.Patch.Prim.V1.Commute: only hunks can swap on one
// file. Bottega represents directories implicitly, so replacing a file with
// one of its descendants also imposes an order.
export function commutePatches(p: Patch, q: Patch): Commuted {
	if (p.path !== q.path) {
		if (p.path.startsWith(q.path + '/') || q.path.startsWith(p.path + '/')) {
			return conflict;
		}
		return { kind: 'swapped', q, p };
	}
	if (p.kind === 'hunk' && q.kind === 'hunk') {
		return commuteHunks(p, q);
	}
	return conflict;
}

// `commuteHunkLines`. p's line is counted before p, q's after p. With at
// least one unchanged line between them the hunks swap, and only the later
// one in the file moves, by the other's change in length. Side by side they
// swap only when both replace lines with lines: a pure insertion or deletion
// next to another hunk could not say which side of it its lines belong on.
// Overlapping hunks never swap.
function commuteHunks(p: Hunk, q: Hunk): Commuted {
	const pOld = lineCount(p.old);
	const pNew = lineCount(p.new);
	const qOld = lineCount(q.old);
	const qNew = lineCount(q.new);
	const replacements = pOld > 0 && pNew > 0 && qOld > 0 && qNew > 0;
	if (p.line + pNew < q.line || (replacements && p.line + pNew === q.line)) {
		// q lies below p: it moves up by what p added.
		return swapped(q, q.line - pNew + pOld, p, p.line);
	}
	if (q.line + qOld < p.line || (replacements && q.line + qOld === p.line)) {
		// q lies above p: p moves by what q added.
		return swapped(q, q.line, p, p.line + qNew - qOld);
	}
	return conflict;
}

function lineCount(fragment: string): number {
	let count = 0;
	for (let start = 0; start < fragment.length; ) {
		count++;
		const newline = fragment.indexOf('\n', start);
		if (newline === -1) break;
		start = newline + 1;
	}
	return count;
}

function swapped(q: Hunk, qLine: number, p: Hunk, pLine: number): Commuted {
	return {
		kind: 'swapped',
		q: hunk(q.path, qLine, q.old, q.new),
		p: hunk(p.path, pLine, p.old, p.new),
	};
}
