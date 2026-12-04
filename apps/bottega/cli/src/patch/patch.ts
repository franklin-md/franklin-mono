import { toContent } from './content.js';
import type { AddFile, Binary, ContentInput, Hunk, RmFile } from './types.js';

export function hunk(
	path: string,
	line: number,
	old: readonly string[],
	added: readonly string[],
): Hunk {
	return { kind: 'hunk', path, line, old, new: added };
}

export function addFile(path: string): AddFile {
	return { kind: 'addfile', path };
}

export function rmFile(path: string): RmFile {
	return { kind: 'rmfile', path };
}

export function binary(
	path: string,
	old: ContentInput,
	replacement: ContentInput,
): Binary {
	return {
		kind: 'binary',
		path,
		old: toContent(old),
		new: toContent(replacement),
	};
}
