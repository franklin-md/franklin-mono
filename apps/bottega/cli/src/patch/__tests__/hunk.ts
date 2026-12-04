import type { Hunk } from '../types.js';

export function hunk(
	line: number,
	old: readonly string[],
	added: readonly string[],
	path = 'f',
): Hunk {
	return { kind: 'hunk', path, line, old, new: added };
}
