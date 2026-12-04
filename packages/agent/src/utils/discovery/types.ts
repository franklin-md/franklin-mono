import type { AbsolutePath, Filesystem } from '@franklin/lib';

// ---------------------------------------------------------------------------
// Discovery locations
//
// Declarative descriptions of where user-defined resources (skills,
// instruction files, ...) live. A location says nothing about what is
// found there or how results combine — each feature owns that policy.
// ---------------------------------------------------------------------------

/**
 * `path` under every directory from the cwd up to the enclosing git root,
 * or under the cwd alone when the cwd is not inside a git repository.
 */
export type ProjectLocation = {
	readonly kind: 'project';
	readonly path: string;
};

/** `path` under the user's home directory. */
export type HomeLocation = {
	readonly kind: 'home';
	readonly path: string;
};

/** A fixed directory, such as a system-wide install location. */
export type AbsoluteLocation = {
	readonly kind: 'absolute';
	readonly path: AbsolutePath;
};

export type DiscoveryLocation =
	| ProjectLocation
	| HomeLocation
	| AbsoluteLocation;

export type DiscoveryLocationKind = DiscoveryLocation['kind'];

export type DiscoveryContext = {
	readonly filesystem: Filesystem;
	readonly cwd: AbsolutePath;
	readonly homeDir: AbsolutePath;
};
