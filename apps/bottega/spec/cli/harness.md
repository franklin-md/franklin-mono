# `bot-harness`: brief

It depends on `bot-scaffold`; `bot-jj` depends on it, and through `bot-jj` so do `bot-init`, `bot-attribution`, `bot-commit` and `bot-sync`. The plan of lanes is in [`../cli.md`](../cli.md), "Building this pass: the lanes".

Status: written by the agent on 2026-12-04 for the person to read. What the person said is quoted. Everything under "Proposed" is not decided. No code is written yet.

## What it is for

The tests of version control code. A test gets a small real repository in a temp folder, makes real edits and real commits in it, and checks the invariants of the design. This is the first pass: it holds what can be checked with jj alone, and the lanes that build the log and commit add their own checks to it.

## Decided

All from [`../cli.md`](../cli.md), dictated by the person on 2026-12-04.

- **There is a harness, and what it covers.** "We need some kind of test harness for version control code, which means for both like the patch system and then like JJ plus graph system, and then yeah, plus log system."
- **Two ways it could work.** It should allow "very small tests that are mocks that use the same logic as JJ"; or "the test harness sets up like some empty folder somewhere with JJ installed, and then ... you do drive it as you would expect, and that there is commands within the test harness for adding files and setting everything up." Which of the two is open point 1.
- **Every scenario becomes a test.** "we basically want to have like every single one of the scenarios that we're discussing that I've noted be expressed as test cases with specific behavior within this."
- **Scratch repositories only, simple, in temp.** "I totally agree for one. It's just Scratch repositories"; when testing, "just set up a really simple configuration of what this really simple repository would look like, and then you write it all to temp".
- **Its own lane, a first pass, with real changes.** "it's fair to have bot harnesses separate to it, where the idea is that you make actual changes, and then those should be picked up for real. It'll be like sort of the first harness pass because ... the test harness presumably wants to make some assertions that are very specific to this design. For example what is the end state".
- **What it asserts.** "You'd, you would want basically to test a lot of the invariance that we have. Like one invariant is No conflicts. Another invariant is that applying everything in the log to the mega merge gives you the current working directory state minus any ignores, and then also the commit role [rule], but we have to do that later."
- **`ojj` keeps running.** "the expectation is that while we're working on this, OJJ should continue to run". So the harness never runs jj in this repository, only in its own temp folders.
- **The invariants it has to check** are the three of "The direction" (2026-12-03): committing leaves the megamerge plus the log as it was; the committed patch leaves the log and the megamerge reads as the patch's result; "there are no conflicts in our graph".

In this lane's terminal, 2026-12-04 (dictated):

