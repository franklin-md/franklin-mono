export interface NativePaths {
	forStreamUp(): string;
	forStreamDown(): string;
	forOnSubscribe(): string;
	forOnUnsubscribe(): string;
	forOnEvent(subscriptionId: number): string;
	forConnect(): string;
	forKill(): string;
	forLease(id: string): string;
}

export function createPaths(prefix: string): NativePaths {
	const join = (suffix: string) => (prefix ? `${prefix}/${suffix}` : suffix);
	return {
		forStreamUp: () => join('stream/up'),
		forStreamDown: () => join('stream/down'),
		forOnSubscribe: () => join('on/subscribe'),
		forOnUnsubscribe: () => join('on/unsubscribe'),
		forOnEvent: (subscriptionId) => join(`on/${subscriptionId}`),
		forConnect: () => join('connect'),
		forKill: () => join('kill'),
		forLease: (id) => join(`lease/${id}`),
	};
}
