import { Command } from 'commander';
import { describe, expect, it } from 'vitest';

import manifest from '../../package.json' with { type: 'json' };
import { createMemoryContext } from '../context/memory.js';
import { BotError } from '../error.js';
import { run } from '../run.js';
import type { Subsystem } from '../subsystem/types.js';

type DependOptions = {
	readonly parents?: readonly string[];
	readonly children?: readonly string[];
};

// A made-up subsystem: one group three levels deep, one top-level command,
// one hidden command and one that fails.
const lanes: Subsystem = {
	name: 'lanes',
	register(root, context) {
		const depend = root
			.command('lane')
			.description('Work with lanes')
			.command('depend')
			.description('Change what a lane depends on');
		depend
			.command('add')
			.description('Add parents or children to a lane')
			.argument('<lane>')
			.option('--parents <lane...>')
			.option('--children <lane...>')
			.action((lane: string, options: DependOptions) => {
				context.output.write(
					`${JSON.stringify({ lane, parents: options.parents, children: options.children })}\n`,
				);
			});
		root
			.command('where')
			.description('Print the folder bot runs in')
			.requiredOption('--label <text>')
			.action((options: { readonly label: string }) => {
				context.output.write(`${options.label}: ${context.cwd}\n`);
			});
		root.command('hook', { hidden: true }).action(() => {
			context.output.write('hook ran\n');
		});
		root
			.command('fail')
			.description('Always fails')
			.action(() => {
				throw new BotError('the lane is closed', 3);
			});
	},
};

async function bot(words: string, subsystems: readonly Subsystem[] = [lanes]) {
	const context = createMemoryContext({ cwd: '/repo' });
	const exitCode = await run(
		words === '' ? [] : words.split(' '),
		context,
		subsystems,
	);
	return { exitCode, stdout: context.stdout(), stderr: context.stderr() };
}

describe('help', () => {
	it('lists the registered commands at the root', async () => {
		const result = await bot('--help');

		expect(result.exitCode).toBe(0);
		expect(result.stdout).toContain('Usage: bot');
		expect(result.stdout).toContain('Work with lanes');
		expect(result.stdout).toContain('Print the folder bot runs in');
	});

	it('lists a group’s commands', async () => {
		const result = await bot('lane depend --help');

		expect(result.exitCode).toBe(0);
		expect(result.stdout).toContain('Usage: bot lane depend');
		expect(result.stdout).toContain('Add parents or children to a lane');
	});

	it('leaves a hidden command out, and still runs it', async () => {
		expect((await bot('--help')).stdout).not.toContain('hook');
		expect(await bot('hook')).toMatchObject({
			exitCode: 0,
			stdout: 'hook ran\n',
		});
	});
});

describe('subsystems', () => {
	it('runs a registered command with its context', async () => {
		expect(await bot('where --label here')).toEqual({
			exitCode: 0,
			stdout: 'here: /repo\n',
			stderr: '',
		});
	});

	it('does not find the commands of a subsystem left out of the list', async () => {
		const result = await bot('where --label here', []);

		expect(result.exitCode).toBe(1);
		expect(result.stdout).toBe('');
		expect(result.stderr).toBe("error: unknown command 'where'\n");
		expect((await bot('--help', [])).stdout).not.toContain('where');
	});

	it('still finds the other subsystems when one is left out', async () => {
		const other: Subsystem = {
			name: 'other',
			register(root, context) {
				root.command('ping').action(() => {
					context.output.write('pong\n');
				});
			},
		};

		expect(await bot('ping', [other])).toMatchObject({
			exitCode: 0,
			stdout: 'pong\n',
		});
		expect(await bot('where --label here', [other])).toMatchObject({
			exitCode: 1,
			stderr: "error: unknown command 'where'\n",
		});
	});

	it('reaches commands attached with addCommand', async () => {
		const attached: Subsystem = {
			name: 'attached',
			register(root, context) {
				root.addCommand(
					new Command('stats')
						.description('Counts across the workspace')
						.action(() => {
							context.output.write('counted\n');
						}),
				);
			},
		};

		expect(await bot('stats', [attached])).toMatchObject({
			exitCode: 0,
			stdout: 'counted\n',
		});
		expect(await bot('stats --nope', [attached])).toMatchObject({
			exitCode: 1,
			stderr: "error: unknown option '--nope'\n",
		});
	});
});

describe('list options', () => {
	it('reads lists written at the end, each starting at its own option', async () => {
		const result = await bot(
			'lane depend add feat --parents main api --children ui',
		);

		expect(result.exitCode).toBe(0);
		expect(JSON.parse(result.stdout)).toEqual({
			lane: 'feat',
			parents: ['main', 'api'],
			children: ['ui'],
		});
	});

	it('reads an argument written after a list as part of the list', async () => {
		const result = await bot('lane depend add --parents main feat');

		expect(result.exitCode).toBe(1);
		expect(result.stderr).toBe("error: missing required argument 'lane'\n");
	});
});

describe('errors', () => {
	it('reports an unknown command on one line', async () => {
		const result = await bot('lane depend ad feat');

		expect(result.exitCode).toBe(1);
		expect(result.stdout).toBe('');
		expect(result.stderr.split('\n')[0]).toBe("error: unknown command 'ad'");
	});

	it('reports a missing option on one line', async () => {
		expect(await bot('where')).toEqual({
			exitCode: 1,
			stdout: '',
			stderr: "error: required option '--label <text>' not specified\n",
		});
	});

	it('reports a thrown BotError on one line, with its exit code', async () => {
		expect(await bot('fail')).toEqual({
			exitCode: 3,
			stdout: '',
			stderr: 'error: the lane is closed\n',
		});
	});

	it('reports any other thrown error on one line', async () => {
		const broken: Subsystem = {
			name: 'broken',
			register(root) {
				root.command('boom').action(() => {
					throw new TypeError('not a lane');
				});
			},
		};

		expect(await bot('boom', [broken])).toEqual({
			exitCode: 1,
			stdout: '',
			stderr: 'error: not a lane\n',
		});
	});
});

describe('an empty registry', () => {
	it('prints help for a bare bot', async () => {
		const result = await bot('', []);

		expect(result.exitCode).toBe(0);
		expect(result.stdout).toContain('Usage: bot');
	});

	it('prints the version', async () => {
		expect(await bot('--version', [])).toMatchObject({
			exitCode: 0,
			stdout: `${manifest.version}\n`,
		});
	});
});
