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

Later the same day (dictated):

- **The swap rule.** "Okay, yeah, I sort of do agree with the swap rule."
- **`diff` for hunks, Darcs's rule for swaps, tested against Darcs.** "We use def to calculate hunks, hunk patches. We try to replicate Darks' rule for swaps, and we test it works against it." (The `diff` package; Darcs.) This answers the question of an existing library: no library that swaps was found, so `diff` makes, applies and inverts hunks and only the swap is written here.
- **`fast-check`.** "I like a fast check."
- **Joining patches waits.** "we maybe don't need to think so much about the complications of coalescing adjacent patches for now, and we just think about one patch is a hunk change or a file change. We should define what the set of possible patches are." So coalescing and the composite patch are not built in this lane's first pass. What follows for now (the agent's reading): a branch's patches are an ordered list, and "Coalescing keeps the result" and the scenario on joining A's two patches wait with it.

After worked examples of both trade-offs (dictated, the same day):

- **Neighbouring lines follow Darcs.** "I think the dark's rule is fine for now. It has a target for me to at least learn, and then we can think of like the places where maybe that role is relaxed a little bit in the future." So two replacements side by side swap. This replaces "lines that only touch conflict too, for now" above.
- **An add and then a remove: keep.** "we can have a vanish and keep, honestly." When A commits first: "A adds, then B removes it in the commit log. Yes, it's a bit messier, but you then don't have to check it forward in time that the change would get undone because I think that complicates our algorithm."
- **One client, one rule built, the others a to-do.** "For now, I think we just have create patch client and we only have one rule implemented, which is darks and vanish. Or actually, darks and keep, I think, is the simplest one, and you have those as like, literally, there's only one option, and then we have a to do that there is support for others in the future."
- **The client's methods.** "Patches diff is good. Patches apply is good. Inverta's good. Commute is good. Same effect is good, but I'm uncertain." The question that followed is open below: "This just works at the file level, doesn't work at creating and deleting files, right?"

On what Darcs's own patches are (the same day). Read by the agent in Darcs 2.18.5 (`Darcs.Patch.Prim.V1.Core` and `.Commute`): `Hunk line old new`; `AddFile` and `RmFile`, which create and remove an empty file and carry no text, so a new file with text is `AddFile` and then a hunk, and a deleted one is a hunk and then `RmFile`; `Binary old new`; `Move from to`; `AddDir` and `RmDir`; `TokReplace`; `ChangePref`. `AddFile`, `RmFile` or `Binary` with anything on the same file does not swap. A hunk and a `Move` swap, with the hunk's path rewritten.

- **The set of patches follows Darcs: add file, remove file, hunk, binary.** "My crate today is what I presented, but what does Darks present? That's, I think, the most important thing." Then, on the set above: "I think this looks good. We just don't do token replace and change pref. I agree with move as a to do." So a create or delete no longer carries the whole text, which replaces "Create and delete carry the whole text" under "Proposed". Until `Move` is built, a rename is a remove on one path and an add on another, each with its hunk.
- **Folders.** "How about the add and Remove directory? Is that necessary, do you think? Maybe not." The agent's answer: not needed, because jj and git keep no folders; a folder exists while a file is in it. Left out.

From the patch review on 2026-12-04, approved with “Implement”:

- **Exact undo.** “This should be an invariant that we record and test in fast-check.” If a patch applies to a file, its inverse must restore that exact file, even when the patch was recorded against another file.
- **Literal hunk text.** “1 string only.” Each side of a hunk is a single string with its line endings, anchored at the start of a one-based line. Deleting `"a\n"` fits both `"a\nb"` and `"a\n"`. Deleting the unterminated `"a"` requires a different hunk. Darcs 2.18.5 accepts the former hunk on `"a"` and rolls it back to `"a\n"`. The 300 Darcs comparison cases cover LF-terminated edits. [Darcs 2.18.5 hunk application](https://hackage.haskell.org/package/darcs-2.18.5/src/src/Darcs/Patch/Prim/V1/Apply.hs)
- **Path and byte ownership.** Patches on a file and a descendant conflict, since the file can occupy the position the descendant needs as a directory. A binary patch captures its input bytes, and each application returns independent bytes.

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

Settled on 2026-12-04 and now under "Decided": one hunk per patch; lines and files that are not text; `fast-check`; `diff` plus our own swap; Darcs's rule on neighbouring lines; "keep" on an add and then a remove; a patch client with `diff`, `apply`, `invert`, `commute` and `sameEffect`. Put off by the person: coalescing and the composite patch. The swap rule and the properties under "Proposed" are older than these answers; where they differ, "Decided" holds.

1. **Creating and deleting files in the client** is settled by the set above. What follows (the agent's reading): every method works on one path, whose state is its content or "no file"; `diff(path, before, after)` gives a list, for a new file an add and one hunk.
2. **How Darcs is asked.** Darcs 2.18.5 was installed with the person's leave (2026-12-04: "you can install darcs"). Tried by the agent the same day in a temp folder, through Darcs's command line: record a base, then p, then q; `darcs show dependencies` says whether q depends on p (no swap); when it does not, obliterating p in a clone and pulling it back gives q′ and p′ as Darcs stores them. Results: replacements far apart and side by side swap; an insertion next to a replacement, two deletions side by side, a change inside an insertion, and an add then a remove do not; an insertion above shifts the later hunk's line (6 to 4); `addfile` then a hunk on that file does not swap. All as the source says. Two limits: each question took about 2.5 seconds, so the answers are generated once by a script and checked in, and the tests read them without Darcs; and Darcs makes its own hunks from the texts, so the cases use texts whose lines are all different, with each hunk's new lines fresh, so that Darcs's hunks are exactly ours. Proposed: a few hundred random cases plus the scenarios, generated that way.
3. **A hunk's normal form** (proposed by the agent): never empty, and `old` and `new` share no first or last line. File modes and symlinks are left out of this lane.
4. **A stated swap** (proposed by the agent): a list of patches on each side, either of which may be empty; the same-effect check takes the starting state of the path.
5. **For when joining comes back:** the composite patch, in the person's words of 2026-12-04: "a list of other patches, none of which conflict, importantly"; between two of them "you have to basically do them a bit pairwise"; "a combined patch is essentially a list of an ordered list of patches. Yeah, not entirely certain yet." The agent's note: one hunk can touch two hunks of the other group (lines 5 to 10 against line 4 and line 11), so the unit to state is a group of hunks that touch, not always a pair. Also the agent's proposal to join a create or a delete with a hunk.
