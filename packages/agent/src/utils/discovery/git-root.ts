import type { AbsolutePath, Filesystem } from '@franklin/lib';
import { joinAbsolute } from '@franklin/lib';
import { readOr } from './read-or.js';

/**
 * Returns the nearest directory at or above `startDir` that contains `.git`.
 *
 * `.git` may be a directory (a normal clone) or a file (a linked worktree or
 * submodule), so only existence is checked.
 */
export async function findGitRoot(
	fs: Filesystem,
	startDir: AbsolutePath,
): Promise<AbsolutePath | undefined> {
	let current = startDir;
	for (;;) {
		const gitPath = joinAbsolute(current, '.git');
		if (await readOr(() => fs.exists(gitPath), false)) {
			return current;
		}
		const parent = joinAbsolute(current, '..');
		if (parent === current) return undefined;
		current = parent;
	}
}
