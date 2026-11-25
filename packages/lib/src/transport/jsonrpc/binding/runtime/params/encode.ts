// A single plain-object argument travels by name, so single-params protocols
// (Mini-ACP) keep the standard JSON-RPC wire shape. Everything else travels
// by position.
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
