# `bot-harness`: brief

It depends on `main`; it depended on `bot-scaffold` until that landed as #342. `bot-jj` and `bot-log` depend on it, and through them so do `bot-init`, `bot-attribution`, `bot-commit` and `bot-sync`. The plan of lanes is in [`../cli.md`](../cli.md), "Building this pass: the lanes".

Status: discussed with the person on 2026-12-04, and built the same day on lane `bot-harness`. What the person said is quoted.

## What it is for

The starting point for testing version control code: `scratch`, which makes a repository in a temp folder with a bot client in it; the `Result` type the client returns; and the client's first type. Tests call the client and check what it returns. The client is the graph plus the patch log, and it grows lane by lane.

## Decided

From [`../cli.md`](../cli.md), dictated by the person on 2026-12-04:

- **There is a harness, and what it covers.** "We need some kind of test harness for version control code, which means for both like the patch system and then like JJ plus graph system, and then yeah, plus log system."
- **Every scenario becomes a test.** "we basically want to have like every single one of the scenarios that we're discussing that I've noted be expressed as test cases with specific behavior within this."
- **Scratch repositories only, simple, in temp.** "I totally agree for one. It's just Scratch repositories"; when testing, "just set up a really simple configuration of what this really simple repository would look like, and then you write it all to temp".
- **Its own lane, a first pass, with real changes.** "it's fair to have bot harnesses separate to it, where the idea is that you make actual changes, and then those should be picked up for real. It'll be like sort of the first harness pass because ... the test harness presumably wants to make some assertions that are very specific to this design. For example what is the end state".
- **What it asserts.** "You'd, you would want basically to test a lot of the invariance that we have. Like one invariant is No conflicts. Another invariant is that applying everything in the log to the mega merge gives you the current working directory state minus any ignores, and then also the commit role [rule], but we have to do that later."
- **`ojj` keeps running.** "the expectation is that while we're working on this, OJJ should continue to run". So the harness runs jj only in its own temp folders.

In this lane's terminal and on the discussion page, 2026-12-04. The page is <https://claude.ai/artifact/6QsP4C5uMxykMydU65YhBL> ("Bot harness shape", private to the person); it went through three versions that day.

- **Real jj.** "Yeah, I would want the real JJ". Not "very small tests that are mocks that use the same logic as JJ", the other way the person had named.
- **The patch code tests itself; the harness tests what needs jj.** A comment on the page's section of that title: "Yes".
- **Tests use a bot client, and the CLI is built on it.** A comment: "I actually think the trick should be "we create a bot client and all tests should use that client and then inspect return values, cli is further built off of that library code. Ideally the client uses maybe either effects or monadic optional, and we just iron out what the client is. Doing scratch basically creates a temp directory with a client centered there".
- **Tests query state, not formatted text.** A comment on a plain-text render of the graph: "Im worried that this will create tests that are fragile and depdennt on a particular formatting. I would prefer for tests to rely on repo state which should be queryable. It is that query language we need to think about".
- **Short pages.** "Ok I added comments but I dont feel like we are there yet, your artefacts are very very verbose".
- **`scratch` stays, and later behaves as `bot init`.** "Yeah, Scratch is fine. I think in the future, Scratch should probably do something like bot in it [`bot init`] workspace should behave exactly like that."
- **No list of conflicted names with "megamerge" in it.** "I'm just not convinced about what state conflicted to equal mega marges. It seems a little funny."
- **The client is a narrow version control system: the graph plus the patch log.** "we'd actually think more of the bot client as just this like quite narrow version control system. Alter [auto] attribution doesn't happen yet here. It's all manual attribution, and that auto attribution happens through the bot client. So the i.e., the system is just like this version control system of Jujitsu plus the patch log idea. And that's all that this client maintains, and I feel like that can cover quite a bit of the syntax that the CLI will then implement." Then: "The client is really about the version control system of graph plus log. The invariance should be maintained throughout."
- **Client first; the CLI's subsystems use it.** "I think client first, then the CLI can be built on top of it." And: "CLI uses the client." The two do not track each other.
- **More general jj calls may come later.** "you may want to have some more general jujitsu calls within the client that we can implement later."
- **Return values are `{ ok, value | error }`.** "I'm happy with the OK value error thing. That's, I think, the right thing to use." Not Effect.
- **Not in the client for now: sync, conflicts, files.** "As per commit and sync, conflicts, I don't know if that makes sense to be there. Files, I also don't know if that makes sense." "the client doesn't yet have to have sync. I almost think that sync, if we are going to have to put some jujitsu commands in here, it almost feels like sync is not a raw method and that it's like you need to just call it in terms of jujitsu commands. I'm unsure."
- **The client follows the spec.** On a sketch whose branch calls took only `on`: "Like depend should have parents and children. ... these just seem to differ quite a lot from our specification that we had planned, which slightly confuses me." The spec's branch commands are in `../cli.md`, "The command groups".
- **Commit in several steps is still to be designed.** "we have to anticipate the right client API that will allow for the more sophisticated commit method. Because commit is like as a REPL, there's multiple steps. We've got to figure out how to how to do that."
- **What this lane builds.** "This line [lane] doesn't really build much at all. I think maybe scratch result. The starting point for a client type, but then a comment that says that it grows over time. We haven't quite figured out exactly everything that's part of it."
- **Ready to build, and assertions wait for the client.** "This is good for what we're going to do on this lane. When we get on to building out the client, we'll figure out, I think, then how we make assertions." So this lane keeps no list of scenarios.
- **jj: a check of the client's requirements, and tests skip without it.** "I think for JJ installed, like the idea is that we should bundle up Jiu Jitsu into the CLI so that it always has it. Or maybe like the init step always ensures that it's downloaded. For now, we can have a like a predicate that checks to see if all the requirements of the client are, are good, such as that it has jujitsu, and then skips all tests that aren't that do not have that requirement for now."

