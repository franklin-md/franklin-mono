import { describe, expect, it } from 'vitest';
import {
	MemoryFilesystem,
	createFilteredFilesystem,
	type AbsolutePath,
	type Filesystem,
} from '@franklin/lib';
import type { DiscoveryContext } from '../../../utils/discovery/types.js';
import { discoverSkills } from '../discover.js';
import { readCodexSkill } from '../readers/codex.js';
import { readMarkdownSkill } from '../readers/markdown.js';
import { claudeCodeSkillSource } from '../sources/claude-code.js';
import { codexSkillSource } from '../sources/codex.js';
import type { SkillLoaderConfiguration } from '../types.js';

const HOME = '/Users/me' as AbsolutePath;
const CWD = '/Users/me/vault' as AbsolutePath;

const claude: SkillLoaderConfiguration = {
	source: claudeCodeSkillSource(),
	read: async (_fs, file) => readMarkdownSkill(file),
};
const agents: SkillLoaderConfiguration = {
	source: codexSkillSource(),
	read: readCodexSkill,
};

function context(filesystem: Filesystem): DiscoveryContext {
	return { filesystem, cwd: CWD, homeDir: HOME };
}

function skillFile(name: string, description: string, body = 'Body'): string {
	return `---\nname: ${name}\ndescription: ${description}\n---\n${body}\n`;
}

function seedSkill(
	fs: MemoryFilesystem,
	root: string,
	dir: string,
	text: string,
): void {
	fs.seedDir(root as AbsolutePath);
	fs.seed(`${root}/${dir}/SKILL.md` as AbsolutePath, text);
}

describe('discoverSkills', () => {
	it('finds skills in every location of every source, in order', async () => {
		const fs = new MemoryFilesystem();
		seedSkill(fs, '/Users/me/.agents/skills', 'b', skillFile('b', 'B.'));
		seedSkill(fs, '/Users/me/.claude/skills', 'z', skillFile('z', 'Z.'));
		seedSkill(fs, '/Users/me/vault/.claude/skills', 'y', skillFile('y', 'Y.'));
		seedSkill(fs, '/Users/me/vault/.claude/skills', 'x', skillFile('x', 'X.'));

		const skills = await discoverSkills(context(fs), [claude, agents]);

		expect(
			skills.map(({ name, source, path }) => ({ name, source, path })),
		).toEqual([
			{
				name: 'x',
				source: 'claude-code',
				path: '/Users/me/vault/.claude/skills/x/SKILL.md',
			},
			{
				name: 'y',
				source: 'claude-code',
				path: '/Users/me/vault/.claude/skills/y/SKILL.md',
			},
			{
				name: 'z',
				source: 'claude-code',
				path: '/Users/me/.claude/skills/z/SKILL.md',
			},
			{
				name: 'b',
				source: 'codex',
				path: '/Users/me/.agents/skills/b/SKILL.md',
			},
		]);
	});

	it('shows a personal skill alongside project skills', async () => {
		const fs = new MemoryFilesystem();
		seedSkill(
			fs,
			'/Users/me/vault/.claude/skills',
			'notes',
			skillFile('notes', 'N.'),
		);
		seedSkill(fs, '/Users/me/.claude/skills', 'pdf', skillFile('pdf', 'P.'));

		const skills = await discoverSkills(context(fs), [claude]);

		expect(skills.map((skill) => skill.name)).toEqual(['notes', 'pdf']);
	});

	it('shows identical skills found in several locations once', async () => {
		const fs = new MemoryFilesystem();
		const text = skillFile('orca-cli', 'Drive Orca.');
		seedSkill(fs, '/Users/me/.claude/skills', 'orca-cli', text);
		seedSkill(fs, '/Users/me/.agents/skills', 'orca-cli-copy', text);

		const skills = await discoverSkills(context(fs), [claude, agents]);

		expect(skills).toHaveLength(1);
		expect(skills[0]).toMatchObject({
			name: 'orca-cli',
			source: 'claude-code',
		});
	});

	it('keeps the first of two different skills with the same name', async () => {
		const fs = new MemoryFilesystem();
		seedSkill(
			fs,
			'/Users/me/vault/.claude/skills',
			'review',
			skillFile('review', 'Project review.'),
		);
		seedSkill(
			fs,
			'/Users/me/.agents/skills',
			'review',
			skillFile('review', 'Personal review.'),
		);

		const skills = await discoverSkills(context(fs), [claude, agents]);

		expect(skills).toEqual([
			expect.objectContaining({
				name: 'review',
				description: 'Project review.',
			}),
		]);
	});

	it('skips directories without a valid SKILL.md', async () => {
		const fs = new MemoryFilesystem();
		const root = '/Users/me/vault/.claude/skills';
		seedSkill(fs, root, 'valid', skillFile('valid', 'Valid.'));
		seedSkill(fs, root, 'no-description', '---\nname: no-description\n---\n');
		fs.seed(`${root}/notes/README.md` as AbsolutePath, '# Not a skill');
		fs.seed(`${root}/.DS_Store` as AbsolutePath, '');

		const skills = await discoverSkills(context(fs), [claude]);

		expect(skills.map((skill) => skill.name)).toEqual(['valid']);
	});

	it('reads a SKILL.md saved with a byte-order mark', async () => {
		const fs = new MemoryFilesystem();
		const root = '/Users/me/vault/.claude/skills';
		seedSkill(fs, root, 'bom', `\uFEFF${skillFile('bom', 'BOM.')}`);

		const skills = await discoverSkills(context(fs), [claude]);

		expect(skills.map((skill) => skill.name)).toEqual(['bom']);
	});

	it('skips locations the filesystem cannot read', async () => {
		const inner = new MemoryFilesystem();
		seedSkill(
			inner,
			'/Users/me/vault/.claude/skills',
			'vault',
			skillFile('vault', 'V.'),
		);
		seedSkill(
			inner,
			'/Users/me/.claude/skills',
			'home',
			skillFile('home', 'H.'),
		);
		const fs = createFilteredFilesystem(
			{
				allowRead: [],
				denyRead: ['Users/me/.claude/**'],
				allowWrite: [],
				denyWrite: [],
			},
			inner,
		);

		const skills = await discoverSkills(context(fs), [claude]);

		expect(skills.map((skill) => skill.name)).toEqual(['vault']);
	});

	it('returns no skills when no location exists', async () => {
		expect(
			await discoverSkills(context(new MemoryFilesystem()), [claude, agents]),
		).toEqual([]);
	});
});
