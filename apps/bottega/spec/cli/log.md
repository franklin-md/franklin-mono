# `bot-log`: brief

It depends on `bot-patch`; `bot-attribution` depends on it. The plan of lanes is in [`../cli.md`](../cli.md), "Building this pass: the lanes".

Status: written by the agent on 2026-12-04 for the person to read. What the person said is quoted. Everything under "Proposed" is not decided. No code is written yet.

## What it is for

The patch log: the ordered list of uncommitted patches, each with its branch. Uncommitted work is the megamerge plus this log. The lane keeps the log on disk, adds to it, reorders it for a commit, and keeps the swaps an agent states. It runs no jj and decides nothing about which agent is on which branch.

## Decided

From [`../cli.md`](../cli.md), "The direction", on 2026-12-03 unless a date is given.

- **Priorities.** "What's important is correctness, concurrent safety; the throughput can come later."
- **The log.** Uncommitted work is the megamerge plus an ordered log of patches, each with its branch. "we've basically solved the attribution problem with this log."
- **Invariant 1.** "when you commit attribute hunks, attributed hunks to a branch, the resulting state. Of the mega merge plus the resulting log should be exactly the same as prior to the commit. This is an invariant that must always hold in whatever form the log takes".
- **A fixed set of patches.** "all of the patches on that branch, as viewed as a snapshot at the time of commit, i.e., you have like Patch IDs or patch timestamps".
- **To the start of the log.** "Commuting, and where a commutation is automatic, good. Where it's not automatic, asking the agent to resolve it." How an agent resolved it is kept, "to allow for ... ambiguous commutations to become less ambiguous in the future".
- **A stated swap is kept** ([`patch.md`](patch.md)). "force the agent to specify what the commutation of these two would be ... for the future as well, in case you want to swap back again".
- **A conflict in the log needs no dependency.** "if patches conflict, that is okay in the log, and you can just figure out what the swap should be, that's fine." "We're in the land of the log, not the land of the branches."
- **Edits are not blocked by a commit.** "the nice part of our log rule is that it actually allows for patches to keep on being added so it doesn't block writes that are happening on desk."
- **An aborted commit keeps the log's order and the stated swaps** (2026-12-04). "If you do a partial reorder and then you abort the commit, it actually should leave, I think, the order changed within the log, and it should save how the commutations ... have been addressed".
- **Patches with no branch are put aside.** "the question of patches of no branch is just a different category of problem we're solving. We're putting that to the side."
- **The file format is discussed here** (2026-12-04). "for the lanes that need to determine file format we discuss the particular format there (taking inspiration from the old design)".
- **What the harness asserts** (2026-12-04). "applying everything in the log to the mega merge gives you the current working directory state minus any ignores".

From [`patch.md`](patch.md), 2026-12-04, and binding here:

- **One attribution per patch.** "every single patch has attribution ... you're never joining stuff together that have different attributions into one combined patch."
- **Joining patches waits.** "we maybe don't need to think so much about the complications of coalescing adjacent patches for now". So this log appends and reorders, and does not coalesce.
- **An add and then a remove are both kept.** "A adds, then B removes it in the commit log."

## Proposed

### A log entry

```ts
type Entry = {
	id: string; // 'p1', 'p2', …: given when it is added, never used again
	branch: string; // the one attribution
	agent?: string; // who made the edit, as a record only
	at: number; // when it was added, for people to read
	patch: Patch; // one hunk, addfile, rmfile or binary (bot-patch)
};
```

- **The id is a counter, not a time.** Two edits can share a millisecond and a clock can go back. The time is kept beside it.
- **An entry keeps its id when a swap moves it**, though its line number may change. A commit's fixed set is a list of ids.
- **A stated swap can turn one entry into none or several.** Those get new ids, and the operation says which ids replaced which, so the fixed set follows.
- **The branch is what a commit reads.** The agent is stored but nothing in this lane uses it. Whether an agent's patches follow it to another branch is left to `bot-attribution` (`../cli.md`, "Open, for this discussion", 2).

### What can be done

The log is made over three things it is given: a place to keep its files, the patch client, and a way to read one file of the megamerge. In tests the megamerge is a plain map from path to text.

| Operation | What it does |
| --- | --- |
| append | Under the log's lock: work out the path's text now (megamerge plus log), take the new text, make the patches with the patch client's `diff`, add them at the end with the branch. |
| entries | The log in order; the ids of one branch as they are now (the snapshot a commit fixes). |
| replay | Apply the whole log to a set of file texts. Gives the texts, or the first entry that does not fit. |
| bring to start | Move a fixed set of ids to the start, keeping their own order. Stops at a swap that is not automatic. |
| state a swap | Take the agent's answer for the swap it stopped at, check it, keep it, apply it. |
| take from the start | Remove entries that are the first of the log, once the megamerge holds them. Refused if they are not first. |

