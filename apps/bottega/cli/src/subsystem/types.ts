import type { Command } from 'commander';

import type { Context } from '../context/types.js';

/**
 * A set of commands that belong together, such as review or agents.
 * `register` attaches them to the root command; `registry.ts` lists every subsystem.
 */
export type Subsystem = {
	readonly name: string;
	readonly register: (root: Command, context: Context) => void;
};
