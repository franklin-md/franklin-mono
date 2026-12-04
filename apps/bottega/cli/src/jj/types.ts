import type { Result } from '../utils/result.js';

/** The environment jj runs with: it decides which configuration jj reads. */
export type JjEnv = Readonly<Record<string, string | undefined>>;

/** No `jj` on the PATH. */
export type NoJj = {
	readonly kind: 'no-jj';
};

/** jj is not set up where it ran: the folder is missing or holds no jj repository. */
export type NoJjWorkspace = {
	readonly kind: 'no-workspace';
	readonly cwd: string;
};

/** jj ran and exited with an error. */
export type JjFailed = {
	readonly kind: 'failed';
	readonly args: readonly string[];
	readonly exitCode: number | undefined;
	readonly stderr: string;
};

export type JjFailure = NoJj | NoJjWorkspace | JjFailed;

/** Runs jj in one folder with one environment; see `createJj`. */
export type Jj = (
	args: readonly string[],
) => Promise<Result<string, JjFailure>>;
