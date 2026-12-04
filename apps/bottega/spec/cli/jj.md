# `bot-jj`: brief

It depends on `bot-harness`; `bot-init` depends on it, and through `bot-init` so do `bot-attribution`, `bot-commit` and `bot-sync`. The plan of lanes is in [`../cli.md`](../cli.md), "Building this pass: the lanes".

Status: written by the agent on 2026-12-04 for the person to read. Nothing is built. What the person said is quoted. Everything under "Proposed" is not decided.

## What it is for

The graph half of the bot client: reading the branches, their dependencies and the megamerge from jj, and changing them. It is the only code that runs jj.

## Decided

Said for other lanes or for the whole pass, and binding here:

- **The client is the graph plus the patch log, and tests call it** (2026-12-04, [`harness.md`](harness.md)). "The client is really about the version control system of graph plus log. The invariance should be maintained throughout." "I think client first, then the CLI can be built on top of it."
- **Tests query state** (2026-12-04). "I would prefer for tests to rely on repo state which should be queryable. It is that query language we need to think about".
- **General jj calls may come later** (2026-12-04). "you may want to have some more general jujitsu calls within the client that we can implement later."
- **Not in the client for now** (2026-12-04). "As per commit and sync, conflicts, I don't know if that makes sense to be there. Files, I also don't know if that makes sense." And: "I'm just not convinced about what state conflicted to equal mega marges. It seems a little funny."
- **The client follows the spec's commands** (2026-12-04). "Like depend should have parents and children."
- **`depend` adds and removes sets** (2026-12-03, `../cli.md`, "The command groups"). "it's bot branch depend, and then either add or remove, and in both cases, you've then put the branch and then a set of parents and children. It does a, it adds the sets in the add case and it subtracts the sets in the remove case, and if they weren't didn't exist in at the start when you remove them, I think it should say that you, it should error and say you, these don't exist, and there should be an optional force as well."
  - Agreed the same day ("Yep, I'm happy with that"): `--force` only skips the error for a dependency that was not there; adding one that is already there is an error; removing the last parent puts the branch on trunk; a cycle is refused.
- **`new` is `new` then `depend add`** (2026-12-03). "it basically should correspond to doing branch new followed, and it should literally almost be implemented as branch new the branch and then branch depend add".
- **No conflicts in the graph** (2026-12-03, invariant 3). "the invariant for the graph is that no branches conflict ... So that's the invariant: there are no conflicts in our graph". 2026-12-04: "the graph holds no conflicts, is like a really nice design."
- **Nothing is visible until the publish** (2026-12-03). "Nothing is visible until the publish. Agreed with the sort of atomicity".
- **The file format is discussed in this brief** (2026-12-04). "for the lanes that need to determine file format we discuss the particular format there (taking inspiration from the old design)".
- **Scratch repositories only; `ojj` keeps running** (2026-12-04).

## Proposed

### The client's types

```ts
// What graph() returns: plain data, read from jj on every call. Nothing is cached.
type Graph = {
	readonly trunk: string; // the trunk's bookmark, "main" in scratch
	readonly branches: readonly Branch[]; // parents before children, then by name
	readonly megamerge: Megamerge | undefined; // undefined before the first branch
};

type Branch = {
	readonly name: string;
	readonly parents: readonly string[]; // branch names, or the trunk's name
	readonly children: readonly string[];
	readonly base: Commit; // the empty commit that carries the parents
	readonly commits: readonly Commit[]; // its own, oldest first, the base left out
};

type Megamerge = Commit & {
	readonly parents: readonly string[]; // the branches nothing depends on
	readonly workingCopyOnIt: boolean; // jj's @ is its only child
};

type Commit = {
	readonly change: string; // jj's change id, the same across rewrites
	readonly description: string;
	readonly empty: boolean;
	readonly conflicted: boolean;
};

type Sets = {
	readonly parents?: readonly string[];
	readonly children?: readonly string[];
};

// Added to BotClient by this lane.
type GraphClient = {
	graph(): Promise<Result<Graph, GraphError>>;
	branch: {
		new(name: string, sets?: Sets): Promise<Result<Graph, GraphError>>;
		depend: {
			add(name: string, sets: Sets): Promise<Result<Graph, GraphError>>;
			remove(
				name: string,
				sets: Sets & { readonly force?: boolean },
			): Promise<Result<Graph, GraphError>>;
		};
	};
};

type GraphError =
	| { kind: 'branch-exists'; name: string }
	| { kind: 'unknown-branch'; names: readonly string[] }
	| { kind: 'no-sets' } // neither parents nor children given
	| { kind: 'already-depends'; pairs: readonly Edge[] }
	| { kind: 'not-a-dependency'; pairs: readonly Edge[] } // skipped by force
	| { kind: 'cycle'; path: readonly string[] }
	| { kind: 'would-conflict'; commits: readonly ConflictedCommit[] }
	| { kind: 'locked'; holder: LockHolder }
	| { kind: 'broken'; problems: readonly string[] } // the graph cannot be read as lanes
	| { kind: 'jj'; failure: JjFailure };

type Edge = { readonly parent: string; readonly child: string };
type ConflictedCommit = { readonly branch: string; readonly commit: Commit };
```

