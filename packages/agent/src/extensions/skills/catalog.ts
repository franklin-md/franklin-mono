import { truncate } from '@franklin/lib';
import type { Skill } from './types.js';

// Claude Code truncates each skill's listing text at 1,536 characters
// (https://code.claude.com/docs/en/skills, read 2026-11-24).
const MAX_DESCRIPTION_LENGTH = 1_536;
// The catalog is pinned once per session. Use the fixed fallback across models
// (https://developers.openai.com/codex/skills, read 2026-11-24).
const MAX_CATALOG_LENGTH = 8_000;
const DESCRIPTION_SEPARATOR = ': ';

/**
 * Renders the system-prompt catalog: each skill's name and when to use it.
 * Returns an empty string when no whole skill name fits.
 */
export function renderSkillCatalog(
	skills: readonly Skill[],
	toolName: string,
): string {
	if (skills.length === 0) return '';

	const header = [
		'# Skills',
		'',
		`Skills are instructions for specialised tasks. When a task matches a skill's description, call the \`${toolName}\` tool with the skill's name before starting the task, then follow the instructions it returns. Only load skills that are relevant to the task.`,
		'',
		'<available_skills>',
	].join('\n');
	const footer = '\n</available_skills>';
	let remaining = MAX_CATALOG_LENGTH - header.length - footer.length;
	const entries: { line: string; description: string }[] = [];
	for (const { name, description } of skills) {
		const line = `\n- ${name}`;
		// TODO: When the catalog cannot list every skill, give the model a way to
		// load the rest, such as a skill search.
		if (line.length > remaining) continue;
		remaining -= line.length;
		entries.push({
			line,
			description: shorten(
				formatDescription(description),
				MAX_DESCRIPTION_LENGTH,
			),
		});
	}
	if (entries.length === 0) return '';

	const limit = sharedDescriptionLimit(
		entries.map(({ description }) => description.length),
		remaining - entries.length * DESCRIPTION_SEPARATOR.length,
	);
	const lines = entries.map(({ line, description }) =>
		limit > 0
			? line + DESCRIPTION_SEPARATOR + shorten(description, limit)
			: line,
	);
	return header + lines.join('') + footer;
}

function sharedDescriptionLimit(lengths: number[], budget: number): number {
	// Each short description leaves its unused share for the longer ones.
	lengths.sort((a, b) => a - b);
	for (const [index, length] of lengths.entries()) {
		const share = Math.floor(budget / (lengths.length - index));
		if (share < length) return Math.max(0, share);
		budget -= length;
	}
	return MAX_DESCRIPTION_LENGTH;
}

function formatDescription(description: string): string {
	// Escaped like Claude Code's own skill listing, so a description cannot
	// close the catalog's markup. Names are checked when parsed.
	return description
		.replace(/\s+/g, ' ')
		.trim()
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;');
}

function shorten(description: string, limit: number): string {
	const { text, truncated } = truncate(description, limit, '…');
	// A UTF-16 cutoff can leave half a code point before the ellipsis.
	return truncated ? text.replace(/\p{Surrogate}…$/u, '…') : text;
}
