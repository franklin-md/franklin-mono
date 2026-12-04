export type Output = {
	readonly write: (text: string) => void;
	readonly writeError: (text: string) => void;
};

/**
 * What a command is given in place of reading the process itself: the folder
 * it runs in, the environment and where its output goes.
 */
export type Context = {
	readonly cwd: string;
	readonly env: Readonly<Record<string, string | undefined>>;
	readonly output: Output;
};

export type MemoryContextOptions = {
	readonly cwd?: string;
	readonly env?: Readonly<Record<string, string | undefined>>;
};

export type MemoryContext = Context & {
	readonly stdout: () => string;
	readonly stderr: () => string;
};
