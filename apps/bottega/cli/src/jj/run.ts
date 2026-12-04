import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';

import { err, ok } from '../utils/result.js';
import type { Result } from '../utils/result.js';
import type { JjEnv, JjFailure } from './types.js';

// What jj prints, with exit code 1, when the folder holds no repository
// (checked 2026-12-04, jj 0.47.1). Exit code 1 is shared by every user error,
// so only the message tells this case apart.
const noRepository = 'There is no jj repo in';

// The one place that starts jj, for now. The lane `bot-jj` is planned as "the
// only code that runs jj" and decides whether this moves or grows there
// (spec/cli/harness.md). A jj command takes 0.02 to 0.08 s (measured
// 2026-12-04, jj 0.47.1), so each call is its own process.
export function runJj(
	args: readonly string[],
	options: { readonly cwd: string; readonly env: JjEnv },
): Promise<Result<string, JjFailure>> {
	return new Promise((resolve) => {
		execFile(
			'jj',
			[...args],
			{ cwd: options.cwd, env: options.env, encoding: 'utf8' },
			(error, stdout, stderr) => {
				if (error === null) {
					resolve(ok(stdout));
				} else if (error.code === 'ENOENT') {
					// Node reports a missing folder with the same ENOENT as a missing jj.
					resolve(
						err(
							existsSync(options.cwd)
								? { kind: 'no-jj' }
								: { kind: 'no-workspace', cwd: options.cwd },
						),
					);
				} else if (stderr.includes(noRepository)) {
					resolve(err({ kind: 'no-workspace', cwd: options.cwd }));
				} else {
					resolve(
						err({
							kind: 'failed',
							args,
							exitCode: typeof error.code === 'number' ? error.code : undefined,
							stderr,
						}),
					);
				}
			},
		);
	});
}
