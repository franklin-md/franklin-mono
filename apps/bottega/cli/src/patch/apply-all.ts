import { applyPatch } from './apply.js';
import type { ApplyResult, Content, Patch } from './types.js';

// Applies patches in order and stops at the first that does not fit.
export function applyPatches(
	content: Content | undefined,
	patches: readonly Patch[],
): ApplyResult {
	let result: ApplyResult = { applies: true, content };
	for (const patch of patches) {
		if (!result.applies) {
			return result;
		}
		result = applyPatch(result.content, patch);
	}
	return result;
}
