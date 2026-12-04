import type { AbsolutePath, Filesystem } from '@franklin/lib';
import { joinAbsolute } from '@franklin/lib';
import { readOr } from './read-or.js';

export async function probe(
	fs: Filesystem,
	path: AbsolutePath,
	probes: readonly string[],
): Promise<AbsolutePath[]> {
	const results: AbsolutePath[] = [];
	for (const probe of probes) {
		const probedPath = joinAbsolute(path, probe);
		if (!(await readOr(() => fs.exists(probedPath), false))) continue;
		results.push(probedPath);
	}
	return results;
}
