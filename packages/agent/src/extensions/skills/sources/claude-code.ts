import {
	homeLocation,
	projectLocation,
} from '../../../utils/discovery/factory.js';
import { filterLocations } from '../../../utils/discovery/filter.js';
import type { SkillSource, SkillSourceOptions } from '../types.js';

// Claude Code skill locations (https://code.claude.com/docs/en/skills, read
// 2026-11-24):
// - project: `.claude/skills/` in the start directory and every parent up to
//   the repository root
// - user: `~/.claude/skills/`
// Not supported: the managed-settings (enterprise) directory, nested
// `.claude/skills/` loaded when files below them are read, `--add-dir`
// directories, plugin skills, `~/.claude/skills/synced/`, and legacy
// `.claude/commands/*.md`.
// Claude Code lets personal skills shadow project skills; Franklin shows both
// and only drops a same-named duplicate (see `mergeSkills`).
export function claudeCodeSkillSource(
	options: SkillSourceOptions = {},
): SkillSource {
	return {
		name: 'claude-code',
		locations: filterLocations(
			[projectLocation('.claude/skills'), homeLocation('.claude/skills')],
			options.kinds,
		),
	};
}
