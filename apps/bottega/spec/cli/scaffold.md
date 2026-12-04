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
- **Where the package sits** (2026-12-04, dictated). A package of its own at `apps/bottega/cli`: "Yes, I think it should go to app/bottega/CLI, because this is for the CLI part, whereas there could be a client as well in the future."
- **The package's name** (2026-12-04, dictated). `@franklin/bottega-cli`, which the lane's agent proposed in place of `@franklin/bottega` so that an app package beside it can take that name: "Package name, I'm happy with that. Maybe call it Bottega CLI for now."
- **Nothing from Franklin for now** (2026-12-04, dictated). "Probably there are known [no] imports needed from Franklin for now". The question is asked again in the first brief that stores a file (`bot-log`).
- **Plain text output for now** (2026-12-04, dictated). "I agree of sex [on six]", to the agent's pick: plain text only, and a command writes through the output it is given and never prints directly, so a `--json` form can be added later in one place.
- **What a subsystem is, and the shape of the parser** (2026-12-04, dictated). How it is built is still open (see "Open", 1), and the person asked for research first: "I'm going to ask you to do some research with Opus in a subagent".
  - "the CLI is basically a parser of symbols, right, an ordered parse of the symbols according to specific rules. And the idea is that these symbols, the parsing of them kind of follows a particular tree almost."
  - "The way that you parse the next symbol kind of depends on where you are in this tree. You should have a way to extend the tree, i.e., add new endpoints with their own parsers, and once they're parsed, they just get dispatched."
  - "That's a very rough idea of how I think it should be built, and the idea of a subsystem is just a new set of endpoints."
  - "I just wonder if there are like, is a CLI builder that allows you to say like, basically, to extend a CLI, you basically want to say what the new endpoints are."
- **Commander reads the command line** (2026-12-04, dictated, after the research below). "It seems that Commander is a more popular library and more flexible, and I don't mind having a second package for types in the future." The lane's agent had picked stricli and agrees with commander: it keeps the agreed form `--parents a b`, which stricli does not accept.
- **A list option goes at the end** (2026-12-04, dictated), on a list taking every word up to the next option: "I think the list was what follows is kind of the correct, the correct thing, and you just have to put like as a convention list at the end, and if you want it like if you want to do a second list, it's another dash." So arguments come first, then the lists, each list starting with its own option: `bot branch depend add feat --parents main api --children ui`.
- **Commander's start time is noted, not a concern** (2026-12-04, dictated). "six milliseconds slower per call. You can log that as a consideration, but I don't really think it matters."
- **A subsystem is a name and a register function, and a registry lists them** (2026-12-04, dictated). "I agree with the subsystem design. It's a name. It's then a register command with implementations for everything. The register will have a bunch of different stuff later. Basically, the branches that come will kind of address each one, and we basically, yeah, in a registry of a list of subsystems that basically adds everything, that registers everything."
  - The example in mind: "the review system is just totally a separate idea, and so is the agents as well."
- **File names** (2026-12-04, dictated). The entry file is `main.ts`: "Shouldn't I just call it main?" The list of subsystems is `registry.ts`: "I think maybe registry makes more sense, and then you have a folder for each of the subsystems." The subsystem type: "I think subsystem.ts should just go into types.ts within subsystem."
- **What the lane leaves in the tree** (2026-12-04, dictated). Only the root and its version option, with an empty registry; the tests use a made-up subsystem. "Yes, agreed about what's at the end of the lane."
- **Ready to build** (2026-12-04, dictated). "I think, yeah, we're ready to build it."
- **The commands are composed in code, in this repository** (2026-12-04, dictated). "I don't need commands found from files or plugins. I'm okay, rather, just to have the CLI be composed in this way, and then for now, we just extend in one code repo, like what all the features of the CLI are. We should, we can have later a way to dynamically have different plugins."
- **Not `@franklin/extensibility`** (2026-12-04, dictated). "I don't think we need extensibility for that at all for this."
- **The command groups** are agreed (`../cli.md`, "The command groups"): workspace, branch, agent, review, attribution.

## Proposed

### Where the package sits

Decided (see above): a package of its own at `apps/bottega/cli`, in the way `apps/shared/ui` is a package inside `apps/shared`.

- The app, when it comes, is another package beside it. The rule that the CLI never imports the UI then holds by construction: the CLI package does not depend on the app.
- Moving it to `packages/` later is a folder move.
- Cost: four shared files at the root gain one line each, `package.json` (workspaces), `tsconfig.json` (references), `vitest.config.ts` (projects) and `eslint.config.mjs` (the list of folders where the Obsidian plugin's rules are off). The lane's agent found the fourth on 2026-12-04.

### What is in it

```
apps/bottega/cli/
  package.json        "bin": { "bot": "./dist/main.js" }
  src/
    main.ts           argv in, exit code out, nothing else
    registry.ts       the one list of subsystems
    run.ts            builds the tree from the list, parses, returns an exit code
    subsystem/        types.ts: what a subsystem is
    error.ts          the one error type
    context/          what a command is given: folder, environment, output
    <subsystem>/      one folder per subsystem, added by its lane
      index.ts        the subsystem: its name and its register function
      …               its commands and its model code
```

- **A subsystem** is a name and a register function that attaches its commands to commander's tree (decided). `registry.ts` is the only file that knows all of them. Adding a subsystem is a new folder and one line there.
- **A command** is a commander command; `bot` has no command type of its own. Help is commander's, generated from the tree, so it cannot fall behind. A command can be hidden from help; the hook handler is the case in mind (`../cli.md`, open question 0).
- **Model code never imports commands.** Inside a subsystem the commands call the model, not the other way. The app can then use the model without the command line. A subsystem that needs another's logic imports its model code, never its commands.
- **A command is given its surroundings**, the folder, the environment and where output goes, and reads none of them itself. Tests then run `bot` in the test's own process and read what it printed.
- **Built with `tsc -b`**, as the repository is. `ojj` runs its TypeScript through `tsx` on every call; `bot` will be called by a hook on every tool call, so it runs built JavaScript. The lane measures how long `bot --help` takes from a cold start and records it, so later lanes can see if they slow it.
- **Dependencies.** Nothing is imported from Franklin in this lane (decided). The command line is read by `commander` (decided), with `@commander-js/extra-typings` for typed options if the lane needs it.
- **Research behind the choice** (an Opus subagent, 2026-12-04; its timings were not re-run). The design the person described is the usual one, a tree of commands registered in code, as in cobra, clap, click and commander. One `--help` from a cold start, with bare Node at 22 ms: a tree of our own on `util.parseArgs` 26 ms, stricli 29 ms, commander 35 ms, yargs 72 ms, oclif 85 ms, Effect 204 ms. Commander loads every command on each call, and a list option takes every word up to the next option, so an argument written after `--parents a b` is read as part of the list.
- **Errors.** One error type carries the message for the agent and the exit code. A command throws it; `bin.ts` prints the message and exits.
- **Output is plain text**, as `ojj`'s is.

### Done when

- `bot --help` and `bot <group> --help` print help generated from the registered commands.
- A test adds a made-up subsystem and sees its commands listed and run; with that subsystem left out of the list they are not found.
- An unknown command, a missing option and a thrown error each exit non-zero with one clear line.
- The repository's build, lint and tests pass, and the cold-start time is recorded.

## Open, for the person

Nothing is open. The six points of the first list were settled on 2026-12-04 and are under "Decided". The person said the lane is ready to build on 2026-12-04.
