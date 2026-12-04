import type { AddFile, Binary, Content, Hunk, RmFile } from './types.js';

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
	old: Content,
	replacement: Content,
): Binary {
	return { kind: 'binary', path, old, new: replacement };
}
