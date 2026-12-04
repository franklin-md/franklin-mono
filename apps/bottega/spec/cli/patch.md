# `bot-patch`: brief

It depends on `bot-scaffold`; `bot-log` depends on it. The plan of lanes is in [`../cli.md`](../cli.md), "Building this pass: the lanes".

Status: written by the agent on 2026-12-04 for the person to read. What the person said is quoted. Everything under "Proposed" is not decided.

## What it is for

A patch, and what can be done to it with no jj and no files: apply it, undo it, join two, swap two. This is the part that follows the theory of patches. It stores nothing; the log lane keeps patches and gives each its id and its branch.

## Decided

All from `../cli.md`, "The direction" and after, on 2026-12-03 unless a date is given.

- **By line.** "For now, let's just say that they conflict because they touch the same line".
- **The theory of patches.** "if we are going to be using patches, we should use the theory of patches".
- **Written here, tested against Darcs** (2026-12-04). "I think we're going to write this swap rule. We're going to test it against darks."
- **The pessimistic rule.** "let's just do the sort of pessimistic: is a conflict whenever the lines overlap." Lines that only touch conflict too, for now (2026-12-04): "if it's just like, just touches, for now, that's fine. But we should probably make a note that we can address later."
- **Coalescing.** "Patches can just get coalesced until you get one big attribution."
- **An add and then a remove.** "one of the automatic commutations you can have, is like an add and then remove when you commute it, should come out to nothing. Like the two empty patches. I think that's a fair automatic commutation, although we can maybe put it as a setting".
- **Files.** "your file operations are delete and create file patches that are unrelated and can be swapped automatically. Line patches that are ... on different files can be swapped automatically within the same file, they can be commuted if they don't conflict, and if they do conflict, it goes to the agent."
- **A swap that is not automatic is stated by the agent and kept.** "force the agent to specify what the commutation of these two would be ... for the future as well, in case you want to swap back again". Keeping it is the log's job. Checking that a stated swap is a true one is done here.

In this lane's terminal, 2026-12-04 (dictated), on the open points:

- **One hunk per patch.** "I think one hunk per patch to me makes sense."
- **Lines and files that are not text, as proposed below.** "Yes, I agree with two."
- **A patch has one attribution, and joining never mixes them.** "every single patch has attribution. You may group together patches into a combined patch of the same attribution, but you're never joining stuff together that have different attributions into one combined patch."
- **Hunks and file patches.** "hunks are the changes that are made within a file, and then more or less we have add or delete to add or remove files themselves."

## Proposed

### What a patch is

One patch is one of three things, each on one file:

```ts
type Hunk = { kind: 'hunk'; path: string; line: number; old: string[]; new: string[] };
type Create = { kind: 'create'; path: string; lines: string[] };
type Delete = { kind: 'delete'; path: string; lines: string[] };
type Patch = Hunk | Create | Delete;
```

- **A hunk is one run of lines.** At `line`, the lines `old` are replaced by the lines `new`. An insertion has no `old`; a deletion has no `new`. This is Darcs's own unit, which keeps the comparison with Darcs direct.
- **An edit that touches three places is three patches.** Each can then move in the log on its own, and a commit can take some and leave others.
- **The old lines are the check.** A hunk carries no lines of context. It applies only where its `old` lines are exactly there.
- **Create and delete carry the whole text**, so each can be undone.
- **A rename is a delete and a create**, as it is in git and jj.

### Lines

- A text is split at each newline. A text that ends with a newline has an empty last line, as in Darcs. A missing final newline is then an ordinary change, and every text comes back byte for byte.
- A carriage return stays part of its line.
- A file that is not text is one whole-file patch. It swaps with patches on other files and with nothing on its own.

### What can be done

| Operation | What it does | Rule |
| --- | --- | --- |
| apply | a text and a patch give a text | refused unless the `old` lines are exactly there |
| invert | the patch that undoes this one | |
| from texts | a text before and after give hunks | the `diff` package, which the repository already uses |
| swap | p then q gives q′ then p′, or a conflict | below |
| coalesce | p then q gives one patch, or nothing | two hunks on one file that overlap or touch become one; if what is left changes nothing, both go |
| same effect | whether two sequences make the same change to a text | used to check a swap an agent states |

The swap rule:

- **Different files:** always, and neither patch changes.
- **Two hunks on one file with at least one unchanged line between them:** they swap. Only the line number of the later one in the file moves, by the other's change in length.
- **Two hunks that overlap or touch:** a conflict.
- **q exactly undoes p:** both become nothing. This is the setting.
- **Create or delete with anything on the same file:** a conflict.

