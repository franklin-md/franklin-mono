import { reduceExtensions } from '@franklin/extensibility';
import { describe, expect, it, vi } from 'vitest';
import {
	FILESYSTEM_ALLOW_ALL,
	MemoryFilesystem,
	MemoryOsInfo,
	joinAbsolute,
	type AbsolutePath,
} from '@franklin/lib';
import { compileCoreWithEnv } from '../../../testing/compile-ext.js';
import type { ReconfigurableEnvironment } from '../../../modules/environment/api/types.js';
import {
	homeLocation,
	projectLocation,
} from '../../../utils/discovery/factory.js';
import { skillSources } from '../configuration.js';
import { createSkillsExtension } from '../extension.js';
import { codexSkillSource } from '../sources/codex.js';
import type { SkillSource } from '../types.js';

const HOME = '/Users/me' as AbsolutePath;
const CWD = '/Users/me/vault' as AbsolutePath;

const source: SkillSource = {
	name: 'claude-code',
	locations: [
		projectLocation('.claude/skills'),
		homeLocation('.claude/skills'),
	],
};

function environment(filesystem: MemoryFilesystem): ReconfigurableEnvironment {
	return {
		filesystem,
		process: { exec: vi.fn() },
		web: { fetch: vi.fn() },
		osInfo: new MemoryOsInfo({ homeDir: HOME }),
		config: async () => ({
			fsConfig: { cwd: CWD, permissions: FILESYSTEM_ALLOW_ALL },
			netConfig: { allowedDomains: [], deniedDomains: [] },
		}),
		reconfigure: async () => {},
		dispose: async () => {},
	};
}

function seedSkill(fs: MemoryFilesystem, root: string, text: string): void {
	const name = /name: (.+)/.exec(text)?.[1] ?? 'skill';
	fs.seedDir(root as AbsolutePath);
	fs.seed(`${root}/${name}/SKILL.md` as AbsolutePath, text);
}

function compile(fs: MemoryFilesystem, sources: SkillSource[] = [source]) {
	return compileCoreWithEnv(
		reduceExtensions(
			...sources.map((entry) => skillSources.of(entry)),
			createSkillsExtension(),
		),
		environment(fs),
	);
}

async function callSkill(
	compiled: Awaited<ReturnType<typeof compile>>,
	name: string,
) {
	return compiled.middleware.server.toolExecute(
		{
			call: {
				type: 'toolCall',
				id: 'c1',
				name: 'skill',
				arguments: { name },
			},
		},
		vi.fn(),
	);
}

function text(result: { content: Array<{ type: string; text?: string }> }) {
	return result.content.map((block) => block.text ?? '').join('\n');
}

