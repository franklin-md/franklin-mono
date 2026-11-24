import type { AbsolutePath } from './absolute.js';

/** Prefix for descendant keys in a slash-separated path map. */
export function directoryPrefix(path: AbsolutePath): string {
	return path.at(-1) === '/' ? path : `${path}/`;
}
