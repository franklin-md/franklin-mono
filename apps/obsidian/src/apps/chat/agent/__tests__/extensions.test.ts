import {
	FILESYSTEM_ALLOW_ALL,
	MemoryFilesystem,
	MemoryOsInfo,
	type AbsolutePath,
} from '@franklin/lib';
import {
	createConfigurationModule,
	createDependencyModule,
} from '@franklin/extensibility/module';
import { createMockMiniACP, finishedTurn } from '@franklin/mini-acp/mock';
import {
	StoreRegistry,
	buildStateExtensionModule,
	createCoreStateModule,
	createEnvironmentModule,
	createReferencesModule,
	createStoreStateModule,
	viewingContextExtension,
	type EnvironmentConfig,
	type ReconfigurableEnvironment,
} from '@franklin/agent';
import { createRuntime } from '@franklin/agent/testing';
import { describe, expect, it, vi } from 'vitest';

import { createChatExtensions } from '../extensions.js';

const defaultConfig: EnvironmentConfig = {
	fsConfig: {
		cwd: '/vault' as AbsolutePath,
		permissions: FILESYSTEM_ALLOW_ALL,
	},
	netConfig: { allowedDomains: [], deniedDomains: [] },
};

function createEnvironment(
	filesystem: MemoryFilesystem,
): ReconfigurableEnvironment {
	seedSkill(filesystem, '/vault/.claude/skills', 'canvas', 'Edit canvases.');
	seedSkill(filesystem, '/vault/.agents/skills', 'bases', 'Edit bases.');
	seedSkill(filesystem, '/home/test/.claude/skills', 'deploy', 'Deploy.');
	return {
		filesystem,
		process: { exec: vi.fn() },
		web: { fetch: vi.fn() },
		osInfo: new MemoryOsInfo(),
		config: vi.fn(async () => defaultConfig),
		reconfigure: vi.fn(async () => {}),
		dispose: vi.fn(async () => {}),
	};
}

async function drain(iterable: AsyncIterable<unknown>): Promise<void> {
	for await (const _event of iterable) {
		// Drain the mock prompt so the app runtime sends context.
	}
}

describe('createChatExtensions', () => {
	it('registers the chat tools and lists vault skills in the system prompt', async () => {
		const mock = createMockMiniACP({ defaultTurn: finishedTurn() });
		const module = buildStateExtensionModule([
			createCoreStateModule(mock.connector),
			createStoreStateModule(new StoreRegistry()),
			createEnvironmentModule(async () =>
				createEnvironment(new MemoryFilesystem()),
			),
			createReferencesModule(),
			createDependencyModule('auth', {
				getApiKey: vi.fn(async () => undefined),
				entries: vi.fn(() => ({})),
				onAuthChange: vi.fn(() => () => {}),
			}),
			createConfigurationModule(),
		]);
		const runtime = await createRuntime(
			module,
			module.emptyState(),
			createChatExtensions() as never,
		);

		try {
			await drain(
				runtime.prompt({
					role: 'user',
					content: [{ type: 'text', text: 'hello' }],
				}),
			);

			const context = mock.context();
			const names = context.tools.map((tool) => tool.name);
			expect(names).toContain('skill');
			expect(context.systemPrompt).toContain('- canvas: Edit canvases.');
			expect(context.systemPrompt).toContain('- bases: Edit bases.');
			expect(context.systemPrompt).not.toContain('deploy');
			expect(names).toContain('read_file');
			expect(names).toContain('edit_file');
			expect(names).toContain('write_file');
			expect(names).toContain('glob');
			expect(names).toContain('grep');
			expect(names).not.toContain('read_pdf');
			expect(
				runtime.getStore(viewingContextExtension.keys.viewingContext).get(),
			).toEqual({
				enabled: true,
				references: [],
			});
		} finally {
			await runtime.dispose();
		}
	});
});

function seedSkill(
	filesystem: MemoryFilesystem,
	root: string,
	name: string,
	description: string,
): void {
	filesystem.seedDir(root as AbsolutePath);
	filesystem.seed(
		`${root}/${name}/SKILL.md` as AbsolutePath,
		`---\nname: ${name}\ndescription: ${description}\n---\nSteps.\n`,
	);
}
