import { snapshotContent, text, toContent } from './content.js';
import { contentEquals } from './equal.js';
import type {
	ApplyResult,
	Content,
	ContentInput,
	Hunk,
	Patch,
} from './types.js';

const refused: ApplyResult = { applies: false };

function applied(content: Content | undefined): ApplyResult {
	return { applies: true, content };
}

// A patch applies only where what it replaces is exactly there; nothing is
// found by context or fuzz.
export function applyPatch(
	input: ContentInput | undefined,
	patch: Patch,
): ApplyResult {
	const content = toContent(input);
	switch (patch.kind) {
		case 'hunk':
			return applyHunk(content, patch);
		case 'addfile':
			return content === undefined ? applied(text('')) : refused;
		case 'rmfile':
			return content?.kind === 'text' && content.text === ''
				? applied(undefined)
				: refused;
		case 'binary':
			return content !== undefined && contentEquals(content, patch.old)
				? applied(snapshotContent(patch.new))
				: refused;
	}
}

// Applies patches in order and stops at the first that does not fit.
export function applyPatches(
	content: ContentInput | undefined,
	patches: readonly Patch[],
): ApplyResult {
	let current = toContent(content);
	for (const patch of patches) {
		const result = applyPatch(current, patch);
		if (!result.applies) {
			return result;
		}
		current = result.content;
	}
	return applied(current);
}

function applyHunk(content: Content | undefined, hunk: Hunk): ApplyResult {
	if (content?.kind !== 'text') {
		return refused;
	}
	const source = content.text;
	const start = lineStart(source, hunk.line);
	const end = start + hunk.old.length;
	const compatible =
		// The requested line must exist and the source must match there exactly.
		start >= 0 &&
		source.startsWith(hunk.old, start) &&
		// Any untouched suffix must still start on a line boundary after undo or redo.
		(end === source.length ||
			(endsAtBoundary(hunk.old) && endsAtBoundary(hunk.new)));
	if (!compatible) {
		return refused;
	}
	return applied(text(source.slice(0, start) + hunk.new + source.slice(end)));
}

function endsAtBoundary(fragment: string): boolean {
	return fragment === '' || fragment.endsWith('\n');
}

function lineStart(source: string, line: number): number {
	if (!Number.isSafeInteger(line) || line < 1) {
		return -1;
	}
	let start = 0;
	for (let current = 1; current < line; current++) {
		const newline = source.indexOf('\n', start);
		if (newline === -1) {
			return -1;
		}
		start = newline + 1;
	}
	return start;
}
