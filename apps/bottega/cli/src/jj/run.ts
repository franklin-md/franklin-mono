import { execFile } from 'node:child_process';

import { err, ok } from '../result/factory.js';
import type { Result } from '../result/types.js';
import type { JjEnv, JjFailure } from './types.js';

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
					resolve(err({ kind: 'not-found' }));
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
