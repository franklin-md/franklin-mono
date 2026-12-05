import type { BotClient } from '../client/types.js';
import type { Jj } from '../jj/types.js';

export type ScratchOptions = {
	/** Files on the trunk, `main`, by path relative to the repository. */
	readonly files?: Readonly<Record<string, string>>;
};

/**
 * A client on a repository in a temp folder. `jj` runs jj there with the
 * scratch configuration; `await using` deletes the folder.
 */
export type Scratch = BotClient &
	AsyncDisposable & {
		readonly jj: Jj;
	};
