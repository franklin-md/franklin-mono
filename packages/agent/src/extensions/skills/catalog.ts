import type { Skill } from './types.js';

// Claude Code truncates each skill's listing text at 1,536 characters
// (https://code.claude.com/docs/en/skills, read 2026-11-24).
// TODO: Add a total catalog budget. Codex caps its catalog at 2% of the
// context window (8,000 characters when unknown), shortening descriptions
// first and then omitting skills
// (https://developers.openai.com/codex/skills, read 2026-11-24).
const MAX_DESCRIPTION_LENGTH = 1_536;

/**
 * Renders the system-prompt catalog: each skill's name and when to use it.
 * Returns an empty string when there are no skills, which drops the part.
 */
export function renderSkillCatalog(
	skills: readonly Skill[],
	toolName: string,
): string {
	if (skills.length === 0) return '';

	const entries = skills.map(
		(skill) => `- ${skill.name}: ${formatDescription(skill.description)}`,
	);
	return [
		'# Skills',
		'',
		`Skills are instructions for specialised tasks. When a task matches a skill's description, call the \`${toolName}\` tool with the skill's name before starting the task, then follow the instructions it returns. Only load skills that are relevant to the task.`,
		'',
		'<available_skills>',
		...entries,
		'</available_skills>',
	].join('\n');
}

function formatDescription(description: string): string {
	const singleLine = description.replace(/\s+/g, ' ').trim();
	if (singleLine.length <= MAX_DESCRIPTION_LENGTH) return singleLine;
	return `${singleLine.slice(0, MAX_DESCRIPTION_LENGTH - 1).trimEnd()}…`;
}