A conflict here is an answer, not an error. The log lane takes it to the agent.

### What the tests hold it to

On random texts and patches:

1. A swap keeps the result: p then q, and q′ then p′, give the same text.
2. Swapping back gives the first pair again, except where both became nothing.
3. Three patches reordered by different routes of swaps give the same patches. Without this the log's order would depend on how it was reached.
4. Coalescing keeps the result.
5. A patch and then its inverse change nothing.
6. Against Darcs: where this rule swaps, Darcs swaps and gives the same text. Where Darcs swaps and this rule does not, the two hunks touch. Recorded in `../cli.md` from Darcs 2.18.5: Darcs swaps two replacements side by side, and does not swap a pure insertion or deletion side by side with another hunk.

### Scenarios

Each becomes a test. The first eight are the cases tried in scratch repositories on 2026-12-03, there with jj doing the swapping (`../cli.md`, the tests of the eighth round and after). A name in quotes is a heading in the person's note `Version Control Scenarios.md`.

| Scenario | Expected |
| --- | --- |
| A changes one line, B another, far apart | swap |
| B rewrites the line A changed | conflict |
| A and B change neighbouring lines | conflict, for now; Darcs swaps |
| A adds five lines, B changes the third | conflict |
| A deletes two lines, B the next two | conflict |
| A adds a line, B removes it | both become nothing |
| A, then B, then A again on one line | A's two patches cannot be joined until a swap past B is stated |
| "Contested hunk, both uncommitted" (`text-[var(--x)]`, `font-bold`) | conflict; the stated swap passes the same-effect check |
| A and B change different files | swap |
| A creates a file, B changes a line in it | conflict |
| A renames a file B is editing | conflict |

### Done when

- The six properties hold on random cases, and a failing case is reported as the smallest one found.
- Every scenario above is a passing test.
- The comparison with Darcs passes.
- The repository's build, lint and tests pass. The lane adds no command to `bot`.

## Open, for the person

Points 1 and 2 of the first list were settled on 2026-12-04 and are under "Decided".

1. **The add-then-remove setting:** on by default (proposed). Codex's caution from the panel: the disk shows nothing, but A still has something it could commit. The person, 2026-12-04: "I didn't quite get the add then remove setting." To be explained again. It also has to fit "you're never joining stuff together that have different attributions".
2. **Random tests:** add `fast-check` as a development dependency of this package (proposed). It reduces a failing case to the smallest one. The other way is a generator of our own with a seed. The person, 2026-12-04: "I don't get the random test point." To be explained again.
3. **How Darcs is asked.** Proposed: through its command line in a temp folder (record p, record q, ask Darcs to take p out), with the answers checked in so the tests run without Darcs. Not tried yet. Darcs is not installed here; it needs `brew install darcs`.
4. **Lines that only touch.** They conflict for now. Allowing two replacements side by side, as Darcs does, is the note to come back to.
5. **A composite patch** (raised by the person, 2026-12-04, not settled). "you have another type of patch which is called a composite patch, which involves just a list of other patches, none of which conflict, importantly." "it's much easier to move that one patch back and forth, and to do swaps on it"; between two composite patches, "you have to basically do them a bit pairwise." Later in the same answer: "a combined patch is essentially a list of an ordered list of patches. Yeah, not entirely certain yet." The law the person expects: "if A conflicts, A in group one conflicts with B in group 2, then you know that you have to commute those 2, but that they will not conflict with anything else in either of the 2 Groups as an invariant." The agent's note (proposed): one hunk can touch two hunks of the other group (lines 5 to 10 against line 4 and line 11), so the unit to state is a group of hunks that touch, not always a pair.
6. **An existing library in place of our own patch code** (raised by the person, 2026-12-04, not settled). "we're going to redefine our patch system from scratch. To me, that doesn't really make sense. I'd prefer to use an existing theory of patches library to somehow manage and maintain this and use its invariance." "There's diffs, isn't there a diff library that we can use?" This reopens "Written here, tested against Darcs" above. The agent's note: the `diff` package (9.0.0, already in the repository) makes hunks from two texts, applies them and inverts them; it has no swap. The panel of 2026-12-03 found no ready library for the swap (`../cli.md`).
7. **Proposed by the agent, 2026-12-04, not answered yet:** joining a create or a delete with a hunk (create then hunk is a create; hunk then delete is a delete; create then delete is nothing); one normal form for a hunk (never empty, `old` and `new` share no first or last line); a stated swap is a list of patches on each side, either of which may be empty, and the same-effect check takes the starting text; a fourth kind of patch for a file that is not text, holding the old and new bytes; file modes and symlinks left out of this lane.