describe('skills extension', () => {
	it('lists discovered skills in the system prompt', async () => {
		const fs = new MemoryFilesystem();
		seedSkill(
			fs,
			'/Users/me/vault/.claude/skills',
			'---\nname: canvas\ndescription: Edit JSON canvases.\n---\nSteps.',
		);
		seedSkill(
			fs,
			'/Users/me/.claude/skills',
			'---\nname: pdf\ndescription: Work with PDFs.\n---\nSteps.',
		);

		const prompt = await (await compile(fs)).assembleSystemPrompt();

		expect(prompt).toContain('- canvas: Edit JSON canvases.');
		expect(prompt).toContain('- pdf: Work with PDFs.');
	});

	it('adds no system prompt without skill sources', async () => {
		const prompt = await (
			await compile(new MemoryFilesystem(), [])
		).assembleSystemPrompt();

		expect(prompt).toBe('');
	});

	it('registers a single skill tool', async () => {
		const compiled = await compile(new MemoryFilesystem());

		expect(compiled.tools.map((tool) => tool.name)).toEqual(['skill']);
	});

	it('returns the skill body without frontmatter', async () => {
		const fs = new MemoryFilesystem();
		seedSkill(
			fs,
			'/Users/me/vault/.claude/skills',
			'---\nname: canvas\ndescription: Edit JSON canvases.\n---\n\n# Canvas\n\nUse nodes and edges.\n',
		);

		const result = await callSkill(await compile(fs), 'canvas');

		expect(result.isError).toBeFalsy();
		expect(text(result)).toBe(
			'Skill: canvas\n\n# Canvas\n\nUse nodes and edges.',
		);
	});

	it('reports an unknown skill with the available names', async () => {
		const fs = new MemoryFilesystem();
		seedSkill(
			fs,
			'/Users/me/vault/.claude/skills',
			'---\nname: canvas\ndescription: Edit JSON canvases.\n---\nSteps.',
		);

		const result = await callSkill(await compile(fs), 'pdf');

		expect(result.isError).toBe(true);
		expect(text(result)).toBe('Unknown skill "pdf". Available skills: canvas.');
	});

	it('hides skills that disable model invocation', async () => {
		const fs = new MemoryFilesystem();
		seedSkill(
			fs,
			'/Users/me/vault/.claude/skills',
			'---\nname: deploy\ndescription: Deploy the vault.\ndisable-model-invocation: true\n---\nSteps.',
		);
		const compiled = await compile(fs);

		expect(await compiled.assembleSystemPrompt()).not.toContain('deploy');
		expect((await callSkill(compiled, 'deploy')).isError).toBe(true);
	});

	describe('Codex invocation policy', () => {
		const root = joinAbsolute(CWD, '.agents', 'skills');
		const metadataPath = joinAbsolute(root, 'notes', 'agents', 'openai.yaml');
		const notes =
			'---\nname: notes\ndescription: Edit notes.\n---\nNote instructions.';
		const explicitOnly = 'policy:\n  allow_implicit_invocation: false';

		it('hides an explicit-only winner from the catalog, lookup and suggestions', async () => {
			const fs = new MemoryFilesystem();
			seedSkill(fs, root, notes);
			fs.seed(metadataPath, explicitOnly);
			seedSkill(fs, joinAbsolute(HOME, '.agents', 'skills'), notes);
			seedSkill(
				fs,
				root,
				'---\nname: pdf\ndescription: Read PDFs.\n---\nPDF instructions.',
			);
			const compiled = await compile(fs, [codexSkillSource()]);

			const prompt = await compiled.assembleSystemPrompt();
			expect(prompt).toContain('- pdf: Read PDFs.');
			expect(prompt).not.toContain('notes');
			const result = await callSkill(compiled, 'notes');
			expect(result.isError).toBe(true);
			expect(text(result)).toBe(
				'Unknown skill "notes". Available skills: pdf.',
			);
		});

		it.each([
			['missing file', undefined],
			['unrelated metadata', 'interface:\n  display_name: Notes'],
			[
				'implicit invocation allowed',
				'policy:\n  allow_implicit_invocation: true',
			],
			['invalid YAML', 'policy: ['],
			['non-boolean policy', 'policy:\n  allow_implicit_invocation: "false"'],
		])('uses the frontmatter default with %s', async (_case, metadata) => {
			const fs = new MemoryFilesystem();
			seedSkill(fs, root, notes);
			if (metadata !== undefined) fs.seed(metadataPath, metadata);
			const compiled = await compile(fs, [codexSkillSource()]);

			expect(await compiled.assembleSystemPrompt()).toContain(
				'- notes: Edit notes.',
			);
			expect(text(await callSkill(compiled, 'notes'))).toBe(
				'Skill: notes\n\nNote instructions.',
			);
		});

		it('honors frontmatter even when Codex permits implicit invocation', async () => {
			const fs = new MemoryFilesystem();
			seedSkill(
				fs,
				root,
				'---\nname: notes\ndescription: Edit notes.\ndisable-model-invocation: true\n---\nSteps.',
			);
			fs.seed(metadataPath, 'policy:\n  allow_implicit_invocation: true');
			const compiled = await compile(fs, [codexSkillSource()]);

			expect(await compiled.assembleSystemPrompt()).toBe('');
			expect((await callSkill(compiled, 'notes')).isError).toBe(true);
		});

		it('checks the current policy on lookup after the catalog is pinned', async () => {
			const fs = new MemoryFilesystem();
			seedSkill(fs, root, notes);
			const compiled = await compile(fs, [codexSkillSource()]);
			expect(await compiled.assembleSystemPrompt()).toContain(
				'- notes: Edit notes.',
			);

			fs.seed(metadataPath, explicitOnly);

			expect((await callSkill(compiled, 'notes')).isError).toBe(true);
		});
	});
});
