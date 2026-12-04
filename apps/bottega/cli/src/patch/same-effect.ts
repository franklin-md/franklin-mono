import { applyPatches } from './apply.js';
import { contentEquals } from './equal.js';
import type { ContentInput, Patch } from './types.js';

export function sameEffect(
	content: ContentInput | undefined,
	a: readonly Patch[],
	b: readonly Patch[],
): boolean {
	const paths = new Set([...a, ...b].map((patch) => patch.path));
	if (paths.size > 1) {
		// Patches on different paths always swap, so a stated swap is on one path.
		throw new Error(
			`sameEffect takes the patches of one path, got ${[...paths].join(', ')}`,
		);
	}
	const left = applyPatches(content, a);
	const right = applyPatches(content, b);
	return (
		left.applies && right.applies && contentEquals(left.content, right.content)
	);
}