- **Append takes a text, not patches.** The patch is made inside the lock against what the log already holds, so every entry fits on the one before it, even when two hooks run at once. `bot-attribution` decides what the new text is (the agent's own edit laid on the log's text, as orca-jj SPEC §6.2.1 replays a tool call).
- **Bring to start** moves each chosen entry back past the entries before it that are not chosen, one swap at a time, with the patch client's `commute`.
  - Each swap is saved as it is made. Each one keeps invariant 1.
  - Where `commute` answers "conflict", a kept swap for the same two patches is used if there is one. If not, it stops and answers with the two entries and the path's text before them.
  - The lock is held for each swap, never while an agent thinks. Edits added meanwhile go to the end and are not in the fixed set.
- **A stated swap** is, for "p then q": the patches that go first (q's branch) and the patches that go after (p's branch). Either list may be empty.
  - Checked with the patch client's `sameEffect` on the path's text before p. A swap that fails is refused and nothing changes.
  - Refused as stale if the two entries are no longer side by side as they were asked.
  - Kept by content, not by id: the path, both patches' old and new lines, and how far apart they are. The swap back is kept with it.
  - Before a kept swap is used again it is checked again with `sameEffect`. If it no longer fits, the agent is asked.
- **An aborted commit** needs no operation. The swaps made stay made, the stated swaps stay kept, and bring to start run again goes on from there and asks nothing twice.

### The file format

The old design, for comparison (orca-jj SPEC §3.4, §3.5, §6.2.2; the files under `.jj/orca-jj/`):

- `owners/<sha1 of path>.json`: one file per changed file, with the file's text as last seen and its regions, each with the megamerge lines it replaced and the agents that changed it.
- It is a picture of now: which lines differ, and whose. It has no order. Two writers on the same lines are "contested", and who wrote what is lost.
- Written whole under `owners-lock/`, a lock of its own, so recording an edit never waits for a commit or a sync. The lock is a folder: making a folder either works or fails, never half.
- Every file carries a `version`. Everything is inside `.jj`, so jj never snapshots it and git never sees it.

What is taken from it: a lock of its own, as a folder; whole files written by "write a temporary file, then rename", so a reader sees the old file or the new one and never half; a `version`; a place inside `.jj`. What is new: the order.

Proposed:

```
<the workspace's folder for bot>/log/
  log.json     { "version": 1, "next": 4, "entries": [ … ] }
  swaps.json   { "version": 1, "swaps": [ … ] }
  lock/        present while one process changes either file
```

- **One file holds the whole log, in order.** An entry is stored as the type above. A file that is not text has its bytes in base64.
- **Every change is: take the lock, read, change, write a temporary file, rename, release.** Append is one such step. A commit's reordering is many short ones. So the hook and a commit never write at once, and neither waits long.
- **Reading takes no lock.**
- **A holder that died is replaced.** The lock names its process and its time. A lock whose process is gone, or that is older than a few seconds, is taken over.
- **Cost, accepted for now:** every append rewrites the whole log and reads the megamerge's file. The person's order is correctness first.
- **Where the folder is** belongs to `bot-init` ("the workspace's own record"). Suggested: `.jj/bottega/`, beside `.jj/orca-jj/` and not inside it.

**SPEC.md, decision 7** says `bot` reads and writes `ojj`'s on-disk format. The log is state that format does not have, and it stands where `owners/` stands: `ojj` reads who owns an uncommitted line from `owners/`, `bot` reads it from the log. This lane writes nothing under `.jj/orca-jj/` and changes none of its files. But a workspace where both tools record edits would have two answers. That is the point decision 7 names, where "we get rid of the old design", and it is the person's to call. It does not arise in this pass: `bot` runs in scratch folders only.

### Nothing from Franklin

Proposed: no import. `@franklin/lib`'s filesystem interface has no rename and no "make this folder only if it is not there", and the lock and the safe write need both. Using it means changing a shared package from this lane, and loading it on every hook call. In its place: a small store type of this lane's own with two versions, one on real files and one in memory. The in-memory one lives in `src/` and is exported, by the repository's rule, so later lanes test with it.

### How invariant 1 is tested with no jj

The megamerge is a map from path to text. The disk is what replay gives.

On random cases (`fast-check`): random files, random edits by several branches appended in turn, then a random branch brought to the start, with a stand-in for the agent that answers each conflict with a swap that passes the check.

