import { parse } from 'yaml';

export type Frontmatter = {
	readonly data: unknown;
	readonly body: string;
};

const FENCE_OPEN = '---';
const FENCE_CLOSE = new Set(['---', '...']);

/**
 * Splits a Markdown document into YAML frontmatter and body.
 *
 * The frontmatter must open on the first line with `---` and close with `---`
 * or `...`. Returns `undefined` when the document has no frontmatter, the
 * fence is unclosed, or the YAML is invalid. A leading byte-order mark is not
 * handled here: `decode` from `@franklin/lib` already strips it.
 */
export function splitFrontmatter(text: string): Frontmatter | undefined {
	const lines = text.split(/\r?\n/);
	if (lines[0]?.trimEnd() !== FENCE_OPEN) return undefined;

	const close = lines.findIndex(
		(line, index) => index > 0 && FENCE_CLOSE.has(line.trimEnd()),
	);
	if (close === -1) return undefined;

	let data: unknown;
	try {
		data = parse(lines.slice(1, close).join('\n'));
	} catch {
		return undefined;
	}
	return { data, body: lines.slice(close + 1).join('\n') };
}
