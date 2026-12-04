import {
	decode,
	joinAbsolute,
	type AbsolutePath,
	type Filesystem,
} from '@franklin/lib';
import { parse } from 'yaml';
import { z } from 'zod';
import {
	absoluteLocation,
	homeLocation,
	projectLocation,
} from '../../../utils/discovery/factory.js';
import { filterLocations } from '../../../utils/discovery/filter.js';
import { readOr } from '../../../utils/discovery/read-or.js';
import type { SkillSource, SkillSourceOptions } from '../types.js';

// Codex skill locations (https://developers.openai.com/codex/skills, read
// 2026-11-24):
// - project: `.agents/skills` in every directory from the cwd up to the
//   repository root
// - user: `~/.agents/skills`
// - system (Codex calls it admin): `/etc/codex/skills`
// Codex no longer documents `.codex/skills`. Bundled system skills, UI metadata
// and tool dependencies are not supported.
// TODO: Use Codex's Windows admin location, `%ProgramData%\OpenAI\Codex\skills`
// (codex-rs `config/src/loader`, read 2026-11-24). Sources are declared
// before the environment is known, so this needs a platform-aware location.
// On Windows, `/etc/codex/skills` does not exist and discovery skips it.
export function codexSkillSource(
	options: SkillSourceOptions = {},
): SkillSource {
	return {
		name: 'codex',
		isExplicitOnly,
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

const metadataSchema = z.object({
	policy: z
		.object({ allow_implicit_invocation: z.boolean().optional() })
		.optional(),
});

async function isExplicitOnly(
	fs: Filesystem,
	skillDirectory: AbsolutePath,
): Promise<boolean> {
	const path = joinAbsolute(skillDirectory, 'agents', 'openai.yaml');
	// Codex ignores unreadable or malformed optional metadata. Only a boolean
	// false opts out: https://developers.openai.com/codex/skills/#optional-metadata
	return readOr(async () => {
		const metadata = metadataSchema.parse(
			parse(decode(await fs.readFile(path))),
		);
		return metadata.policy?.allow_implicit_invocation === false;
	}, false);
}
