import { describe, expect, it } from 'vitest';
import { splitFrontmatter } from '../frontmatter.js';

describe('splitFrontmatter', () => {
	it('splits YAML frontmatter from the body', () => {
		const result = splitFrontmatter(
			'---\nname: pdf\ntags: [a, b]\n---\n# Body\n',
		);

		expect(result).toEqual({
			data: { name: 'pdf', tags: ['a', 'b'] },
			body: '# Body\n',
		});
	});

	it('accepts CRLF line endings and a `...` closing fence', () => {
		const result = splitFrontmatter('---\r\nname: pdf\r\n...\r\nBody');

		expect(result).toEqual({ data: { name: 'pdf' }, body: 'Body' });
	});

	it('parses multi-line YAML scalars', () => {
		const result = splitFrontmatter(
			'---\ndescription: >\n  Extract text\n  from PDFs.\n---\n',
		);

		expect(result?.data).toEqual({ description: 'Extract text from PDFs.\n' });
	});

	it('returns null data for empty frontmatter', () => {
		expect(splitFrontmatter('---\n---\nBody')).toEqual({
			data: null,
			body: 'Body',
		});
	});

	it('returns undefined without an opening fence on the first line', () => {
		expect(splitFrontmatter('\n---\nname: pdf\n---\n')).toBeUndefined();
		expect(splitFrontmatter('# Just markdown')).toBeUndefined();
	});

	it('returns undefined for an unclosed fence', () => {
		expect(splitFrontmatter('---\nname: pdf\n')).toBeUndefined();
	});

	it('returns undefined for invalid YAML', () => {
		expect(splitFrontmatter('---\nname: [unclosed\n---\n')).toBeUndefined();
	});
});
