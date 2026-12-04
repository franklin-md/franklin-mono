import type { BotClient } from '../client/types.js';

export type ScratchOptions = {
	/** Files on the trunk, `main`, by path relative to the repository. */
	readonly files?: Readonly<Record<string, string>>;
};

/** A client on a repository in a temp folder. `remove` deletes the folder. */
export type Scratch = BotClient & {
	readonly remove: () => Promise<void>;
};
