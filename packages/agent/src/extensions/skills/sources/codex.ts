import type { AbsolutePath } from '@franklin/lib';
import {
	absoluteLocation,
	homeLocation,
	projectLocation,
} from '../../../utils/discovery/factory.js';
import { filterLocations } from '../../../utils/discovery/filter.js';
import type { SkillSource, SkillSourceOptions } from '../types.js';

// Codex skill locations (https://developers.openai.com/codex/skills, read
// 2026-11-24):
// - project: `.agents/skills` in every directory from the cwd up to the
//   repository root
// - user: `~/.agents/skills`
// - system (Codex calls it admin): `/etc/codex/skills`
// Codex no longer documents `.codex/skills`. Not supported: bundled system
// skills and `agents/openai.yaml` metadata (UI, invocation policy, tool
// dependencies).
// TODO: Use Codex's Windows admin location, `%ProgramData%\OpenAI\Codex\skills`
// (codex-rs `config/src/loader`, read 2026-11-24). Sources are declared
// before the environment is known, so this needs a platform-aware location.
// On Windows, `/etc/codex/skills` does not exist and discovery skips it.
export function codexSkillSource(
	options: SkillSourceOptions = {},
): SkillSource {
	return {
		name: 'codex',
		locations: filterLocations(
			[
				projectLocation('.agents/skills'),
				homeLocation('.agents/skills'),
				absoluteLocation('/etc/codex/skills' as AbsolutePath),
			],
			options.kinds,
		),
	};
}
