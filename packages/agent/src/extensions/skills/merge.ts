import type { Skill } from './types.js';

/** The by-name tool addresses the first valid definition in discovery order. */
export function mergeSkills(skills: readonly Skill[]): Skill[] {
	const names = new Set<string>();
	return skills.filter((skill) => {
		if (names.has(skill.name)) return false;
		names.add(skill.name);
		return true;
	});
}
