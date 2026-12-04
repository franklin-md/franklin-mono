import { describe, expect, it } from 'vitest';
import { parseSkill } from '../parse.js';

describe('parseSkill', () => {
	it('reads name, description and body', () => {
		const skill = parseSkill(
			'---\nname: pdf\ndescription: Work with PDFs.\n---\n\n# PDF\n\nSteps.\n',
			'pdf-dir',
		);

		expect(skill).toEqual({
			name: 'pdf',
			description: 'Work with PDFs.',
			disableModelInvocation: false,
			body: '# PDF\n\nSteps.',
		});
	});

	it('defaults the name to the directory name', () => {
		const skill = parseSkill('---\ndescription: Work with PDFs.\n---\n', 'pdf');

		expect(skill?.name).toBe('pdf');
	});

	it('reads disable-model-invocation', () => {
		const skill = parseSkill(
			'---\ndescription: Deploy.\ndisable-model-invocation: true\n---\n',
			'deploy',
		);

		expect(skill?.disableModelInvocation).toBe(true);
	});

	it('ignores unknown frontmatter fields', () => {
		const skill = parseSkill(
			'---\ndescription: Review.\nallowed-tools: Read, Grep\nmetadata:\n  version: 2\n---\nBody',
			'review',
		);

		expect(skill).toMatchObject({ name: 'review', description: 'Review.' });
	});

	it('rejects a skill without a description', () => {
		expect(parseSkill('---\nname: pdf\n---\nBody', 'pdf')).toBeUndefined();
		expect(parseSkill('---\ndescription: "  "\n---\n', 'pdf')).toBeUndefined();
	});

	it('rejects a file without frontmatter', () => {
		expect(parseSkill('# PDF\n\nNo frontmatter.', 'pdf')).toBeUndefined();
	});

	it('rejects mistyped fields', () => {
		expect(
			parseSkill('---\ndescription: [a, b]\n---\n', 'pdf'),
		).toBeUndefined();
		expect(
			parseSkill(
				'---\ndescription: Deploy.\ndisable-model-invocation: "yes"\n---\n',
				'deploy',
			),
		).toBeUndefined();
	});
});
