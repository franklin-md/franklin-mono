/**
 * Runs a discovery read, returning `fallback` when it throws. Missing paths
 * and permission-filtered filesystems (which throw for denied reads) are
 * treated alike: discovery skips those locations rather than failing.
 */
export async function readOr<T>(
	read: () => Promise<T>,
	fallback: T,
): Promise<T> {
	try {
		return await read();
	} catch {
		return fallback;
	}
}
