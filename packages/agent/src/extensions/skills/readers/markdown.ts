import { getFilename, joinAbsolute } from '@franklin/lib';
import { parseSkill } from '../parse.js';
import type { Skill, SkillFile } from '../types.js';

export function readMarkdownSkill(file: SkillFile): Skill | undefined {
	const parsed = parseSkill(file.text, getFilename(file.directory));
	if (parsed === undefined) return undefined;
	return {
		...parsed,
		source: file.source,
		path: joinAbsolute(file.directory, 'SKILL.md'),
	};
}
