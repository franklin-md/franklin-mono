import type { JjEnv } from '../jj/types.js';

/**
 * The bot client: a narrow version control system, the jj graph plus the
 * patch log, with manual attribution. The CLI's subsystems call it; tests call
 * it and check what it returns.
 *
 * It grows lane by lane, and what belongs in it is not settled (the person,
 * 2026-12-04: "We haven't quite figured out exactly everything that's part of
 * it"). Planned from spec/cli.md: the branch commands (`new`, `depend add` and
 * `depend remove`, with parents and children), recording patches for a branch
 * by hand, and a commit in several steps whose shape is still to be designed.
 * Not for now: sync, conflicts, files.
 */
export type BotClient = {
	/** The workspace's folder. */
	readonly folder: string;
	/** The environment jj runs with; a scratch client's points jj at its own configuration. */
	readonly env: JjEnv;
};

/** What the client needs on this machine. */
export type Requirements = {
	readonly jj: { readonly version: string };
};

export type MissingRequirement = {
	readonly name: 'jj';
	readonly reason: string;
};
