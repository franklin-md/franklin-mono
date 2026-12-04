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

export type ParsedSkill = {
	readonly name: string;
	readonly description: string;
	readonly disableModelInvocation: boolean;
	readonly body: string;
};

/**
 * Parses a SKILL.md file. Returns `undefined` for files without valid
 * frontmatter or a description.
 */
export function parseSkill(
	text: string,
	dirName: string,
): ParsedSkill | undefined {
	const document = splitFrontmatter(text);
	if (document === undefined) return undefined;

	const frontmatter = frontmatterSchema.safeParse(document.data);
	if (!frontmatter.success) return undefined;

	return {
		name: frontmatter.data.name ?? dirName,
		description: frontmatter.data.description,
		disableModelInvocation:
			frontmatter.data['disable-model-invocation'] ?? false,
		body: document.body.trim(),
	};
}
