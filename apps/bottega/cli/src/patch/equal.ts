import type { Content } from './types.js';

// Text and bytes are never equal: a file is text or it is not.
export function contentEquals(
	a: Content | undefined,
	b: Content | undefined,
): boolean {
	if (a === undefined || b === undefined) {
		return a === b;
	}
	if (a.kind === 'text') {
		return b.kind === 'text' && a.text === b.text;
	}
	return (
		b.kind === 'raw' &&
		a.bytes.length === b.bytes.length &&
		a.bytes.every((byte, index) => byte === b.bytes[index])
	);
}
