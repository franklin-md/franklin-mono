import { runJj } from './run.js';
import type { Jj, JjEnv } from './types.js';

// The folder and environment are bound once, so no later call can forget the
// environment and run jj with the person's own configuration.
export function createJj(cwd: string, env: JjEnv): Jj {
	return (args) => runJj(args, { cwd, env });
}
