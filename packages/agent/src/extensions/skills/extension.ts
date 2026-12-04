import type {
	ConfigurationModule,
	ConfigurationRuntime,
} from '@franklin/extensibility/module';
import { defineExtension } from '../../modules/state/index.js';
import type { CoreModule } from '../../modules/core/index.js';
import type { EnvironmentModule } from '../../modules/environment/index.js';
import type { EnvironmentRuntime } from '../../modules/environment/runtime.js';
import { createDiscoveryContext } from '../../utils/discovery/context.js';
import { renderSkillCatalog } from './catalog.js';
import { skillSources } from './configuration.js';
import { discoverSkills } from './discover.js';
import { renderSkillOutput, toSkillOutput } from './result.js';
import { skillSpec } from './tools.js';
import type { Skill } from './types.js';

type SkillsModules = [CoreModule, EnvironmentModule, ConfigurationModule];

/**
 * Model-invoked skills: lists the skills found through `skillSources` in the
 * system prompt and registers a `skill` tool that returns a skill's
 * instructions by name.
 *
 * The catalog is pinned once per session, like auto-loaded instructions; the
 * tool rediscovers on each call, so edits to a skill's body apply immediately
 * and a deleted skill reports as unknown.
 */
export function createSkillsExtension() {
	return defineExtension<SkillsModules>((api) => {
		api.on('systemPrompt', (prompt, ctx) => {
			prompt.setPart(
				async () =>
					renderSkillCatalog(await discoverModelSkills(ctx), skillSpec.name),
				{ once: true },
			);
		});

		api.registerTool(skillSpec, {
			execute: async ({ name }, ctx) =>
				toSkillOutput(name, await discoverModelSkills(ctx)),
			render: renderSkillOutput,
		});
	});
}

async function discoverModelSkills(
	ctx: EnvironmentRuntime & ConfigurationRuntime,
): Promise<Skill[]> {
	const context = await createDiscoveryContext(ctx.environment);
	const skills = await discoverSkills(context, ctx.getConfig(skillSources));
	// `disable-model-invocation` marks user-only skills. Until users can
	// invoke skills themselves, those are hidden entirely.
	return skills.filter((skill) => !skill.disableModelInvocation);
}
