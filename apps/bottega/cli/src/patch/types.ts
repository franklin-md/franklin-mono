// The patches follow Darcs's primitive patches (darcs 2.18.5,
// `Darcs.Patch.Prim.V1.Core`): a hunk, an empty file added or removed, and a
// whole-content replacement for a file that is not text. Darcs's `Move`, its
// folder patches, `TokReplace` and `ChangePref` are left out; the brief is
// apps/bottega/spec/cli/patch.md.

export type TextContent = {
	readonly kind: 'text';
	readonly text: string;
};

export type RawContent = {
	readonly kind: 'raw';
	readonly bytes: Uint8Array;
};

/** An existing file holds text or raw bytes. A missing file is `undefined`. */
export type Content = TextContent | RawContent;

/** A string passed to a patch operation is shorthand for text content. */
export type ContentInput = Content | string;

/**
 * At `line`, counted from 1 as in Darcs, the lines `old` are replaced by the
 * lines `new`. A text is split at each newline, so a text that ends with a
 * newline has an empty last line. A hunk is never empty, and `old` and `new`
 * share no first or last line.
 */
export type Hunk = {
	readonly kind: 'hunk';
	readonly path: string;
	readonly line: number;
	readonly old: readonly string[];
	readonly new: readonly string[];
};

/** Creates an empty file. A file's text arrives as a hunk after it. */
export type AddFile = {
	readonly kind: 'addfile';
	readonly path: string;
};

/** Removes an empty file. A hunk before it takes the file's text away. */
export type RmFile = {
	readonly kind: 'rmfile';
	readonly path: string;
};

/** Replaces the whole content of a file when either side is not text. */
export type Binary = {
	readonly kind: 'binary';
	readonly path: string;
	readonly old: Content;
	readonly new: Content;
};

export type Patch = Hunk | AddFile | RmFile | Binary;

export type Applied = {
	readonly applies: true;
	readonly content: Content | undefined;
};

/** The patch does not fit: its old lines or old content are not there. */
export type Refused = {
	readonly applies: false;
};

export type ApplyResult = Applied | Refused;

/** p then q became q′ then p′, with the same effect. */
export type Swapped = {
	readonly kind: 'swapped';
	readonly q: Patch;
	readonly p: Patch;
};

/** The two do not swap on their own: an agent has to state the swap. */
export type Conflict = {
	readonly kind: 'conflict';
};

export type Commuted = Swapped | Conflict;

export type PatchSettings = {
	// Two hunks side by side swap when both replace lines, as in Darcs.
	// TODO: 'conflict', the pessimistic rule where hunks that touch never swap
	// (the person, 2026-12-04, in the brief: "places where maybe that role is
	// relaxed a little bit in the future").
	readonly neighbours: 'darcs';
	// An add and then its remove are a conflict, and both patches stay.
	// TODO: 'vanish', where both become nothing (the person, 2026-12-04: "we can
	// have a vanish and keep, honestly").
	readonly addThenRemove: 'keep';
};

export type PatchClient = {
	readonly settings: PatchSettings;
	/** The patches that take one path from `before` to `after`, in order. */
	readonly diff: (
		path: string,
		before: ContentInput | undefined,
		after: ContentInput | undefined,
	) => Patch[];
	readonly apply: (
		content: ContentInput | undefined,
		patch: Patch,
	) => ApplyResult;
	/** The patch that undoes `patch`. */
	readonly invert: (patch: Patch) => Patch;
	/** Swaps p then q into q′ then p′, or says they conflict. */
	readonly commute: (p: Patch, q: Patch) => Commuted;
	/**
	 * Whether two lists of patches on one path, applied to `content`, both
	 * apply and leave the same content. Used to check a swap an agent states.
	 */
	readonly sameEffect: (
		content: ContentInput | undefined,
		a: readonly Patch[],
		b: readonly Patch[],
	) => boolean;
};
