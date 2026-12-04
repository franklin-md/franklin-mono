import type { AbsolutePath, Filesystem } from '@franklin/lib';
import { decode, joinAbsolute } from '@franklin/lib';
import { readOr } from '../../utils/discovery/read-or.js';
import { resolveLocations } from '../../utils/discovery/resolve.js';
import type { DiscoveryContext } from '../../utils/discovery/types.js';
import { mergeSkills } from './merge.js';
import type { Skill, SkillFile, SkillLoaderConfiguration } from './types.js';

type SkillCandidate = {
	readonly file: SkillFile;
	readonly read: SkillLoaderConfiguration['read'];
};

/**
 * Finds every `<location>/<skill>/SKILL.md` for the given sources and merges
 * them with the skills policy (see `mergeSkills`). Unreadable or missing
 * locations are skipped.
 */
export async function discoverSkills(
	context: DiscoveryContext,
	loaders: readonly SkillLoaderConfiguration[],
): Promise<Skill[]> {
	const candidates = new Map<string, SkillCandidate>();
	for (const { source, read } of loaders) {
		const roots = await resolveLocations(context, source.locations);
		for (const root of roots) {
			const files = await readSkillFiles(context.filesystem, source.name, root);
			for (const file of files) {
				// Identical Markdown uses only the first installation's reader and metadata.
				if (!candidates.has(file.text))
					candidates.set(file.text, { file, read });
			}
		}
	}
	const skills = await Promise.all(
		Array.from(candidates.values(), ({ file, read }) =>
			read(context.filesystem, file),
		),
	);
	return mergeSkills(skills.filter((skill) => skill !== undefined));
}

async function readSkillFiles(
	fs: Filesystem,
	source: string,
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
			const directory = joinAbsolute(root, dirName);
			// Undefined when missing, unreadable, or `dirName` is a stray file.
			const text = await readOr(
				async () =>
					decode(await fs.readFile(joinAbsolute(directory, 'SKILL.md'))),
				undefined,
			);
			if (text === undefined) return undefined;
			return { source, directory, text };
		}),
	);
	return files.filter((file) => file !== undefined);
}