- **Every write returns the new graph**, so a test checks the return value and needs no second call.
- **`new` with no sets** puts the branch on trunk. With sets it makes the branch and then runs `depend.add`, as one operation: if the second half fails, the branch is not made.
- **A child gains a parent; nothing is replaced.** `add(x, { children: [c] })` adds `x` to `c`'s parents. A child that stood only on trunk then stands only on `x`.
- **A parent the branch already reaches through another parent** is an `already-depends` error, naming the pair. jj has no merge with one parent under another.

### How state is read

`graph()` is the query, and the language is TypeScript over the value it returns:

```ts
const graph = (await bot.branch.new('ui', { parents: ['api'] })).value;
expect(graph.branches.find((b) => b.name === 'ui')?.parents).toEqual(['api']);
expect(graph.megamerge?.parents).toEqual(['ui']);
```

That covers every test of this lane. The more general jj call is left for the lane that first needs one; its likely form is `commits(revset)` returning `Commit[]`.

### What marks a base and the megamerge (the file format)

The old design (orca-jj SPEC §4.1): a lane is a bookmark plus an empty base commit described `[orca-jj] base <name>`, whose parents are the dependencies; the megamerge is an empty merge of the leaf lanes described `[orca-jj] megamerge`; "Nothing about the graph is stored", it is read from `jj log` on every read.

Proposed: the same, unchanged, with the same two descriptions, so `bot` can read a workspace `ojj` made (`AGENTS.md`: "Do not change the format"). This lane stores nothing beside jj except the lock. `layout.json` under `.jj/orca-jj/` holds positions on the canvas and is the app's.

- The trunk is jj's own `trunk()` alias. `scratch` sets it to `main` in the repository's configuration; in a real workspace that is `bot-init`'s job.
- The megamerge is made by the first write that needs it. `bot-init` may later make it earlier with the same code.
- A graph that cannot be read as lanes (a bookmark with no base, a lane that is not a straight line, the working copy off the megamerge; orca-jj SPEC §3.6) is a `broken` error that names what is wrong. Nothing is repaired.

### No conflicts

- **It is a field, not a method.** Every commit in the graph carries `conflicted`, the megamerge too. "No conflicts in the graph" is: no commit of any branch, no base and not the megamerge is conflicted. A helper `conflictedCommits(graph)` returns the list, for tests and for `bot-commit`. It covers every commit, so a clean tip over a conflicted older commit is found (`../cli.md`, the case of `wrqxnpqp` and `vowqmpuo`).
- **Calls that refuse.** `branch.new`, `depend.add` and `depend.remove` each run jj, read the graph, and if any commit is conflicted they undo the whole operation and return `would-conflict` with the commits and their branches. So the graph a caller can see never holds a conflict made by this lane.
- **Neighbouring lines.** jj conflicts on lines that only touch, where Darcs swaps them. For this lane that only means a `depend` can be refused where the patches would have swapped. What `bot-commit` does about it is for its brief.
- **Not covered here:** the person's rule that `depend` rejects "anything that would somehow break attribution". That needs the log. This lane refuses on conflicts in commits only; the check against the log is added by the lane that has both.

### Publish at once, or undo

The trial of 2026-12-03 failed because jj recorded an edit of the working copy while the staged operations waited. Proposed, to try first in a scratch test on this lane:

1. **jj never reads or writes the files on disk for `bot`.** Every jj call of the client passes `--ignore-working-copy`. Uncommitted work is the log's, not jj's, so jj has nothing to record in between.
2. **Undo is `jj op restore`** to the operation noted before the write, under the lock. With 1, no one else's operation can lie in between.
3. **The test** repeats the trial: change the graph, edit a file on disk in the middle, undo or finish, and check that the edit is still on disk, no commit is divergent and the graph is whole.

