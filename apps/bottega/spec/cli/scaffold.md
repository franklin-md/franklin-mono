# `bot-scaffold`: brief

The first lane of the CLI pass. It depends on `bottega` and every other lane of the pass depends on it. The plan of lanes is in [`../cli.md`](../cli.md), "Building this pass: the lanes".

Status: written by the agent on 2026-12-04 for the person to read. What the person said is quoted. Everything under "Proposed" is not decided.

## What it is for

How the CLI package is organised, and how a subsystem adds its own commands to `bot`. It builds no version control.

## Decided

- **Its two jobs** (2026-12-04). "bot scaffold should focus firstly on how we organize this CLI package. One, that's responsibility one, and support like potentially these subsystems."
- **Subsystems** (2026-12-04). "have a way to extend the CLI to have new support for new paths, and then I would make a submodule, which is a subsystem". Two are named for later: one that runs a branch in isolation, and one for statistics.
- **Place** (SPEC.md, decision 3). `apps/bottega`: "I think it's good just to live under the apps package directory for now."
- **Its own folder** (`AGENTS.md`). "The model and command-line code must not import from the app's UI. They live in their own folder, so they can move to `packages/` later as a move and not a rewrite."
- **From scratch** (`AGENTS.md`). "Bottega is written from scratch against the spec. Do not copy code from `orca-jj`."
- **Scratch repositories only, and `ojj` keeps running** (2026-12-04). So this lane puts nothing on the person's PATH and installs no hook.
- **The command groups** are agreed (`../cli.md`, "The command groups"): workspace, branch, agent, review, attribution.

## Proposed

### Where the package sits

A package of its own at `apps/bottega/cli`, in the way `apps/shared/ui` is a package inside `apps/shared`.

- The app, when it comes, is another package beside it. The rule that the CLI never imports the UI then holds by construction: the CLI package does not depend on the app.
- Moving it to `packages/` later is a folder move.
- Cost: three shared files at the root gain one line each, `package.json` (workspaces), `tsconfig.json` (references) and `vitest.config.ts` (projects).

The other way is one package at `apps/bottega` with the CLI in `src/cli`. It changes one root file, and the import rule is then kept by lint only.

### What is in it

```
apps/bottega/cli/
  package.json        "bin": { "bot": "./dist/bin.js" }
  src/
    bin.ts            argv in, exit code out, nothing else
    compose.ts        the one list of subsystems
    command/          what a command is, the tree of commands, dispatch, help
    context/          what a command is given: folder, environment, output
    <subsystem>/      one folder per subsystem, added by its lane
      index.ts        what the subsystem adds: its commands
      commands/       one file per command
      …               its model code
```

- **A subsystem** is a name and a list of commands. `compose.ts` is the only file that knows all of them. Adding a subsystem is a new folder and one line there.
- **A command** is its path (`branch depend add`), a one-line summary, its options and a function. Help is generated from the tree, so it cannot fall behind. A command can be hidden from help; the hook handler is the case in mind (`../cli.md`, open question 0).
- **Model code never imports commands.** Inside a subsystem the commands call the model, not the other way. The app can then use the model without the command line.
- **A command is given its surroundings**, the folder, the environment and where output goes, and reads none of them itself. Tests then run `bot` in the test's own process and read what it printed.
- **Built with `tsc -b`**, as the repository is. `ojj` runs its TypeScript through `tsx` on every call; `bot` will be called by a hook on every tool call, so it runs built JavaScript. The lane measures how long `bot --help` takes from a cold start and records it, so later lanes can see if they slow it.
- **No dependencies yet.** Options are read with Node's own `util.parseArgs`. Nothing is imported from Franklin in this lane.
- **Errors.** One error type carries the message for the agent and the exit code. A command throws it; `bin.ts` prints the message and exits.
- **Output is plain text**, as `ojj`'s is.

### Done when

- `bot --help` and `bot <group> --help` print help generated from the registered commands.
- A test adds a made-up subsystem and sees its commands listed and run; with that subsystem left out of the list they are not found.
- An unknown command, a missing option and a thrown error each exit non-zero with one clear line.
- The repository's build, lint and tests pass, and the cold-start time is recorded.

## Open, for the person

1. **Where the package sits:** `apps/bottega/cli` as its own package (proposed), or one package at `apps/bottega`.
2. **The package's name.** Proposed: `@franklin/bottega`.
3. **How a subsystem is added:** a plain list in `compose.ts` (proposed), or Franklin's own extension kernel, `@franklin/extensibility`. The kernel is the more general design and would exercise Franklin's own code; the plain list has no dependency and starts faster. The extension system is the last pass in SPEC.md, so it can be taken up there.
4. **Reading options:** Node's `util.parseArgs` (proposed), or a library. None is in the repository today. On 2026-12-02: "I want ideally a library I can depend on to do some of this work".
5. **Imports from Franklin.** `@franklin/lib` has a filesystem interface with an in-memory version for tests. Proposed: nothing from Franklin in this lane, and the question is asked again in the first brief that stores a file (`bot-log`).
6. **Output for programs.** Plain text only for now (proposed), or a `--json` form from the start.
