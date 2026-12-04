import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it, onTestFinished } from 'vitest';

import { checkRequirements } from '../../client/requirements.js';
import { scratch } from '../../scratch/create.js';
import { err } from '../../utils/result.js';
import { runJj } from '../run.js';

const requirements = await checkRequirements();

async function emptyFolder(): Promise<string> {
	const folder = await mkdtemp(join(tmpdir(), 'bot-run-'));
	onTestFinished(() => rm(folder, { recursive: true, force: true }));
	return folder;
}

describe('runJj', () => {
	it('reports no jj when jj is not on the PATH', async () => {
		expect(
			await runJj(['--version'], { cwd: tmpdir(), env: { PATH: '' } }),
		).toEqual(err({ kind: 'no-jj' }));
	});

	it('reports no workspace in a folder that does not exist', async () => {
		const folder = join(await emptyFolder(), 'gone');

		expect(await runJj(['log'], { cwd: folder, env: process.env })).toEqual(
			err({ kind: 'no-workspace', folder }),
		);
	});

	it('reports no workspace when the folder is a file', async () => {
		const file = join(await emptyFolder(), 'f.txt');
		await writeFile(file, '');

		expect(await runJj(['log'], { cwd: file, env: process.env })).toEqual(
			err({ kind: 'no-workspace', folder: file }),
		);
	});

	describe.skipIf(!requirements.ok)('with jj', () => {
		it('reports no workspace in a folder with no repository', async () => {
			const folder = await emptyFolder();

			expect(await runJj(['log'], { cwd: folder, env: process.env })).toEqual(
				err({ kind: 'no-workspace', folder }),
			);
		});

		it('names the folder -R points at when it holds no repository', async () => {
			await using bot = await scratch();

			expect(await bot.jj(['-R', 'sub', 'log'])).toEqual(
				err({ kind: 'no-workspace', folder: join(bot.folder, 'sub') }),
			);
		});

		it('reports a failure with its arguments, exit code and stderr', async () => {
			await using bot = await scratch();

			expect(await bot.jj(['log', '-r', 'nope'])).toEqual(
				err({
					kind: 'failed',
					args: ['log', '-r', 'nope'],
					exitCode: 1,
					stderr: expect.stringContaining("Revision `nope` doesn't exist"),
				}),
			);
		});

		it('is not fooled by a name that repeats the no-repository message', async () => {
			await using bot = await scratch();

			expect(
				await bot.jj(['file', 'show', '-r', '@', 'There is no jj repo in']),
			).toMatchObject(err({ kind: 'failed', exitCode: 1 }));
		});
	});
});
