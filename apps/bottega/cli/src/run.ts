import { Command, CommanderError } from 'commander';

import type { Context } from './context/types.js';
import { BotError } from './error.js';
import type { Subsystem } from './subsystem/types.js';
import { readVersion } from './version.js';

/**
 * Runs one `bot` command line and returns its exit code. `argv` holds the
 * words after `bot`. Nothing here reads the process or ends it: `main.ts` does.
 */
export async function run(
	argv: readonly string[],
	context: Context,
	subsystems: readonly Subsystem[],
): Promise<number> {
	const root = new Command('bot')
		.description('Several agents, one jj working copy')
		.version(readVersion());

	for (const subsystem of subsystems) {
		subsystem.register(root, context);
	}
	if (root.commands.length === 0) {
		// With no commands registered commander would report a stray word as
		// "too many arguments" or an unknown option, and print nothing for a
		// bare `bot`.
		root
			.argument('[command]')
			.allowUnknownOption()
			.allowExcessArguments()
			.action((name?: string) => {
				if (name !== undefined) {
					root.error(`error: unknown command '${name}'`);
				}
				root.outputHelp();
			});
	}
	configure(root, context);

	try {
		await root.parseAsync([...argv], { from: 'user' });
		return 0;
	} catch (error) {
		if (error instanceof CommanderError) {
			// Commander has already printed its help or its one-line error.
			return error.exitCode;
		}
		if (error instanceof BotError) {
			context.output.writeError(`error: ${error.message}\n`);
			return error.exitCode;
		}
		const message = error instanceof Error ? error.message : String(error);
		context.output.writeError(`error: ${message}\n`);
		return 1;
	}
}

// Applied to every command after registration, so it also reaches commands a
// subsystem attached with `addCommand`, which inherit nothing from the root.
function configure(command: Command, context: Context): void {
	command.exitOverride().configureOutput({
		writeOut: context.output.write,
		writeErr: context.output.writeError,
	});
	for (const child of command.commands) {
		configure(child, context);
	}
}
