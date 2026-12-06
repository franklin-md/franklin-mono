import type { Result } from '../utils/result.js';

/** The environment jj runs with: it decides which configuration jj reads. */
export type JjEnv = Readonly<Record<string, string | undefined>>;

/** No `jj` on the PATH. */
export type NoJj = {
	readonly kind: 'no-jj';
};

/**
 * jj is not set up in `folder`: it is missing, is not a folder, or holds no
 * jj repository. `folder` is where jj looked, which `-R` can change.
 */
export type NoJjWorkspace = {
	readonly kind: 'no-workspace';
	readonly folder: string;
};

/**
 * jj did not finish cleanly. Either it exited with an error (`exitCode`), or
 * it did not exit on its own: it was killed, could not start, or printed more
 * than Node's buffer holds. Then there is no `exitCode`, `reason` says which,
 * and `stderr` may be empty.
 */
export type JjFailed = {
	readonly kind: 'failed';
	readonly args: readonly string[];
	readonly exitCode: number | undefined;
	readonly reason: string | undefined;
	readonly stderr: string;
};

export type JjFailure = NoJj | NoJjWorkspace | JjFailed;

/** Runs jj in one folder with one environment; see `createJj`. */
export type Jj = (
	args: readonly string[],
) => Promise<Result<string, JjFailure>>;
