import type { Content } from './types.js';

// Text and bytes are never equal: a file is text or it is not.
export function contentEquals(
	a: Content | undefined,
	b: Content | undefined,
): boolean {
	if (typeof a === 'string' || typeof b === 'string' || a === undefined) {
		return a === b;
	}
	if (b === undefined || a.length !== b.length) {
		return false;
	}
	return a.every((byte, index) => byte === b[index]);
}
