import { z } from 'zod';
import { splitFrontmatter } from '../../utils/frontmatter.js';

// SKILL.md frontmatter, as read on 2026-11-24 from:
// - Claude Code: https://code.claude.com/docs/en/skills — every field optional;
//   `name` defaults to the directory name; unknown fields are ignored.
// - Codex: https://developers.openai.com/codex/skills — `name` and
//   `description` required.
// Franklin requires `description` (the catalog has nothing to show without
// it), defaults `name` like Claude Code, and ignores other fields such as
// `allowed-tools` until there is a runtime to enforce them.
const frontmatterSchema = z.object({
	name: z.string().trim().min(1).optional(),
	description: z.string().trim().min(1),
	'disable-model-invocation': z.boolean().optional(),
});

// Skill names, as read on 2026-12-04:
// - Agent Skills (https://agentskills.io/specification), the standard Claude
//   Code and Codex build on: at most 64 characters, lowercase letters, digits
//   and hyphens.
// - Claude Code (https://code.claude.com/docs/en/skills) refuses control,
//   invisible, private-use, unassigned or direction-changing characters,
//   unusual blanks, `<` and `>`.
// Franklin takes the length limit and Claude Code's refusals, not the
// lowercase rule, so existing folder names keep loading. The name reaches the
// system prompt verbatim: this keeps it on one catalog line, inside the
// catalog's markup, and stops one name from taking the catalog's budget.
const MAX_NAME_LENGTH = 64;
// Control, format, private-use and unassigned characters, angle brackets, and
// every separator except the ASCII space.
const UNSAFE_NAME_CHARACTER = /[\p{Cc}\p{Cf}\p{Co}\p{Cn}<>]|(?! )\p{Z}/u;

export type ParsedSkill = {
	readonly name: string;
	readonly description: string;
	readonly disableModelInvocation: boolean;
	readonly body: string;
};

/**
 * Parses a SKILL.md file. Returns `undefined` for files without valid
 * frontmatter, a description or a safe name.
 */
export function parseSkill(
	text: string,
	dirName: string,
): ParsedSkill | undefined {
	const document = splitFrontmatter(text);
	if (document === undefined) return undefined;

	const frontmatter = frontmatterSchema.safeParse(document.data);
	if (!frontmatter.success) return undefined;

	const name = frontmatter.data.name ?? dirName;
	if (name.length > MAX_NAME_LENGTH || UNSAFE_NAME_CHARACTER.test(name)) {
		return undefined;
	}
	return {
		name,
		description: frontmatter.data.description,
		disableModelInvocation:
			frontmatter.data['disable-model-invocation'] ?? false,
		body: document.body.trim(),
	};
}
