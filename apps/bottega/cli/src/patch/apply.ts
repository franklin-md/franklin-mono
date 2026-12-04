import { text, toContent } from './content.js';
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
				? applied(patch.new)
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
	const lines = content.text.split('\n');
	const start = hunk.line - 1;
	const compatible =
		// The source range must fit within the file. An insertion may start at the end.
		Number.isInteger(start) &&
		start >= 0 &&
		start + hunk.old.length <= lines.length &&
		// Every old line must match the source line at the same position.
		hunk.old.every((line, index) => lines[start + index] === line);
	if (!compatible) {
		return refused;
	}
	lines.splice(start, hunk.old.length, ...hunk.new);
	return applied(text(lines.join('\n')));
}
