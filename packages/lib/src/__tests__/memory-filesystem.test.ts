import { describe, expect, it } from 'vitest';
import { MemoryFilesystem } from '../filesystem/memory.js';
import type { AbsolutePath } from '../paths/index.js';

const path = (value: string) => value as AbsolutePath;

describe('MemoryFilesystem.readdir', () => {
	it('lists immediate files and directories, including implied ones', async () => {
		const fs = new MemoryFilesystem();
		fs.seedDir(path('/root'));
		fs.seedDir(path('/root/empty'));
		fs.seed(path('/root/file.txt'), 'a');
		fs.seed(path('/root/skills/pdf/SKILL.md'), 'b');
		fs.seed(path('/root/skills/docx/SKILL.md'), 'c');
		fs.seed(path('/rooted/other.txt'), 'd');

		expect((await fs.readdir(path('/root'))).sort()).toEqual([
			'empty',
			'file.txt',
			'skills',
		]);
	});

	it('throws for a directory that was never created', async () => {
		await expect(
			new MemoryFilesystem().readdir(path('/missing')),
		).rejects.toThrow('ENOENT');
	});

	it.each(['/', 'C:/', '//server/share/'])(
		'lists immediate children of the root %s',
		async (root) => {
			const fs = new MemoryFilesystem();
			fs.seedDir(path(root));
			fs.seed(path(root + 'note.md'), 'note');
			fs.seed(path(root + 'skills/pdf/SKILL.md'), 'skill');

			expect((await fs.readdir(path(root))).sort()).toEqual([
				'note.md',
				'skills',
			]);
		},
	);
});
