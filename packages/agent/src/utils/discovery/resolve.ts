import type { AbsolutePath } from '@franklin/lib';
import { joinAbsolute } from '@franklin/lib';
import { findGitRoot } from './git-root.js';
import type { DiscoveryContext, DiscoveryLocation } from './types.js';
import { walkUp } from './walk-up.js';

/**
 * Resolves locations into candidate directories, in location order.
 *
 * A project location expands into one directory per level from the cwd up to
 * the git root (cwd first). Duplicate directories keep their first position.
 * Candidates are not checked for existence; callers probe them.
 */
export async function resolveLocations(
	context: DiscoveryContext,
	locations: readonly DiscoveryLocation[],
): Promise<AbsolutePath[]> {
	// Lazily memoised: the git-root walk runs at most once, and only when a
	// project location is present.
	let projectDirs: Promise<AbsolutePath[]> | undefined;
	const getProjectDirs = () => (projectDirs ??= resolveProjectDirs(context));

	const resolved: AbsolutePath[] = [];
	for (const location of locations) {
		switch (location.kind) {
			case 'project': {
				const dirs = await getProjectDirs();
				resolved.push(...dirs.map((dir) => joinAbsolute(dir, location.path)));
				break;
			}
			case 'home':
				resolved.push(joinAbsolute(context.homeDir, location.path));
				break;
			case 'absolute':
				resolved.push(location.path);
				break;
		}
	}
	return [...new Set(resolved)];
}

async function resolveProjectDirs(
	context: DiscoveryContext,
): Promise<AbsolutePath[]> {
	const gitRoot = await findGitRoot(context.filesystem, context.cwd);
	if (gitRoot === undefined) return [context.cwd];
	return walkUp<AbsolutePath>({
		startDir: context.cwd,
		endDir: gitRoot,
		discover: async (dir) => [dir],
	});
}
