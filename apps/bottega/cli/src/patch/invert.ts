import { addFile, binary, hunk, rmFile } from './patch.js';
import type { Patch } from './types.js';

export function invertPatch(patch: Patch): Patch {
	switch (patch.kind) {
		case 'hunk':
			return hunk(patch.path, patch.line, patch.new, patch.old);
		case 'addfile':
			return rmFile(patch.path);
		case 'rmfile':
			return addFile(patch.path);
		case 'binary':
			return binary(patch.path, patch.new, patch.old);
	}
}
