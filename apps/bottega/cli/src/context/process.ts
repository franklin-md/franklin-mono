import type { Context } from './types.js';

export function createProcessContext(): Context {
	return {
		cwd: process.cwd(),
		env: process.env,
		output: {
			write: (text) => process.stdout.write(text),
			writeError: (text) => process.stderr.write(text),
		},
	};
}
