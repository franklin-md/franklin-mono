/**
 * The error a command throws to stop with a message for the person or agent
 * who ran it. `run` prints the message on one line and returns the exit code.
 */
export class BotError extends Error {
	readonly exitCode: number;

	constructor(message: string, exitCode = 1) {
		super(message);
		this.name = 'BotError';
		this.exitCode = exitCode;
	}
}
