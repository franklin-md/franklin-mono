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
			hunk('f', 2, 'b\n', 'X\nY\n'),
			hunk('f', 5, 'd\n', 'D\n'),
		]);
	});

	it('gives nothing for an unchanged file', () => {
		expect(patches.diff('f', 'a\n', 'a\n')).toEqual([]);
		expect(patches.diff('f', noFile, undefined)).toEqual([]);
		expect(patches.diff('f', bytes, raw(Uint8Array.of(0, 1, 2)))).toEqual([]);
	});

	it('accepts a string wherever it accepts explicit text', () => {
		const edit = hunk('f', 1, 'one', 'two');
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
		expect(patches.diff('f', 'a\n', 'a')).toEqual([hunk('f', 1, 'a\n', 'a')]);
	});

	it('keeps a carriage return as part of its line', () => {
		expect(patches.diff('f', 'a\r\nb\r\n', 'a\r\nB\r\n')).toEqual([
			hunk('f', 2, 'b\r\n', 'B\r\n'),
		]);
	});

	it('inserts and removes a large contiguous hunk', () => {
		const block = 'x\n'.repeat(160_000);
		const tail = 'tail';
		for (const [before, after] of [
			[tail, block + tail],
			[block + tail, tail],
		] as const) {
			const [edit, ...rest] = patches.diff('f', before, after);
			expect(rest).toEqual([]);
			if (!edit || edit.kind !== 'hunk')
				throw new Error('Expected one text hunk');
			expect(patches.apply(before, edit)).toEqual({
				applies: true,
				content: text(after),
			});
			expect(patches.apply(after, patches.invert(edit))).toEqual({
				applies: true,
				content: text(before),
			});
		}
	});

	it('adds a new file empty, then its text as a hunk, as Darcs does', () => {
		expect(patches.diff('f', noFile, 'a\nb\n')).toEqual([
			addFile('f'),
			hunk('f', 1, '', 'a\nb\n'),
		]);
		expect(patches.diff('f', noFile, '')).toEqual([addFile('f')]);
	});

	it('takes a removed file’s text away as a hunk, then removes it', () => {
		expect(patches.diff('f', 'a\n', noFile)).toEqual([
			hunk('f', 1, 'a\n', ''),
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
	it('refuses a line deletion when its final newline is missing', () => {
		const deletion = patches.diff('f', 'a\nb', 'b');
		expect(applyPatches('a', deletion)).toEqual({ applies: false });
		expect(applyPatches('a\n', deletion)).toEqual({
			applies: true,
			content: text(''),
		});
	});

	it('matches complete lines on both sides of an edit before a suffix', () => {
		expect(patches.apply('apple\n', hunk('f', 1, 'app', 'x\n'))).toEqual({
			applies: false,
		});
		expect(patches.apply('a\nb', hunk('f', 1, 'a\n', 'x'))).toEqual({
			applies: false,
		});
		expect(patches.apply('a', hunk('f', 2, '', 'b'))).toEqual({
			applies: false,
		});
		expect(patches.apply('a\nb', hunk('f', 2, 'b', 'x\ny'))).toEqual({
			applies: true,
			content: text('a\nx\ny'),
		});
		const removeLast = hunk('f', 1, 'a', '');
		expect(patches.apply('a', removeLast)).toEqual({
			applies: true,
			content: text(''),
		});
		expect(patches.apply('', patches.invert(removeLast))).toEqual({
			applies: true,
			content: text('a'),
		});
	});

	it('applies a hunk only where its old lines are exactly there', () => {
		expect(patches.apply('a\nb\n', hunk('f', 2, 'b\n', 'B\n'))).toEqual({
			applies: true,
			content: text('a\nB\n'),
		});
		expect(patches.apply('a\nc\n', hunk('f', 2, 'b\n', 'B\n'))).toEqual({
			applies: false,
		});
		expect(patches.apply('a\n', hunk('f', 3, 'b\n', ''))).toEqual({
			applies: false,
		});
		expect(patches.apply(noFile, hunk('f', 1, '', 'a\n'))).toEqual({
			applies: false,
		});
		expect(patches.apply(bytes, hunk('f', 1, '', 'a\n'))).toEqual({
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

	it('preserves recorded bytes when callers reuse input or output buffers', () => {
		const before = Buffer.from([1]);
		const after = Buffer.from([2]);
		const [edit] = patches.diff('f', raw(before), raw(after));
		if (!edit || edit.kind !== 'binary')
			throw new Error('Expected a binary patch');
		before[0] = 3;
		after[0] = 4;
		const original = raw(Uint8Array.of(1));
		const replacement = raw(Uint8Array.of(2));
		const result = patches.apply(original, edit);
		expect(result).toEqual({ applies: true, content: replacement });
		if (!result.applies || result.content?.kind !== 'raw')
			throw new Error('Expected raw content');
		result.content.bytes[0] = 5;
		expect(patches.apply(original, edit)).toEqual({
			applies: true,
			content: replacement,
		});
		expect(patches.apply(replacement, patches.invert(edit))).toEqual({
			applies: true,
			content: original,
		});
	});

	it('preserves recorded text when callers reuse its wrapper', () => {
		const wrapper = { ...text('original') };
		const toRaw = patches.diff('f', wrapper, bytes);
		const toText = patches.diff('f', bytes, wrapper);
		wrapper.text = 'changed';

		expect(applyPatches('original', toRaw)).toEqual({
			applies: true,
			content: bytes,
		});
		const result = applyPatches(bytes, toText);
		expect(result).toEqual({ applies: true, content: text('original') });
		if (!result.applies || result.content?.kind !== 'text')
			throw new Error('Expected text content');
		Object.assign(result.content, { text: 'changed again' });
		expect(applyPatches(bytes, toText)).toEqual({
			applies: true,
			content: text('original'),
		});
	});
});

describe('invert', () => {
	it('swaps a hunk’s sides and keeps its line', () => {
		expect(patches.invert(hunk('f', 2, 'b\n', 'B\nC\n'))).toEqual(
			hunk('f', 2, 'B\nC\n', 'b\n'),
		);
	});

	it('turns adding a file into removing it, and back', () => {
		expect(patches.invert(addFile('f'))).toEqual(rmFile('f'));
		expect(patches.invert(rmFile('f'))).toEqual(addFile('f'));
	});
});

describe('commute', () => {
	it('preserves file and descendant ordering and swaps independent paths', () => {
		expect(patches.commute(rmFile('a'), addFile('a/b/c')).kind).toBe(
			'conflict',
		);
		expect(patches.commute(rmFile('a/b'), addFile('a')).kind).toBe('conflict');
		expect(patches.commute(rmFile('a/b'), addFile('a/c')).kind).toBe('swapped');
		expect(patches.commute(rmFile('a'), addFile('ab/b')).kind).toBe('swapped');
	});

	it('never swaps an added or removed file, or a binary change, with anything on its own file', () => {
		const add = addFile('f');
		const remove = rmFile('f');
		const change = binary('f', '', bytes);

		expect(patches.commute(add, change).kind).toBe('conflict');
		expect(patches.commute(hunk('f', 1, 'a\n', ''), remove).kind).toBe(
			'conflict',
		);
		expect(patches.commute(add, rmFile('g')).kind).toBe('swapped');
	});
});

describe('sameEffect', () => {
	it('is false when either list does not apply', () => {
		expect(patches.sameEffect('a\n', [hunk('f', 1, 'x\n', '')], [])).toBe(
			false,
		);
	});

	it('refuses patches of more than one path', () => {
		expect(() =>
			patches.sameEffect('a\n', [hunk('f', 1, 'a\n', '')], [rmFile('g')]),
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
