import { describe, expect, it } from 'vitest';
import {
	FILESYSTEM_DENY_ALL,
	MemoryFilesystem,
	createFilteredFilesystem,
	type AbsolutePath,
	type Filesystem,
} from '@franklin/lib';
import { absoluteLocation, homeLocation, projectLocation } from '../factory.js';
import { resolveLocations } from '../resolve.js';
import type { DiscoveryContext } from '../types.js';

const HOME = '/Users/me' as AbsolutePath;

function context(filesystem: Filesystem, cwd: string): DiscoveryContext {
	return { filesystem, cwd: cwd as AbsolutePath, homeDir: HOME };
}

describe('resolveLocations', () => {
	it('expands a project location from the cwd up to the git root', async () => {
		const fs = new MemoryFilesystem();
		fs.seedDir('/Users/me/repo/.git' as AbsolutePath);

		const dirs = await resolveLocations(context(fs, '/Users/me/repo/a/b'), [
			projectLocation('.claude/skills'),
		]);

		expect(dirs).toEqual([
			'/Users/me/repo/a/b/.claude/skills',
			'/Users/me/repo/a/.claude/skills',
			'/Users/me/repo/.claude/skills',
		]);
	});

	it('treats a .git file (linked worktree) as the git root', async () => {
		const fs = new MemoryFilesystem();
		fs.seed('/Users/me/repo/.worktrees/x/.git' as AbsolutePath, 'gitdir: …');
		fs.seedDir('/Users/me/repo/.git' as AbsolutePath);

		const dirs = await resolveLocations(
			context(fs, '/Users/me/repo/.worktrees/x/src'),
			[projectLocation('.agents/skills')],
		);

		expect(dirs).toEqual([
			'/Users/me/repo/.worktrees/x/src/.agents/skills',
			'/Users/me/repo/.worktrees/x/.agents/skills',
		]);
	});

	it('uses only the cwd for a project location outside git', async () => {
		const dirs = await resolveLocations(
			context(new MemoryFilesystem(), '/Users/me/vault/notes'),
			[projectLocation('.claude/skills')],
		);

		expect(dirs).toEqual(['/Users/me/vault/notes/.claude/skills']);
	});

	it('uses only the cwd when the filesystem denies reads above it', async () => {
		const fs = createFilteredFilesystem(
			FILESYSTEM_DENY_ALL,
			new MemoryFilesystem(),
		);

		const dirs = await resolveLocations(context(fs, '/Users/me/vault'), [
			projectLocation('.claude/skills'),
		]);

		expect(dirs).toEqual(['/Users/me/vault/.claude/skills']);
	});

	it('resolves home and absolute locations in the given order', async () => {
		const dirs = await resolveLocations(
			context(new MemoryFilesystem(), '/Users/me/vault'),
			[
				absoluteLocation('/etc/codex/skills' as AbsolutePath),
				homeLocation('.agents/skills'),
				projectLocation('.agents/skills'),
			],
		);

		expect(dirs).toEqual([
			'/etc/codex/skills',
			'/Users/me/.agents/skills',
			'/Users/me/vault/.agents/skills',
		]);
	});

	it('keeps the first position of a directory reached twice', async () => {
		const dirs = await resolveLocations(context(new MemoryFilesystem(), HOME), [
			projectLocation('.claude/skills'),
			homeLocation('.claude/skills'),
		]);

		expect(dirs).toEqual(['/Users/me/.claude/skills']);
	});
});
