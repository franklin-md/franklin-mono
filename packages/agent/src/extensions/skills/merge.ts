import { parseSkill } from './parse.js';
import type { Skill, SkillFile } from './types.js';

/**
 * The skills merge policy, applied to files in discovery order (sources in
 * registration order, then each source's locations in declared order —
 * project → home → absolute for the built-in sources):
 *
 * 1. Every skill is shown. Unlike instruction files, no location shadows another
 *    (Claude Code's "personal over project" rule does not apply).
 * 2. Byte-identical `SKILL.md` files appear once, so symlinked or copied
 *    skill folders do not duplicate.
 * 3. Files without valid frontmatter are dropped.
 * 4. Different skills with the same name: the first wins, because the
 *    `skill` tool addresses skills by name.
 */
export function mergeSkills(files: readonly SkillFile[]): Skill[] {
	const uniqueFiles = uniqueBy(files, (file) => file.text);
	const skills = uniqueFiles.flatMap((file) => toSkill(file) ?? []);
	return uniqueBy(skills, (skill) => skill.name);
}

function toSkill(file: SkillFile): Skill | undefined {
	const parsed = parseSkill(file.text, file.dirName);
	if (parsed === undefined) return undefined;
	return { ...parsed, source: file.source, path: file.path };
}

function uniqueBy<T>(items: readonly T[], key: (item: T) => string): T[] {
	const seen = new Set<string>();
	return items.filter((item) => {
		const value = key(item);
		if (seen.has(value)) return false;
		seen.add(value);
		return true;
	});
}
