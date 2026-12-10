// Debatable: the wire shape depends on the value. A call with exactly one
// plain-object argument sends that object as `params` (by-name, the usual
// LSP/ACP style, e.g. Mini-ACP's prompt({ role, content })); every other call
// sends its arguments as an array (by-position). Both are valid JSON-RPC:
// https://www.jsonrpc.org/specification#parameter_structures
//
// Nothing needs the by-name shape for correctness today: Franklin's binding
// sits on both ends of every connection, and decodeParams turns either shape
// back into the same arguments. It only matters if a peer outside Franklin
// reads these messages. Sending every call by position would be simpler.
export function encodeParams(args: unknown[]): unknown {
	if (args.length === 0) return undefined;
	const [first] = args;
	if (
		args.length === 1 &&
		typeof first === 'object' &&
		first !== null &&
		!Array.isArray(first)
	) {
		return first;
	}
	return args;
}
