// Franklin always sends arguments by position (an array). A peer outside
// Franklin may send one by-name object, or omit params; both still arrive as
// handler arguments.
// https://www.jsonrpc.org/specification#parameter_structures
export function decodeParams(params: unknown): unknown[] {
	if (params === undefined) return [];
	return Array.isArray(params) ? (params as unknown[]) : [params];
}