- **Real jj.** "Yeah, I would want the real JJ". This settles open point 1. The person then asked to discuss "the shape of this harness, how it relates to the work done in the patch, the API", starting from a page the agent made: <https://claude.ai/artifact/6QsP4C5uMxykMydU65YhBL> ("Bot harness shape", private to the person). The page adds open points 8 to 11 below.
- **The patch code tests itself; the harness tests what needs jj.** A comment on the page's section of that title: "Yes". The section ends with the agent's pick that `bot-harness` depends on `bot-patch` (open point 8). The agent reads the comment as agreement with the section; whether it also asks for the dependency to be set is put to the person.
- **Tests use a bot client, and the CLI is built on it.** A comment on `repo.commitOn`: "I actually think the trick should be "we create a bot client and all tests should use that client and then inspect return values, cli is further built off of that library code. Ideally the client uses maybe either effects or monadic optional, and we just iron out what the client is. Doing scratch basically creates a temp directory with a client centered there".
- **Tests query repo state, not formatted text.** A comment on `repo.render()`: "Im worried that this will create tests that are fragile and depdennt on a particular formatting. I would prefer for tests to rely on repo state which should be queryable. It is that query language we need to think about".
- **Too verbose.** "Ok I added comments but I dont feel like we are there yet, your artefacts are very very verbose". The page was rewritten the same day as a short plan around the client and the query: the same link. Points 3, 4, 10 and 11 below are replaced by it; its choices (return values, the query, who builds the client's writes) are open there.

The same day, after the short page (dictated):

- **`scratch` stays, and later behaves as `bot init`.** "Yeah, Scratch is fine. I think in the future, Scratch should probably do something like bot in it [`bot init`] workspace should behave exactly like that."
- **Not a list of conflicted names with "megamerge" in it.** "I'm just not convinced about what state conflicted to equal mega marges. It seems a little funny." The page now checks what `commit` answers, and that `conflicts()` is empty.
- **The client is a narrow version control system: jj plus the patch log.** "we'd actually think more of the bot client as just this like quite narrow version control system. Alter [auto] attribution doesn't happen yet here. It's all manual attribution, and that auto attribution happens through the bot client. So the i.e., the system is just like this version control system of Jujitsu plus the patch log idea. And that's all that this client maintains, and I feel like that can cover quite a bit of the syntax that the CLI will then implement."
- **Client and subsystems: asked, leaning one way.** "I'm just wondering exactly like the subsystem idea in the CLI, and if somehow the two should track each other, or does it make more sense that the CLI's subsystems can use the bot client?" Proposed by the agent: the subsystems use the client, and the two do not track each other.

Not said by the person: the plan's line "the harness grows with the lanes. Its first pass asserts what needs only jj" is the agent's proposal. The person answered the plan as a whole ("I think that makes sense"), not this line.

## Proposed

### What it is

One function, `createScratchRepository`, which makes a repository in a new temp folder and returns an object to drive it. Everything it does, it does by running the real `jj` command in that folder.

- **The simple configuration.**
  - `jj git init` in a fresh folder under the system's temp folder.
  - jj reads no configuration of the person's: the harness points jj at a configuration file of its own with a fixed user name and email, and no colour.
  - One trunk bookmark, `main`, with the files the test names.
  - The folder is removed when the test ends.
- **The graph**, in the plainest shape that holds the design, as `docs/trials/lib.sh` did by hand:
  - each branch is a bookmark on an empty commit whose parents are the branches it depends on;
  - the megamerge is one empty merge of the branches nothing depends on;
  - the working copy is an empty commit on the megamerge.
  - The harness puts no marks of its own on these commits. The marks are a file format, and that belongs to the brief of `bot-jj`.
- **What a test can do.**

| Call | What it does |
| --- | --- |
| `createScratchRepository({ files, branches })` | the trunk's files, and the branches with what each depends on |
| `repo.write(path, text)`, `repo.remove(path)`, `repo.read(path)` | a real edit on disk, left uncommitted |
| `repo.commit(branch, changes)` | a real commit on a branch's head; jj rebases everything above, the megamerge included |
| `repo.branch(name, { on })` | a new branch after the start |
| `repo.jj(...args)` | any other jj command, for the test that needs one |
| `repo.megamerge()` | the megamerge's files, as path and text |
| `repo.disk()` | the files on disk that jj does not ignore, as path and text |
| `repo.conflicts()` | the conflicted commits, each with the branch it is on |
| `repo.context()` | a context for running `bot` in this folder, in the test's own process (`run` from `bot-scaffold`) |

- **The checks of the first pass**, each a function that fails with a message naming the commit or the file and line:
  1. **No conflicts.** No commit from the trunk to the megamerge is conflicted.
  2. **Nothing pending.** When no edit is uncommitted, `repo.disk()` equals `repo.megamerge()`.
- **What the first pass leaves ready for the log's check.** The person's second invariant has three parts: the megamerge, the log, the disk minus ignored files. The harness gives the first and the third (`repo.megamerge()`, `repo.disk()`), with ignored files left out by jj's own rules. `bot-log` adds the check that joins them: apply the log to the megamerge's files and compare with the disk's.
- **A check is a plain function that throws.** The harness does not import Vitest, so it can live in `src/` and the build does not pull a test library into `bot`.

### Where the code is, and what later lanes get

`apps/bottega/cli/src/harness/`, one small file per operation, with `types.ts` for the repository's type. It is not a subsystem and adds no command to `bot`. Its tests are in `src/harness/__tests__/`. Later lanes import it from their own tests:

| Lane | What it gets | What it adds |
| --- | --- | --- |
| `bot-jj` | a real graph to read and rewrite; `repo.conflicts()` to compare its own answers with | its own marks on the commits, if its brief wants them |
| `bot-init` | an empty scratch repository to run `bot init` in | graphs made by `bot`'s own commands (open point 3) |
| `bot-log` | `repo.megamerge()` and `repo.disk()` | the check "megamerge plus log equals disk" |
| `bot-attribution` | real edits on disk | an edit made as an agent, which calls the hook handler as a harness would |
| `bot-commit` | all of the above | the commit rule: disk unchanged by a commit; the megamerge reads as the patch's result |

### What it sets up itself, and what waits

- **With plain jj, now:** the folder, the trunk, branches and their dependencies, commits on a branch, the megamerge, edits on disk, reading conflicts and files.
- **Waits for `bot`'s own commands:**
  - the workspace's record (`bot init`);
  - the marks on base and megamerge commits (`bot-jj`);
  - the log and who made an edit (`bot-log`, `bot-attribution`);
  - commit and sync.
- So in this pass an edit on disk belongs to no branch. A scenario that says "A's uncommitted hunk" cannot be written in full until `bot-attribution`.

### How a scenario is written down

One scenario is one Vitest test. Its name is the heading in the person's note, or the row of the case in `cli.md`. The body reads in three parts: the graph, what happens, what must hold.

```ts
// Version Control Scenarios.md, "A and B conflict"
it('A and B conflict', () => {
	const repo = createScratchRepository({
		files: { 'f.txt': 'a\nb\nc\n' },
		branches: { A: { on: ['main'] }, B: { on: ['main'] } },
	});

	repo.commit('A', { 'f.txt': 'a\nB by A\nc\n' });
	repo.commit('B', { 'f.txt': 'a\nB by B\nc\n' });

	expect(repo.conflicts()).toEqual([{ commit: 'megamerge' }]);
});
```

- **The list of scenarios lives in the tests.** Every scenario that cannot be written yet is an `it.todo` with the same name, in a file named after its source. The test run then shows how many are written and how many wait, and a later lane turns a todo into a test.
- **Sources, and what can be written when** (the agent's reading):

| Source | Scenarios | First lane that can write them |
| --- | --- | --- |
| The note, "Hypothetical cases" | Hunk to A, conflicting with C; A and B conflict; A lands; A squash-lands; Fan-out then fan-in | the committed half with jj alone, here; the uncommitted hunk in `bot-commit`; landing after this pass |
| The note, "Semantic Conflicts" and "To do" | Signature change and a new call site; three unwritten cases | no lane of this pass |
| The note, "Agent workflows" | Orthogonal refactor across branches; Contested hunk, both uncommitted; Contested hunk, other side committed; Multiple agents on the same branch | `bot-attribution` and `bot-commit` |
| `cli.md`, the tables under each "Tested" heading (2026-12-03) | the nine rows of pending steps; the dependency rows; X with two children and a parallel branch; Codex's counter-example; the random cases | `bot-commit`, except what is only about jj, which is `bot-jj` |
| `cli.md`, sync | a chain of pending patches on a changed trunk | `bot-sync` |

- The trials stored each pending step as a small jj commit. That was a way to try the idea by hand, not the design, so those rows are rewritten against the log when `bot-commit` takes them, with the same expected result.

### Done when

- A scratch repository is made and removed, and jj in it reads nothing of the person's configuration.
- The running example of the note (main; A, B, E; C on A and B; D on C; the megamerge on D and E) is built in one call, has no conflicts, and its disk equals its megamerge.
- A real edit shows as the one difference between `repo.disk()` and `repo.megamerge()`; an ignored file shows in neither.
- "A and B conflict" is a passing test: independent, the conflict is reported with its commit; with B made to depend on A and resolved, there is none.
- A commit on a branch with dependents rebases them, and the disk follows.
- Every scenario in the table above is in the tests, written or as a todo.
- The time to make a repository with five branches is recorded in the package's README.
- The repository's build, lint and tests pass. The lane adds no command to `bot` and no dependency.

## Open, for the person

1. **Real jj, or an imitation.** Settled on 2026-12-04: real jj (see "Decided"). Measured by the agent the same day, jj 0.47.1 in a temp folder: the note's running example takes 0.55 s to build (16 jj commands), one commit on a branch and one edit on disk 0.25 s, reading conflicts, megamerge and disk 0.04 s.
2. **What the first pass asserts.** Proposed: no conflicts, and "disk equals megamerge when nothing is pending"; the log's check comes with `bot-log` and the commit rule with `bot-commit`, each added to this harness by that lane. The alternative is to hold the harness back until the log exists.
3. **Who draws the graph.** Proposed: the harness draws it with plain jj now, in the plain shape above, and switches to `bot`'s own commands for setting up a scenario once `bot-init` has them; the plain-jj way stays for the tests of `bot-jj` itself. The alternative is to wait for `bot-jj`, which leaves `bot-jj` with nothing to test against.
4. **Who runs jj.** The plan says `bot-jj` is "the only code that runs jj", but the harness comes first and has to run it. Proposed: the harness has one small function that runs jj, and the brief of `bot-jj` says whether that function moves into `bot-jj` and the harness uses it from there. The alternative is to swap the two lanes' order.
5. **Where the list of scenarios lives.** Proposed: in the tests, as `it.todo` until written. The alternative is a table in this brief that is ticked off by hand, which can fall behind the tests.
6. **A machine without jj.** Proposed: the harness's tests are skipped with one clear line when `jj` is not found, and fail if it is older than 0.47.1, the version the trials ran on. The alternative is to fail, which breaks the repository's test run anywhere jj is not installed, such as CI.
7. **Expected results for the note's scenarios.** The note states them for Logit's tip merge, not for this design. Proposed: each stays a todo until the lane that owns it states the expected result in its brief and the person agrees. The harness lane writes only "A and B conflict" and the committed half of the running example.
8. **The harness depends on `bot-patch`.** Proposed: yes. Then the harness reads files as the patch lane's `Content`, an edit made through the harness returns its patches from `diff`, and `bot-jj`, which "puts a patch on a head and rebases", can see the patch code; as the lanes are wired today it cannot. The alternative is no dependency: the harness hands out bytes, and patch and harness first meet at `bot-attribution`. Changing the dependency is the person's to do or to ask for.
9. **jj as a second check of the swap rule.** Proposed: where `commute` says two patches swap, check that jj moves one commit under the other with no conflict and the same files; the known disagreement is lines side by side, which Darcs swaps and jj marks as a conflict. In this lane if 8 is yes, run live, 30 random cases by default (about 0.35 s a case). The alternative is to leave it to `bot-commit`.
10. **The shape of the API.** Proposed: an object to set up and act (`scratch`, `commitOn`, `write`, `line`, `megamerge`, `disk`, `conflicts`, `render`, `jj`); the checks as separate functions, one per file, so later lanes add theirs as new files; expected results also as a plain-text render of the graph compared inline; synchronous calls. `commitOn` makes a commit through plain jj to set the scene and is not `bot commit`. The alternative is scenarios as data (`{ graph, steps, expect }`) run by one runner.
11. **When the invariants are checked.** Proposed: at the end of every test, automatically; a test that ends with a conflict on purpose names the commits. The alternative is that each test calls the checks itself.
