import { describe, expect, it } from 'vitest';
import type { AbsolutePath } from '@franklin/lib';
import { renderSkillCatalog } from '../catalog.js';
import type { Skill } from '../types.js';

function skill(name: string, description: string): Skill {
	return {
		name,
		description,
		disableModelInvocation: false,
		body: 'Body',
		source: 'claude-code',
		path: `/skills/${name}/SKILL.md` as AbsolutePath,
	};
}

describe('renderSkillCatalog', () => {
	it('lists each skill with its description and names the tool', () => {
		const catalog = renderSkillCatalog(
			[skill('pdf', 'Work with PDFs.'), skill('canvas', 'Edit canvases.')],
			'skill',
		);

		expect(catalog).toContain('call the `skill` tool');
		expect(catalog).toContain(
			'<available_skills>\n- pdf: Work with PDFs.\n- canvas: Edit canvases.\n</available_skills>',
		);
	});

	it('collapses multi-line descriptions onto one line', () => {
		const catalog = renderSkillCatalog(
			[skill('pdf', 'Extract text\n  from PDFs.\n')],
			'skill',
		);

		expect(catalog).toContain('- pdf: Extract text from PDFs.\n');
	});

	it('truncates long descriptions', () => {
		const catalog = renderSkillCatalog(
			[skill('long', 'a'.repeat(2_000))],
			'skill',
		);

		const line = catalog
			.split('\n')
			.find((entry) => entry.startsWith('- long:'));
		expect(line).toBe(`- long: ${'a'.repeat(1_535)}…`);
	});

	it('renders nothing without skills', () => {
		expect(renderSkillCatalog([], 'skill')).toBe('');
	});
});
