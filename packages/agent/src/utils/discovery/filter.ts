import type { DiscoveryLocation, DiscoveryLocationKind } from './types.js';

/**
 * Keeps the locations whose kind is listed, in their original order. Without
 * `kinds`, every location is kept.
 */
export function filterLocations(
	locations: readonly DiscoveryLocation[],
	kinds?: readonly DiscoveryLocationKind[],
): DiscoveryLocation[] {
	if (kinds === undefined) return [...locations];
	return locations.filter((location) => kinds.includes(location.kind));
}
