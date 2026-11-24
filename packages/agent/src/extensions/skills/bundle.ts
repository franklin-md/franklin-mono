import { createBundle } from '../../modules/bundle/create.js';
import { createSkillsExtension } from './extension.js';
import { skillSpec } from './tools.js';

export const skillsExtension = createBundle({
	extension: createSkillsExtension(),
	keys: {},
	tools: { skill: skillSpec },
});
