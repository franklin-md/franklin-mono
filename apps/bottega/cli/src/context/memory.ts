import type { MemoryContext, MemoryContextOptions } from './types.js';

/** A context that keeps what was printed, so a test can run `bot` in its own process. */
export function createMemoryContext(
	options: MemoryContextOptions = {},
): MemoryContext {
	let stdout = '';
	let stderr = '';
	return {
		cwd: options.cwd ?? '/',
		env: options.env ?? {},
		output: {
			write: (text) => {
				stdout += text;
			},
			writeError: (text) => {
				stderr += text;
			},
		},
		stdout: () => stdout,
		stderr: () => stderr,
	};
}
