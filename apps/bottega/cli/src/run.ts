import { Command, CommanderError } from 'commander';

import manifest from '../package.json' with { type: 'json' };
import type { Context } from './context/types.js';
import { BotError } from './error.js';
import type { Subsystem } from './subsystem/types.js';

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
		.version(manifest.version);

	for (const subsystem of subsystems) {
		subsystem.register(root, context);
	}
	if (root.commands.length === 0) {
		// Commander treats a root without subcommands as a leaf. Bare `bot`
		// should show help, and `bot where --label here` should report the
		// missing command before considering its options.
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
		await root.parseAsync(argv, { from: 'user' });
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