In the review of the built lane, 2026-12-04, as comments on the agent's list of issues in Plannotator:

- **jj is bound to one folder and environment, and a scratch is disposable.** Marked "Looks good": `createJj(cwd, env)` in `src/jj/`, `BotClient` back to `{ folder }`, and `Scratch = BotClient & AsyncDisposable & { jj }`.
- **One message for each jj failure.** Marked "Looks good": `describeJjFailure` in `src/jj/`.
- **Two codes for jj that cannot run.** "we should have a code for "no jj" and a code for "jj not setup in workspace"".
- **The scratch configuration stays simple.** On a proposal to also shut out git's own settings with a fixed environment: "This feels wrong on windows for example...", then "I dont really follow issue 2, I pref something ulta simple which is what i think we had to define the jj config right?" So `scratch` only sets its own `JJ_CONFIG`. jj still applies git's global ignore list in a scratch repository.

In the second review, 2026-12-05, to the agent's two questions (should `failed` keep Node's own reason, and should `runJj` stop being exported so that `createJj` is the only way to start jj):

- **Both, and one entry point to jj.** "Yes to both. I want just a very very simple public api for jj (1 entry point)".
- **jj's 1 MiB output cap goes to `bot-jj`.** Asked whether `createJj` should raise it now or leave it to `bot-jj`: "bot jj can do."
- **A temp folder left behind is not worth code.** On `scratch` leaving its temp folder behind when writing a test's file throws: "What about scratch creating in random temp folder on each attempt? Auto cleaned up right?" The agent checked: each `scratch` gets a new folder, macOS and most Linux systems empty the temp folder themselves, and Windows does not by default. It proposed dropping the item and landing; the person: "Time to land please".

## Proposed

Written before the lane was built and reviewed. Where the code now differs (`src/result/`, `remove()`, `runJj`), "As built" below is current.

### The code

In `apps/bottega/cli/src/`, following the repository's rule of one folder per concept:

```
result/types.ts     Ok<T>, Err<E>, Result<T, E>
result/factory.ts   ok(value), err(error)
client/types.ts     BotClient: its first type, and the comment below
client/create.ts    createClient(folder)
scratch/types.ts    ScratchOptions; Scratch = BotClient & { remove() }
scratch/create.ts   scratch(options): Promise<Scratch>
```

```ts
/**
 * The bot client: a narrow version control system, the jj graph plus the
 * patch log, with manual attribution. The CLI's subsystems call it; tests call
 * it and check what it returns. It grows lane by lane, and what belongs in it
 * is not settled (the person, 2026-12-04). Planned from spec/cli.md: the
 * branch commands (`new`, `depend add` and `depend remove`, with parents and
 * children), recording patches for a branch by hand, and a commit in several
 * steps whose shape is still to be designed. Not for now: sync, conflicts,
 * files.
 */
export type BotClient = {
	readonly folder: string;
};
```

### What `scratch` does

- Makes a folder under the system's temp folder.
- Points jj at a configuration file of its own, with a fixed user and email, no colour and no pager, so jj reads no jj setting of the person's.
- Runs `jj git init`, writes the files the test names, and commits them as the trunk, bookmark `main`.
- Returns a client for that folder; `remove()` deletes the folder.
- Later it does what `bot init` does.
- The function that runs jj is `runJj` in `src/jj/run.ts`, since both `scratch` and the requirements check use it. The brief of `bot-jj` says whether it stays or grows there.

### As built (2026-12-04)

