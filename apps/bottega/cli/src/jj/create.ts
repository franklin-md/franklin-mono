import { execFile } from 'node:child_process';
import type { ExecFileException } from 'node:child_process';
import { statSync } from 'node:fs';
import { resolve as resolvePath } from 'node:path';

import { err, ok } from '../utils/result.js';
import type { Jj, JjEnv, JjFailure } from './types.js';

// jj's line, with exit code 1, when the folder it was given holds no
// repository: `Error: There is no jj repo in "sub"` (checked 2026-12-04,
// jj 0.47.1). Exit code 1 is shared by every user error, so only this line
// tells the case apart. It must start the line: jj echoes paths and names into
// other errors, as in `Error: No such path: There is no jj repo in`.
const noRepository = /^Error: There is no jj repo in "(.*)"$/m;

// The one way to start jj (the person, 2026-12-05: "a very very simple public
// api for jj (1 entry point)"). The folder and environment are bound once, so
// no later call can forget the environment and run jj with the person's own
// configuration. The lane `bot-jj` is planned as "the only code that runs jj"
// and grows `src/jj/` from here (spec/cli.md, the lanes). A jj command takes
// 0.02 to 0.08 s (measured 2026-12-04, jj 0.47.1), so each call is its own
// process.
export function createJj(folder: string, env: JjEnv): Jj {
	return (args) => {
		// Checked before starting jj: Node reports a missing folder with the same
		// ENOENT as a missing jj, and throws at once (ENOTDIR) when it is a file.
		if (!isFolder(folder)) {
			return Promise.resolve(err({ kind: 'no-workspace', folder }));
		}
		return new Promise((resolve) => {
			execFile(
				'jj',
				args,
				{ cwd: folder, env, encoding: 'utf8' },
				(error, stdout, stderr) => {
					resolve(
						error === null
							? ok(stdout)
							: err(toFailure(error, stderr, args, folder)),
					);
				},
			);
		});
	};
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
	folder: string,
): JjFailure {
	if (error.code === 'ENOENT') {
		return { kind: 'no-jj' };
	}
	const path = error.code === 1 ? noRepository.exec(stderr)?.[1] : undefined;
	if (path !== undefined) {
		return { kind: 'no-workspace', folder: resolvePath(folder, path) };
	}
	const exitCode = typeof error.code === 'number' ? error.code : undefined;
	return {
		kind: 'failed',
		args,
		exitCode,
		reason: exitCode === undefined ? nodeReason(error) : undefined,
		stderr,
	};
}

// Why jj did not exit on its own, in Node's words (checked 2026-12-05,
// Node 22.19): `stdout maxBuffer length exceeded` past Node's 1 MiB default,
// `spawn jj EACCES` when it cannot start. After a kill Node's message is only
// `Command failed: jj …`, so the signal is named instead.
function nodeReason(error: ExecFileException): string {
	return typeof error.signal === 'string'
		? `killed by ${error.signal}`
		: error.message;
}
