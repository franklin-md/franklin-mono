import type { Content } from './types.js';

// `ignoreBOM` keeps a leading byte-order mark in the text, so the file comes
// back byte for byte.
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

/**
 * A file's bytes as `Content`: text when they are UTF-8 with no NUL byte, as
 * git also guesses, otherwise the bytes themselves.
 */
export function fileContent(bytes: Uint8Array): Content {
	if (bytes.includes(0)) {
		return bytes;
	}
	try {
		return utf8.decode(bytes);
	} catch {
		return bytes;
	}
}