- `src/utils/result.ts` holds `Result`, `ok` and `err` together, at the person's request (the lane's intent, 2026-12-04), in place of `src/result/`. Then `src/client/`, `src/jj/` and `src/scratch/`, as above.
- After the review: `BotClient` is `{ folder }`, as proposed. A scratch is `BotClient & AsyncDisposable & { jj }`: a test writes `await using bot = await scratch(…)`, which deletes the temp folder even when an assertion fails, and calls `bot.jj(args)`.
- After the second review, `createJj(folder, env)` in `src/jj/create.ts` is the one way to start jj: it binds the folder and environment once and returns a `Jj`, a function from jj's arguments to a `Result`. `runJj` and `src/jj/run.ts` are gone, and `checkRequirements` calls `createJj(tmpdir(), env)`. `src/jj/` exports only `createJj`, `describeJjFailure` and its types.
- A `Jj` fails with `no-jj` (jj is not on the PATH), `no-workspace` or `failed`. `no-workspace` names the folder: `createJj` checks before starting jj that the folder exists and is a folder, and otherwise reads jj's own line, `Error: There is no jj repo in "…"` with exit code 1 (jj 0.47.1), at the start of a line so a name that repeats it is not mistaken for it. `failed` has jj's `exitCode` and `stderr`; when jj did not exit on its own, it has no `exitCode` and a `reason` instead: Node's message (`stdout maxBuffer length exceeded`, `spawn jj EACCES`), or `killed by <signal>`. `describeJjFailure` in `src/jj/describe.ts` gives one message for each.
- The scratch configuration also sets `snapshot.max-new-file-size` to 1 GiB: by default jj leaves out new files over 1 MiB with only a warning, so a test's large file would be missing from `main`.
- `checkRequirements()` in `src/client/requirements.ts` returns `ok` with jj's version, or `err` naming what is missing. Test files that need jj skip with `describe.skipIf(!requirements.ok)`.
- Checked when first built: 10 tests pass with jj 0.47.1; with jj hidden from the PATH they skip. The package builds with `tsc -b`, lint and Prettier are clean on the new files, and the package's 63 tests pass (one skipped, not this lane's). The repository's full `npm run build` fails in `apps/shared/ui` (`prompt-submit-button.tsx`), which is another lane's code.
- Checked after the second review, 2026-12-05: this lane's 23 tests (in `src/jj`, `src/client`, `src/scratch` and `src/utils/__tests__/result.test.ts`) pass with jj 0.47.1; with jj hidden from the PATH, 11 pass and 12 skip. The package builds with `tsc -b`, and lint and Prettier are clean on this lane's files.

### Done when

- `scratch()` gives a client whose folder holds a jj repository, with the given files on `main`. Disposing it (`await using`) deletes the folder.
- jj there reads only the harness's configuration: a test checks the author of `main`.
- `Result`, `ok` and `err` exist, with tests.
- `BotClient` exists with the comment above.
- The repository's build, lint and tests pass. The lane adds no command to `bot` and no dependency.

## Open, for the person

Nothing for this lane. A machine without jj and the list of scenarios were settled on 2026-12-04, and the questions from both reviews by 2026-12-05 (see "Decided").

For other lanes, noted here:

- `spec/cli/jj.md`, the brief of `bot-jj`, still says "`runJj` stays the one function that starts jj". Since 2026-12-05 that function is `createJj`, at the person's word (see "Decided"). The line is for `bot-jj` to change, on its own lane.
- For `bot-jj`, at the person's word (see "Decided"): jj's output is capped at Node's default of 1 MiB, so `bot.jj(['file', 'show', …])` of a file over 1 MiB fails with `stdout maxBuffer length exceeded`, although `scratch` commits such files. The test "gives Node's reason when jj does not exit on its own" in `src/jj/__tests__/create.test.ts` relies on that failure and changes with the cap.
- With this scope the harness needs no patch code, so the question of `bot-harness` depending on `bot-patch` goes away. It returns for whichever lane first needs both.
- The agent's reading: recording patches for a branch by hand is part of the client, so it belongs in `bot-log`, and `bot-attribution` keeps the hooks and agents that call it. Not yet agreed.
- The shape of a commit in several steps, and whether sync is a client method or a sequence of jj commands, belong to the briefs of `bot-commit` and `bot-sync`.
- From the review, for `bot-jj`, not discussed:
  - A `Jj` returns stdout only, as UTF-8. jj's warnings on stderr are dropped when it succeeds, and binary output of `jj file show` is corrupted.
  - `Result` has no helper to unwrap it in a test.
  - jj takes `--config` anywhere in its arguments, so names and revsets passed to it need `--` and checks.
  - No minimum jj version is checked.
