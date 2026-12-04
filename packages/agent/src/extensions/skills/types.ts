import type { AbsolutePath, Filesystem } from '@franklin/lib';
import type {
	DiscoveryLocation,
	DiscoveryLocationKind,
} from '../../utils/discovery/types.js';

/**
 * A declarative place to find skills: each location is a directory whose
 * subdirectories hold a `SKILL.md`.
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
	readonly directory: AbsolutePath;
	readonly text: string;
};

export type SkillLoaderConfiguration = {
	readonly source: SkillSource;
	/** Return undefined to skip a file. A rejected read fails discovery. */
	readonly read: (
		fs: Filesystem,
		file: SkillFile,
	) => Promise<Skill | undefined>;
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
