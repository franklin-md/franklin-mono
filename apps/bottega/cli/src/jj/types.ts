/** The environment jj runs with: it decides which configuration jj reads. */
export type JjEnv = Readonly<Record<string, string | undefined>>;

/** No `jj` on the PATH. */
export type JjNotFound = {
	readonly kind: 'not-found';
};

/** jj ran and exited with an error. */
export type JjFailed = {
	readonly kind: 'failed';
	readonly args: readonly string[];
	readonly exitCode: number | undefined;
	readonly stderr: string;
};

export type JjFailure = JjNotFound | JjFailed;
