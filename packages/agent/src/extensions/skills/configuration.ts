import { createConfiguration } from '@franklin/extensibility/module';
import type { SkillSource } from './types.js';

export const skillSources = createConfiguration<
	SkillSource,
	readonly SkillSource[]
>({
	name: 'skillSources',
	combine: (sources) => sources,
});
