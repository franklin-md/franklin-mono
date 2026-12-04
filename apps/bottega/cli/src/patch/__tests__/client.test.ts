import { describe, expect, it } from 'vitest';

import { fileContent } from '../content.js';
import { createPatchClient } from '../client.js';
import { hunk } from './hunk.js';

const patches = createPatchClient();
// A path with no file holds `undefined`.
const noFile = undefined;
const bytes = Uint8Array.of(0, 1, 2);
const otherBytes = Uint8Array.of(0, 9);

describe('diff', () => {
	it('gives one hunk per run of changed lines, each counted after the ones before', () => {
		expect(patches.diff('f', 'a\nb\nc\nd\n', 'a\nX\nY\nc\nD\n')).toEqual([
			hunk(2, ['b'], ['X', 'Y']),
			hunk(5, ['d'], ['D']),
		]);
	});

	it('gives nothing for an unchanged file', () => {
		expect(patches.diff('f', 'a\n', 'a\n')).toEqual([]);
		expect(patches.diff('f', noFile, undefined)).toEqual([]);
		expect(patches.diff('f', bytes, Uint8Array.of(0, 1, 2))).toEqual([]);
	});

	it('treats a missing final newline as a change to the last line', () => {
		expect(patches.diff('f', 'a\n', 'a')).toEqual([hunk(2, [''], [])]);
	});

	it('keeps a carriage return as part of its line', () => {
		expect(patches.diff('f', 'a\r\nb\r\n', 'a\r\nB\r\n')).toEqual([
			hunk(2, ['b\r'], ['B\r']),
		]);
	});

	it('adds a new file empty, then its text as a hunk, as Darcs does', () => {
		expect(patches.diff('f', noFile, 'a\nb\n')).toEqual([
			{ kind: 'addfile', path: 'f' },
			hunk(1, [], ['a', 'b']),
		]);
		expect(patches.diff('f', noFile, '')).toEqual([
			{ kind: 'addfile', path: 'f' },
		]);
	});

	it('takes a removed file’s text away as a hunk, then removes it', () => {
		expect(patches.diff('f', 'a\n', noFile)).toEqual([
			hunk(1, ['a'], []),
			{ kind: 'rmfile', path: 'f' },
		]);
	});

	it('replaces a file whole when either side is not text', () => {
		expect(patches.diff('f', bytes, otherBytes)).toEqual([
			{ kind: 'binary', path: 'f', old: bytes, new: otherBytes },
		]);
		expect(patches.diff('f', 'a\n', bytes)).toEqual([
			{ kind: 'binary', path: 'f', old: 'a\n', new: bytes },
		]);
		expect(patches.diff('f', noFile, bytes)).toEqual([
			{ kind: 'addfile', path: 'f' },
			{ kind: 'binary', path: 'f', old: '', new: bytes },
		]);
	});
});

describe('apply', () => {
	it('applies a hunk only where its old lines are exactly there', () => {
		expect(patches.apply('a\nb\n', hunk(2, ['b'], ['B']))).toEqual({
			applies: true,
			content: 'a\nB\n',
		});
		expect(patches.apply('a\nc\n', hunk(2, ['b'], ['B']))).toEqual({
			applies: false,
		});
		expect(patches.apply('a\n', hunk(3, ['b'], []))).toEqual({
			applies: false,
		});
		expect(patches.apply(noFile, hunk(1, [], ['a']))).toEqual({
			applies: false,
		});
		expect(patches.apply(bytes, hunk(1, [], ['a']))).toEqual({
			applies: false,
		});
	});

	it('adds a file only where there is none, and removes only an empty one', () => {
		expect(patches.apply(noFile, { kind: 'addfile', path: 'f' })).toEqual({
			applies: true,
			content: '',
		});
		expect(patches.apply('', { kind: 'addfile', path: 'f' })).toEqual({
			applies: false,
		});
		expect(patches.apply('', { kind: 'rmfile', path: 'f' })).toEqual({
			applies: true,
			content: noFile,
		});
		expect(patches.apply('a\n', { kind: 'rmfile', path: 'f' })).toEqual({
			applies: false,
		});
	});

	it('replaces binary content only when the old content is there', () => {
		const binary = {
			kind: 'binary',
			path: 'f',
			old: bytes,
			new: otherBytes,
		} as const;

		expect(patches.apply(Uint8Array.of(0, 1, 2), binary)).toEqual({
			applies: true,
			content: otherBytes,
		});
		expect(patches.apply(otherBytes, binary)).toEqual({ applies: false });
		expect(patches.apply(noFile, binary)).toEqual({ applies: false });
	});
});

describe('invert', () => {
	it('swaps a hunk’s sides and keeps its line', () => {
		expect(patches.invert(hunk(2, ['b'], ['B', 'C']))).toEqual(
			hunk(2, ['B', 'C'], ['b']),
		);
	});

	it('turns adding a file into removing it, and back', () => {
		expect(patches.invert({ kind: 'addfile', path: 'f' })).toEqual({
			kind: 'rmfile',
			path: 'f',
		});
		expect(patches.invert({ kind: 'rmfile', path: 'f' })).toEqual({
			kind: 'addfile',
			path: 'f',
		});
	});
});

describe('commute', () => {
	it('never swaps an added or removed file, or a binary change, with anything on its own file', () => {
		const add = { kind: 'addfile', path: 'f' } as const;
		const remove = { kind: 'rmfile', path: 'f' } as const;
		const binary = { kind: 'binary', path: 'f', old: '', new: bytes } as const;

		expect(patches.commute(add, binary).kind).toBe('conflict');
		expect(patches.commute(hunk(1, ['a'], []), remove).kind).toBe('conflict');
		expect(patches.commute(add, { ...remove, path: 'g' }).kind).toBe('swapped');
	});
});

describe('sameEffect', () => {
	it('is false when either list does not apply', () => {
		expect(patches.sameEffect('a\n', [hunk(1, ['x'], [])], [])).toBe(false);
	});

	it('refuses patches of more than one path', () => {
		expect(() =>
			patches.sameEffect(
				'a\n',
				[hunk(1, ['a'], [])],
				[{ kind: 'rmfile', path: 'g' }],
			),
		).toThrow('one path');
	});
});

describe('fileContent', () => {
	it('reads UTF-8 with no NUL byte as text, and anything else as bytes', () => {
		expect(fileContent(new TextEncoder().encode('é\n'))).toBe('é\n');
		expect(fileContent(Uint8Array.of(0x61, 0, 0x62))).toEqual(
			Uint8Array.of(0x61, 0, 0x62),
		);
		expect(fileContent(Uint8Array.of(0xff, 0xfe))).toEqual(
			Uint8Array.of(0xff, 0xfe),
		);
		expect(fileContent(new Uint8Array())).toBe('');
	});

	it('keeps a byte-order mark, so the text comes back byte for byte', () => {
		const marked = Uint8Array.of(0xef, 0xbb, 0xbf, 0x61);

		expect(new TextEncoder().encode(fileContent(marked) as string)).toEqual(
			marked,
		);
	});
});
