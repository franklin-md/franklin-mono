import type { Patch } from './types.js';

export function invertPatch(patch: Patch): Patch {
	switch (patch.kind) {
		case 'hunk':
			return { ...patch, old: patch.new, new: patch.old };
		case 'addfile':
			return { kind: 'rmfile', path: patch.path };
		case 'rmfile':
			return { kind: 'addfile', path: patch.path };
		case 'binary':
			return { ...patch, old: patch.new, new: patch.old };
	}
}
