import { execFile } from 'node:child_process';
import type { ExecFileException } from 'node:child_process';
import { statSync } from 'node:fs';
import { resolve as resolvePath } from 'node:path';

import { err, ok } from '../utils/result.js';
import type { Result } from '../utils/result.js';
import type { JjEnv, JjFailure } from './types.js';

// jj's line, with exit code 1, when the folder it was given holds no
// repository: `Error: There is no jj repo in "sub"` (checked 2026-12-04,
// jj 0.47.1). Exit code 1 is shared by every user error, so only this line
// tells the case apart. It must start the line: jj echoes paths and names into
// other errors, as in `Error: No such path: There is no jj repo in`.
const noRepository = /^Error: There is no jj repo in "(.*)"$/m;

// The one place that starts jj, for now. The lane `bot-jj` is planned as "the
// only code that runs jj" and decides whether this moves or grows there
// (spec/cli.md, the lanes). A jj command takes 0.02 to 0.08 s (measured
// 2026-12-04, jj 0.47.1), so each call is its own process.
export function runJj(
	args: readonly string[],
	options: { readonly cwd: string; readonly env: JjEnv },
): Promise<Result<string, JjFailure>> {
	// Checked before starting jj: Node reports a missing folder with the same
	// ENOENT as a missing jj, and throws at once (ENOTDIR) when it is a file.
	if (!isFolder(options.cwd)) {
		return Promise.resolve(err({ kind: 'no-workspace', folder: options.cwd }));
	}
	return new Promise((resolve) => {
		execFile(
			'jj',
			[...args],
			{ cwd: options.cwd, env: options.env, encoding: 'utf8' },
			(error, stdout, stderr) => {
				resolve(
					error === null
						? ok(stdout)
						: err(toFailure(error, stderr, args, options.cwd)),
				);
			},
		);
	});
}

function isFolder(path: string): boolean {
	try {
		return statSync(path).isDirectory();
	} catch {
		return false;
	}
}

function toFailure(
	error: ExecFileException,
	stderr: string,
	args: readonly string[],
	cwd: string,
): JjFailure {
	if (error.code === 'ENOENT') {
		return { kind: 'no-jj' };
	}
	const path = error.code === 1 ? noRepository.exec(stderr)?.[1] : undefined;
	if (path !== undefined) {
		return { kind: 'no-workspace', folder: resolvePath(cwd, path) };
	}
	return {
		kind: 'failed',
		args,
		exitCode: typeof error.code === 'number' ? error.code : undefined,
		stderr,
	};
}
