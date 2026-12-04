// What the bot client returns in place of throwing (the person, 2026-12-04:
// "I'm happy with the OK value error thing"; spec/cli/harness.md).

export type Ok<T> = {
	readonly ok: true;
	readonly value: T;
};

export type Err<E> = {
	readonly ok: false;
	readonly error: E;
};

export type Result<T, E> = Ok<T> | Err<E>;
