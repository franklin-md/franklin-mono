import type {
	ConfigurationModule,
	InferExtension,
} from '@franklin/extensibility/module';
import { skillLoader } from '../configuration.js';
import { readCodexSkill } from '../readers/codex.js';
import { codexSkillSource } from '../sources/codex.js';
import type { SkillSourceOptions } from '../types.js';

export function codexSkillLoader(
	options: SkillSourceOptions = {},
): InferExtension<ConfigurationModule> {
	return skillLoader.of({
		source: codexSkillSource(options),
		read: readCodexSkill,
	});
}
