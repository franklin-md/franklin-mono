import { contentEquals } from './equal.js';
import type { ApplyResult, Content, Hunk, Patch } from './types.js';

const refused: ApplyResult = { applies: false };

function applied(content: Content | undefined): ApplyResult {
	return { applies: true, content };
}

// A patch applies only where what it replaces is exactly there; nothing is
// found by context or fuzz.
export function applyPatch(
	content: Content | undefined,
	patch: Patch,
): ApplyResult {
	switch (patch.kind) {
		case 'hunk':
			return applyHunk(content, patch);
		case 'addfile':
			return content === undefined ? applied('') : refused;
		case 'rmfile':
			return content === '' ? applied(undefined) : refused;
		case 'binary':
			return content !== undefined && contentEquals(content, patch.old)
				? applied(patch.new)
				: refused;
	}
}

// Applies patches in order and stops at the first that does not fit.
export function applyPatches(
	content: Content | undefined,
	patches: readonly Patch[],
): ApplyResult {
	let current = content;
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
	if (typeof content !== 'string') {
		return refused;
	}
	const lines = content.split('\n');
	const start = hunk.line - 1;
	const fits =
		Number.isInteger(start) &&
		start >= 0 &&
		start + hunk.old.length <= lines.length &&
		hunk.old.every((line, index) => lines[start + index] === line);
	if (!fits) {
		return refused;
	}
	lines.splice(start, hunk.old.length, ...hunk.new);
	return applied(lines.join('\n'));
}
