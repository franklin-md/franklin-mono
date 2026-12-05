import { existsSync } from 'node:fs';
import { dirname } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { checkRequirements } from '../../client/requirements.js';
import { ok } from '../../utils/result.js';
import { scratch } from '../create.js';

const requirements = await checkRequirements();

afterEach(() => {
	vi.unstubAllEnvs();
});

describe.skipIf(!requirements.ok)('scratch', () => {
	it('commits the files as the trunk, main', async () => {
		await using bot = await scratch({
			files: { 'f.txt': 'a\nb\n', 'src/g.ts': 'export {};\n' },
		});

		expect(await bot.jj(['file', 'show', '-r', 'main', 'f.txt'])).toEqual(
			ok('a\nb\n'),
		);
		expect(await bot.jj(['file', 'show', '-r', 'main', 'src/g.ts'])).toEqual(
			ok('export {};\n'),
		);
	});

	it('leaves the working copy empty, on main', async () => {
		await using bot = await scratch({ files: { 'f.txt': 'a\n' } });

		expect(
			await bot.jj(['log', '--no-graph', '-r', '@-', '-T', 'bookmarks']),
		).toEqual(ok('main'));
		expect(await bot.jj(['diff', '-r', '@', '--summary'])).toEqual(ok(''));
	});

	it('commits files over 1 MiB', async () => {
		await using bot = await scratch({
			files: { 'big.txt': 'a'.repeat(2 * 1024 * 1024) },
		});

		expect(await bot.jj(['file', 'list', '-r', 'main'])).toEqual(
			ok('big.txt\n'),
		);
	});

	it('works with no files', async () => {
		await using bot = await scratch();

		expect(
			await bot.jj(['log', '--no-graph', '-r', 'main', '-T', 'description']),
		).toEqual(ok('main\n'));
	});

	it("reads none of the caller's jj settings", async () => {
		vi.stubEnv('JJ_EMAIL', 'person@example.com');
		vi.stubEnv('JJ_USER', 'Person');
		await using bot = await scratch({ files: { 'f.txt': 'a\n' } });

		expect(
			await bot.jj(['log', '--no-graph', '-r', 'main', '-T', 'author.email()']),
		).toEqual(ok('scratch@bottega.invalid'));
	});

	it('removes its temp folder when disposed', async () => {
		const bot = await scratch();
		await bot[Symbol.asyncDispose]();

		// The temp folder holds the repository and its jj configuration.
		expect(existsSync(dirname(bot.folder))).toBe(false);
	});
});
