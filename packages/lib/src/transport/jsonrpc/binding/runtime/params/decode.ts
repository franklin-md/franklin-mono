export function decodeParams(params: unknown): unknown[] {
	if (params === undefined) return [];
	return Array.isArray(params) ? (params as unknown[]) : [params];
}
