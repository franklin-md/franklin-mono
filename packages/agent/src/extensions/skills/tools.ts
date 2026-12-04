import { z } from 'zod';
import { toolSpec, type ToolSpec } from '../../modules/core/api/tool-spec.js';
import { skillDescription } from '../system_prompts.js';
import type { SkillToolOutput } from './result.js';

type SkillArgs = {
	name: string;
};

export const skillSpec: ToolSpec<'skill', SkillArgs, SkillToolOutput> =
	toolSpec(
		'skill',
		skillDescription,
		z.object({
			name: z
				.string()
				.describe('The skill name, exactly as listed in available skills'),
		}),
	);