1. After every single swap, replay gives the same texts as before. This is invariant 1.
2. The fixed set ends first, in its own order. The other entries keep their order.
3. An edit appended between two swaps ends last and is not in the fixed set.
4. Stopped half way and started again, it reaches the same log and asks no question twice.
5. Taking the fixed set off the start, and applying it to the map, leaves a log that replays to the same texts.
6. A stated swap that changes the result is refused.

On real files: several processes append while one reorders. At the end no entry is lost, none is doubled, and replay gives the expected texts.

### The harness's check

"megamerge plus everything in the log equals the working directory minus ignored files" needs the harness (`repo.megamerge()`, `repo.disk()`) and the log. This lane depends on `bot-patch` and not on `bot-harness`.

Proposed: this lane ships the check as a plain function over two sets of file texts and a log. It throws with the path and the first line that differs, and imports no jj and no Vitest. `bot-attribution`, which has both lanes, calls it with the harness's two readings. No dependency changes.

### Commands

Proposed: this lane adds no command to `bot`. Showing the log needs a workspace and a megamerge, which come with `bot-init` and `bot-jj`; `bot hunks` and `bot commit` are the attribution group's.

### Scenarios

Each becomes a test. A and B are branches; the megamerge is one file of ten lines unless said.

| Scenario | Expected |
| --- | --- |
| A changes line 2, B line 8, then A is brought to the start | already first; nothing moves |
| B changes line 8, A line 2, A brought to the start | automatic swap; replay unchanged |
| B adds three lines at the top, A changes line 8, A brought to the start | automatic; A's patch now says line 5 |
| B rewrites a line, A rewrites it again, A brought to the start | stops; names both entries |
| The same, then a swap is stated that passes the check | A is first; the swap is kept; replay unchanged |
| The same, with a stated swap that changes the result | refused; the log is as it was |
| The same, aborted after the stated swap, then B brought to the start | the swap back is found kept; no question |
| A, then B, then A again on one line; A brought to the start | A's first patch is already first; one question, for A's second past B |
| A adds a line, B removes it; B brought to the start | stops (an add and then a remove are kept) |
| A and B on different files, in any order | always automatic |
| A new edit arrives while the commit waits on a question | it is last; the fixed set does not grow |
| A's set is first and is taken off | the log holds only the rest; replay over the new megamerge is unchanged |
| Take from the start, of entries that are not first | refused |
| Two appends at the same moment from two processes | both are in the log, each fits on the one before |
| A process dies holding the lock | the next writer takes it over; the file is whole |

### Done when

- Every scenario above is a passing test.
- The six properties hold on random cases, and the test with several processes passes.
- The check "megamerge plus log equals disk" is exported for `bot-attribution`, with a test over plain maps.
- The in-memory store is exported from `src/`.
- The package's README says what the log is, its files and how to add to it.
- The repository's build, lint and tests pass. The lane adds no command and no dependency.

## Open, for the person

1. **The id.** Proposed: a counter (`p1`, `p2`, …) with the time stored beside it. The alternative is the time as the id.
2. **What append takes.** Proposed: the path's new text, with the patch made inside the lock. The alternative is ready-made patches, which can be out of date if another edit landed in between.
3. **One file or one per path.** Proposed: one `log.json` for the whole log. The alternative follows the old `owners/<sha1>.json`: one ordered list per file, which is sound because patches on different files always swap, and makes an append cheaper. But "one ordered log" is then no longer what is on disk, and a future move patch touches two files.
4. **Decision 7.** Proposed: the log is new state in a folder of `bot`'s own, and nothing under `.jj/orca-jj/` is touched; when `bot` and `ojj` may not both run is decided at the move, not now.
5. **Franklin.** Proposed: nothing imported, a small store of this lane's own. The alternative is adding rename and an exclusive folder to `@franklin/lib`'s filesystem.
6. **The harness's check.** Proposed: this lane exports the check as a plain function and `bot-attribution` joins it to the harness. The alternative is making `bot-log` depend on `bot-harness`, which changes the plan and makes this lane wait for the harness.
7. **Commands.** Proposed: none. The alternative is a hidden command that prints a log, for trying things in scratch folders.
8. **The branch on an entry.** Proposed: always set, since patches with no branch are put aside. But the harness's check needs every edit on disk to be in the log, so an edit nobody recorded will need an entry of some kind. Proposed: leave that to `bot-attribution`'s brief.
9. **How long a stated swap is kept.** Proposed: for good, for now. The alternative is dropping it once neither patch is in the log.
