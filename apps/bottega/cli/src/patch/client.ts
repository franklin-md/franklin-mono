import { applyPatch } from './apply.js';
import { commutePatches } from './commute.js';
import { diffFiles } from './diff.js';
import { invertPatch } from './invert.js';
import { sameEffect } from './same-effect.js';
import type { PatchClient, PatchSettings } from './types.js';

const darcs: PatchSettings = { neighbours: 'darcs', addThenRemove: 'keep' };

// Each setting has one value for now, so `commute` reads none of them; the
// others are TODOs in `PatchSettings`.
export function createPatchClient(
	settings: PatchSettings = darcs,
): PatchClient {
	return {
		settings,
		diff: diffFiles,
		apply: applyPatch,
		invert: invertPatch,
		commute: commutePatches,
		sameEffect,
	};
}
