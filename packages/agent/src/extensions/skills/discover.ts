import type { AbsolutePath, Filesystem } from '@franklin/lib';
import { decode, joinAbsolute } from '@franklin/lib';
import { readOr } from '../../utils/discovery/read-or.js';
import { resolveLocations } from '../../utils/discovery/resolve.js';
import type { DiscoveryContext } from '../../utils/discovery/types.js';
import { mergeSkills } from './merge.js';
import type { Skill, SkillFile, SkillSource } from './types.js';

const SKILL_FILE = 'SKILL.md';

/**
 * Finds every `<location>/<skill>/SKILL.md` for the given sources and merges
 * them with the skills policy (see `mergeSkills`). Unreadable or missing
 * locations are skipped.
 */
export async function discoverSkills(
	context: DiscoveryContext,
	sources: readonly SkillSource[],
): Promise<Skill[]> {
	const files: SkillFile[] = [];
	for (const source of sources) {
		const roots = await resolveLocations(context, source.locations);
		for (const root of roots) {
			files.push(...(await readSkillFiles(context.filesystem, source, root)));
		}
	}
	return Promise.all(
		mergeSkills(files).map(async (skill) => ({
			...skill,
			source: skill.source.name,
			disableModelInvocation:
				skill.disableModelInvocation ||
				(await skill.source.isExplicitOnly?.(
					context.filesystem,
					joinAbsolute(skill.path, '..'),
				)) === true,
		})),
	);
}

async function readSkillFiles(
	fs: Filesystem,
	source: SkillSource,
	root: AbsolutePath,
): Promise<SkillFile[]> {
	// Skills resolve only as `<root>/<skill>/SKILL.md`: one folder per skill,
	// direct children of the root. Entries are not stat-ed; a stray file fails
	// the SKILL.md read below and is skipped.
	// TODO: Support nested folders such as `<root>/<group>/<skill>/SKILL.md`.
	// Codex scans skill roots up to six levels deep (codex-rs
	// `ext/skills/src/loader/mod.rs` `MAX_SCAN_DEPTH`, read 2026-11-24).
	const dirNames = await readOr(() => fs.readdir(root), []);
	const files = await Promise.all(
		dirNames.sort().map(async (dirName) => {
			const path = joinAbsolute(root, dirName, SKILL_FILE);
			// Undefined when missing, unreadable, or `dirName` is a stray file.
			const text = await readOr(
				async () => decode(await fs.readFile(path)),
				undefined,
			);
			if (text === undefined) return undefined;
			return { source, path, dirName, text };
		}),
	);
	return files.filter((file) => file !== undefined);
}
