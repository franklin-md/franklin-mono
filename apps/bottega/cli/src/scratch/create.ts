import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { createClient } from '../client/create.js';
import { createJj } from '../jj/create.js';
import { describeJjFailure } from '../jj/describe.js';
import type { JjEnv } from '../jj/types.js';
import type { Scratch, ScratchOptions } from './types.js';

// jj reads no configuration but this file: no user name, signing, aliases or
// UI settings of the person's leak into a test. git's global ignore list still
// applies, which the person chose to keep simple (spec/cli/harness.md). The
// file lives beside the repository, not in it, so it is never snapshotted.
//
// jj leaves out new files over 1 MiB by default and only warns, so a test's
// large file would be missing from `main` without an error.
const config = `[user]
name = "bot scratch"
email = "scratch@bottega.invalid"

[ui]
color = "never"
paginate = "never"

[snapshot]
max-new-file-size = "1GiB"
`;

/**
 * A jj repository in a new temp folder, with `files` committed as the trunk,
 * `main`, and a client centred there. Later this does what `bot init` does
 * (the person, 2026-12-04). Throws if jj fails: it is for tests.
 */
export async function scratch(options: ScratchOptions = {}): Promise<Scratch> {
	const root = await mkdtemp(join(tmpdir(), 'bot-scratch-'));
	const folder = join(root, 'repo');
	const configPath = join(root, 'jj-config.toml');
	const remove = () => rm(root, { recursive: true, force: true });
	await writeFile(configPath, config);
	await mkdir(folder);
	const jj = createJj(folder, isolatedEnv(configPath));

	const run = async (args: readonly string[]): Promise<void> => {
		const result = await jj(args);
		if (!result.ok) {
			await remove();
			throw new Error(`scratch: ${describeJjFailure(result.error)}`);
		}
	};

	await run(['git', 'init']);
	for (const [path, text] of Object.entries(options.files ?? {})) {
		const target = join(folder, path);
		await mkdir(dirname(target), { recursive: true });
		await writeFile(target, text);
	}
	await run(['commit', '--message', 'main']);
	await run(['bookmark', 'create', 'main', '--revision', '@-']);

	return { ...createClient(folder), jj, [Symbol.asyncDispose]: remove };
}

// Every JJ_ variable of the caller is dropped (JJ_USER, JJ_EMAIL, JJ_CONFIG
// and the like would override the scratch configuration); PATH and the rest
// are kept so jj can be found.
function isolatedEnv(configPath: string): JjEnv {
	const env: Record<string, string | undefined> = {};
	for (const [key, value] of Object.entries(process.env)) {
		if (!key.startsWith('JJ_')) {
			env[key] = value;
		}
	}
	env.JJ_CONFIG = configPath;
	return env;
}
