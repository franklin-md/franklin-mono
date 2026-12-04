import type {
	Content,
	ContentInput,
	RawContent,
	TextContent,
} from './types.js';

// `ignoreBOM` keeps a leading byte-order mark in the text, so the file comes
// back byte for byte.
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

export function text(value: string): TextContent {
	return { kind: 'text', text: value };
}

export function raw(bytes: Uint8Array): RawContent {
	return { kind: 'raw', bytes };
}

// Buffer.slice() can share storage. Construct a Uint8Array to copy its bytes.
export function snapshotContent(content: Content): Content {
	return content.kind === 'raw'
		? raw(new Uint8Array(content.bytes))
		: text(content.text);
}

export function toContent(input: ContentInput): Content;
export function toContent(input: ContentInput | undefined): Content | undefined;
export function toContent(
	input: ContentInput | undefined,
): Content | undefined {
	return typeof input === 'string' ? text(input) : input;
}

/**
 * A file's bytes as `Content`: text when they are UTF-8 with no NUL byte, as
 * git also guesses, otherwise the bytes themselves.
 */
export function fileContent(bytes: Uint8Array): Content {
	if (bytes.includes(0)) {
		return raw(bytes);
	}
	try {
		return text(utf8.decode(bytes));
	} catch {
		return raw(bytes);
	}
}
