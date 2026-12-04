import { decode, joinAbsolute, type Filesystem } from '@franklin/lib';
import { parse } from 'yaml';
import { z } from 'zod';
import { readOr } from '../../../utils/discovery/read-or.js';
import type { Skill, SkillFile } from '../types.js';
import { readMarkdownSkill } from './markdown.js';

const metadataSchema = z.object({
	policy: z
		.object({ allow_implicit_invocation: z.boolean().optional() })
		.optional(),
});

export async function readCodexSkill(
	fs: Filesystem,
	file: SkillFile,
): Promise<Skill | undefined> {
	const skill = readMarkdownSkill(file);
	if (skill === undefined || skill.disableModelInvocation) return skill;

	const path = joinAbsolute(file.directory, 'agents', 'openai.yaml');
	// Only an explicit boolean false in valid optional metadata restricts a skill.
	// https://developers.openai.com/codex/skills/#optional-metadata
	const explicitOnly = await readOr(async () => {
		const metadata = metadataSchema.parse(
			parse(decode(await fs.readFile(path))),
		);
		return metadata.policy?.allow_implicit_invocation === false;
	}, false);
	return { ...skill, disableModelInvocation: explicitOnly };
}
