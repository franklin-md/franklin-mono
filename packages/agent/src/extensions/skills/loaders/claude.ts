import type {
	ConfigurationModule,
	InferExtension,
} from '@franklin/extensibility/module';
import { skillLoader } from '../configuration.js';
import { readMarkdownSkill } from '../readers/markdown.js';
import { claudeCodeSkillSource } from '../sources/claude-code.js';
import type { SkillSourceOptions } from '../types.js';

export function claudeSkillLoader(
	options: SkillSourceOptions = {},
): InferExtension<ConfigurationModule> {
	return skillLoader.of({
		source: claudeCodeSkillSource(options),
		read: async (_fs, file) => readMarkdownSkill(file),
	});
}