If 1 does not hold up (a person's plain `jj` call still records the disk), the fallback is the panel's staging (`--at-op`, `--no-integrate-operation`, `jj op integrate`). Operations that span several calls of a REPL, where conflicts exist for a while out of sight, are `bot-commit`'s to stage; this lane gives it the tested building block.

### The lock

The old design (orca-jj SPEC §3.5): `.jj/orca-jj/lock`, a folder, since making a folder works or fails whole; a lock older than five minutes or whose process is gone is taken over.

Proposed: this lane owns the one lock for writes to the graph, of the same kind, in `bot`'s own folder (the log's brief suggests `.jj/bottega/`; where it is belongs to `bot-init`). It holds the process id, the time and what the holder is doing. Each write of this lane takes it for one call and returns `locked` if it is held. `bot-commit` holds the same lock across its steps and adds the lease by inactivity there. Reads take no lock.

### Patches

This lane needs no patch code and no dependency on `bot-patch`. "Puts a patch on a head and rebases" splits in two: applying a patch to a text is `bot-patch`'s and needs no jj; putting new file texts on a branch's head as a commit and rebasing what is above is jj's. Proposed: this lane builds the second half only when its own tests need commits on branches, as a client call that takes file texts, not patches:

```ts
// On BotClient['branch']. A new commit on the branch's head; everything above is rebased.
// Refuses with 'would-conflict', like depend.
put(name: string, change: {
	readonly message: string;
	readonly files: Readonly<Record<string, string | null>>; // null removes the file
}): Promise<Result<Graph, GraphError>>;
```

`bot-commit` then reads the head's text, applies the patch and calls `put`. The tests of refusal need it: a `depend` can only conflict when branches have commits.

### `runJj` and commands

- `runJj` stays the one function that starts jj. `src/jj/` grows around it: a read that adds `--ignore-working-copy` and parses jj's output from a template, and the writes. After this lane, only `src/jj/`, `scratch` and the requirements check call `runJj`.
- Commands: `bot branch new` and `bot branch depend add|remove`, as a `branch` subsystem that calls the client and prints what it did ("the CLI should communicate exactly that behavior"). No `bot graph` yet: the person is "not quite sure what bot graph does".

### Done when

- `graph()`, `branch.new`, `depend.add`, `depend.remove` and `put` exist on the client, with the types above.
- Tests, on `scratch` with real jj, checking returned values only: a branch on trunk; with parents; with children; two parents; add and remove of each set; every error kind; removing the last parent lands on trunk; a cycle is refused; the megamerge's parents are the leaves after every write.
- A `depend` that would conflict returns `would-conflict` and the graph read afterwards equals the graph before. The same with a conflict in an older commit under a clean tip.
- The publish-or-undo test above passes, or the brief records what failed.
- A second writer gets `locked`; a lock whose process is gone is taken over.
- `bot branch new` and `bot branch depend` run against a scratch repository.
- The package builds, lints and its tests pass. No new dependency.

## Open, for the person

1. **The methods.** Proposed: `graph()`, `branch.new`, `branch.depend.add`, `branch.depend.remove`, each returning the new graph. The alternative is writes that return only what changed.
2. **The query.** Proposed: `graph()` returns the whole graph as plain data and tests use TypeScript on it. The alternative is a `commits(revset)` call now.
3. **Conflicts.** Proposed: a `conflicted` field on every commit and a helper that lists them, no client method. The alternative is `client.conflicts()`, which the person doubted.
4. **The marks.** Proposed: `ojj`'s two descriptions unchanged and nothing stored beside jj. The alternative is marks of `bot`'s own, which `ojj` could not read.
5. **Publish or undo.** Proposed: this lane tests "jj never touches the disk, undo by `jj op restore` under the lock" in scratch; staging across a REPL is `bot-commit`'s. The alternative is to leave all of it to `bot-commit`.
6. **The lock.** Proposed: one lock, this lane's, taken per call; `bot-commit` holds it longer. The alternative is a commit lock of its own beside a graph lock.
7. **Patches.** Proposed: no dependency on `bot-patch`; a `put` call that takes file texts. It puts files into the client, which the person doubted. The alternative is a dependency on `bot-patch`, which the person would have to add.
8. **Commands.** Proposed: `bot branch new` and `bot branch depend` on this lane. The alternative is no command here and a later lane for the branch group.
