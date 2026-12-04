import { createConfiguration } from '@franklin/extensibility/module';
import type { SkillLoaderConfiguration } from './types.js';

export const skillLoader = createConfiguration<
	SkillLoaderConfiguration,
	readonly SkillLoaderConfiguration[]
>({
	name: 'skillLoader',
	combine: (loaders) => loaders,
});
