import { existsSync } from 'node:fs';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { checkRequirements } from '../../client/requirements.js';
import type { BotClient } from '../../client/types.js';
import { runJj } from '../../jj/run.js';
import { scratch } from '../create.js';
import type { Scratch } from '../types.js';

const requirements = await checkRequirements();
const made: Scratch[] = [];

async function make(files?: Record<string, string>): Promise<Scratch> {
	const bot = await scratch({ files });
	made.push(bot);
	return bot;
}

async function jj(bot: BotClient, ...args: string[]): Promise<string> {
	const result = await runJj(args, { cwd: bot.folder, env: bot.env });
	if (!result.ok) {
		throw new Error(JSON.stringify(result.error));
	}
	return result.value;
}

afterEach(async () => {
	vi.unstubAllEnvs();
	await Promise.all(made.splice(0).map((bot) => bot.remove()));
});

describe.skipIf(!requirements.ok)('scratch', () => {
	it('commits the files as the trunk, main', async () => {
		const bot = await make({ 'f.txt': 'a\nb\n', 'src/g.ts': 'export {};\n' });

		expect(await jj(bot, 'file', 'show', '-r', 'main', 'f.txt')).toBe('a\nb\n');
		expect(await jj(bot, 'file', 'show', '-r', 'main', 'src/g.ts')).toBe(
			'export {};\n',
		);
	});

	it('leaves the working copy empty, on main', async () => {
		const bot = await make({ 'f.txt': 'a\n' });

		expect(
			await jj(bot, 'log', '--no-graph', '-r', '@-', '-T', 'bookmarks'),
		).toBe('main');
		expect(await jj(bot, 'diff', '-r', '@', '--summary')).toBe('');
	});

	it('works with no files', async () => {
		const bot = await make();

		expect(
			await jj(bot, 'log', '--no-graph', '-r', 'main', '-T', 'description'),
		).toBe('main\n');
	});

	it("reads none of the caller's jj settings", async () => {
		vi.stubEnv('JJ_EMAIL', 'person@example.com');
		vi.stubEnv('JJ_USER', 'Person');
		const bot = await make({ 'f.txt': 'a\n' });

		expect(
			await jj(bot, 'log', '--no-graph', '-r', 'main', '-T', 'author.email()'),
		).toBe('scratch@bottega.invalid');
	});

	it('removes its folder', async () => {
		const bot = await scratch();
		await bot.remove();

		expect(existsSync(bot.folder)).toBe(false);
	});
});
