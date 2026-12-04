import { describe, expect, it } from 'vitest';

import { applyPatches } from '../apply.js';
import { fileContent, raw, text } from '../content.js';
import { createPatchClient } from '../client.js';
import { addFile, binary, hunk, rmFile } from '../patch.js';

const patches = createPatchClient();
// A path with no file holds `undefined`.
const noFile = undefined;
const bytes = raw(Uint8Array.of(0, 1, 2));
const otherBytes = raw(Uint8Array.of(0, 9));

describe('diff', () => {
	it('gives one hunk per run of changed lines, each counted after the ones before', () => {
		expect(patches.diff('f', 'a\nb\nc\nd\n', 'a\nX\nY\nc\nD\n')).toEqual([
			hunk('f', 2, ['b'], ['X', 'Y']),
			hunk('f', 5, ['d'], ['D']),
		]);
	});

	it('gives nothing for an unchanged file', () => {
		expect(patches.diff('f', 'a\n', 'a\n')).toEqual([]);
		expect(patches.diff('f', noFile, undefined)).toEqual([]);
		expect(patches.diff('f', bytes, raw(Uint8Array.of(0, 1, 2)))).toEqual([]);
	});

	it('accepts a string wherever it accepts explicit text', () => {
		const edit = hunk('f', 1, ['one'], ['two']);
		expect(patches.diff('f', 'one', text('two'))).toEqual([edit]);
		expect(patches.diff('f', text('one'), 'two')).toEqual([edit]);
		expect(patches.apply(text('one'), edit)).toEqual({
			applies: true,
			content: text('two'),
		});
		expect(applyPatches('one', [])).toEqual({
			applies: true,
			content: { kind: 'text', text: 'one' },
		});
	});

	it('treats a missing final newline as a change to the last line', () => {
		expect(patches.diff('f', 'a\n', 'a')).toEqual([hunk('f', 2, [''], [])]);
	});

	it('keeps a carriage return as part of its line', () => {
		expect(patches.diff('f', 'a\r\nb\r\n', 'a\r\nB\r\n')).toEqual([
			hunk('f', 2, ['b\r'], ['B\r']),
		]);
	});

	it('adds a new file empty, then its text as a hunk, as Darcs does', () => {
		expect(patches.diff('f', noFile, 'a\nb\n')).toEqual([
			addFile('f'),
			hunk('f', 1, [], ['a', 'b']),
		]);
		expect(patches.diff('f', noFile, '')).toEqual([addFile('f')]);
	});

	it('takes a removed file’s text away as a hunk, then removes it', () => {
		expect(patches.diff('f', 'a\n', noFile)).toEqual([
			hunk('f', 1, ['a'], []),
			rmFile('f'),
		]);
	});

	it('replaces a file whole when either side is not text', () => {
		expect(patches.diff('f', bytes, otherBytes)).toEqual([
			binary('f', bytes, otherBytes),
		]);
		expect(patches.diff('f', 'a\n', bytes)).toEqual([
			binary('f', 'a\n', bytes),
		]);
		expect(patches.diff('f', noFile, bytes)).toEqual([
			addFile('f'),
			binary('f', '', bytes),
		]);
	});
});

describe('apply', () => {
	it('applies a hunk only where its old lines are exactly there', () => {
		expect(patches.apply('a\nb\n', hunk('f', 2, ['b'], ['B']))).toEqual({
			applies: true,
			content: text('a\nB\n'),
		});
		expect(patches.apply('a\nc\n', hunk('f', 2, ['b'], ['B']))).toEqual({
			applies: false,
		});
		expect(patches.apply('a\n', hunk('f', 3, ['b'], []))).toEqual({
			applies: false,
		});
		expect(patches.apply(noFile, hunk('f', 1, [], ['a']))).toEqual({
			applies: false,
		});
		expect(patches.apply(bytes, hunk('f', 1, [], ['a']))).toEqual({
			applies: false,
		});
	});

	it('adds a file only where there is none, and removes only an empty one', () => {
		expect(patches.apply(noFile, addFile('f'))).toEqual({
			applies: true,
			content: text(''),
		});
		expect(patches.apply('', addFile('f'))).toEqual({
			applies: false,
		});
		expect(patches.apply('', rmFile('f'))).toEqual({
			applies: true,
			content: noFile,
		});
		expect(patches.apply('a\n', rmFile('f'))).toEqual({
			applies: false,
		});
	});

	it('replaces binary content only when the old content is there', () => {
		const change = binary('f', bytes, otherBytes);

		expect(patches.apply(raw(Uint8Array.of(0, 1, 2)), change)).toEqual({
			applies: true,
			content: otherBytes,
		});
		expect(patches.apply(otherBytes, change)).toEqual({ applies: false });
		expect(patches.apply(noFile, change)).toEqual({ applies: false });
	});
});

describe('invert', () => {
	it('swaps a hunk’s sides and keeps its line', () => {
		expect(patches.invert(hunk('f', 2, ['b'], ['B', 'C']))).toEqual(
			hunk('f', 2, ['B', 'C'], ['b']),
		);
	});

	it('turns adding a file into removing it, and back', () => {
		expect(patches.invert(addFile('f'))).toEqual(rmFile('f'));
		expect(patches.invert(rmFile('f'))).toEqual(addFile('f'));
	});
});

describe('commute', () => {
	it('never swaps an added or removed file, or a binary change, with anything on its own file', () => {
		const add = addFile('f');
		const remove = rmFile('f');
		const change = binary('f', '', bytes);

		expect(patches.commute(add, change).kind).toBe('conflict');
		expect(patches.commute(hunk('f', 1, ['a'], []), remove).kind).toBe(
			'conflict',
		);
		expect(patches.commute(add, rmFile('g')).kind).toBe('swapped');
	});
});

describe('sameEffect', () => {
	it('is false when either list does not apply', () => {
		expect(patches.sameEffect('a\n', [hunk('f', 1, ['x'], [])], [])).toBe(
			false,
		);
	});

	it('refuses patches of more than one path', () => {
		expect(() =>
			patches.sameEffect('a\n', [hunk('f', 1, ['a'], [])], [rmFile('g')]),
		).toThrow('one path');
	});
});

describe('fileContent', () => {
	it('reads UTF-8 with no NUL byte as text, and anything else as bytes', () => {
		expect(fileContent(new TextEncoder().encode('é\n'))).toEqual(text('é\n'));
		expect(fileContent(Uint8Array.of(0x61, 0, 0x62))).toEqual(
			raw(Uint8Array.of(0x61, 0, 0x62)),
		);
		expect(fileContent(Uint8Array.of(0xff, 0xfe))).toEqual(
			raw(Uint8Array.of(0xff, 0xfe)),
		);
		expect(fileContent(new Uint8Array())).toEqual(text(''));
	});

	it('keeps a byte-order mark, so the text comes back byte for byte', () => {
		const marked = Uint8Array.of(0xef, 0xbb, 0xbf, 0x61);

		expect(fileContent(marked)).toEqual(text('\uFEFFa'));
	});
});
