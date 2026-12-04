import type { AbsolutePath } from '@franklin/lib';
import type {
	DiscoveryLocation,
	DiscoveryLocationKind,
} from '../../utils/discovery/types.js';

/**
 * A declarative place to find skills: each location is a directory whose
 * subdirectories hold a `SKILL.md`. Sources do no I/O; discovery resolves them.
 */
export type SkillSource = {
	readonly name: string;
	readonly locations: readonly DiscoveryLocation[];
};

export type SkillSourceOptions = {
	/**
	 * Location kinds to search: `project`, `home` or `absolute` (system-wide).
	 * Defaults to every location the source declares.
	 */
	readonly kinds?: readonly DiscoveryLocationKind[];
};

/** A `SKILL.md` file found by discovery, before parsing. */
export type SkillFile = {
	readonly source: string;
	readonly path: AbsolutePath;
	readonly dirName: string;
	readonly text: string;
};

export type Skill = {
	readonly name: string;
	readonly description: string;
	readonly disableModelInvocation: boolean;
	/** The instructions: `SKILL.md` without its frontmatter. */
	readonly body: string;
	readonly source: string;
	readonly path: AbsolutePath;
};
