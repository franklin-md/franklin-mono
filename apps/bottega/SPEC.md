# Bottega — Spec

Bottega is the person's own app for jj Lanes: several coding agents share one jj working copy, each on a lane of a dependency graph, with attribution, review and land. Its command is `bot`. It replaces the Orca plugin and the `ojj` command of the `orca-jj` repository, and is written from scratch in `apps/bottega`.

**Status: skeleton.** This file records what is decided and what is open. The design of each pass is written after the person has discussed it, not before.

## How to read this

- **Decided** entries carry the person's words, quoted as typed or dictated, and the date.
- **Proposed** entries came from an agent and were not confirmed. They are not decisions.
- The old design is in [`docs/orca-jj/`](docs/orca-jj/README.md), frozen. It is cited as `orca-jj SPEC §n` for `docs/orca-jj/SPEC.md` and `Cautions n` for the numbered Cautions in `docs/orca-jj/docs/jj-experiment.md`.
- The conversation behind the decisions below is Claude session `5545c303-73eb-4aa3-a688-860dfb9ca1a1` (2026-12-03). The log's own record is the section "Bottega: a client of our own, written from scratch" in `docs/orca-jj/docs/jj-experiment.md`. An earlier session, `749b68bb-fc31-47d1-81b5-9faef2d7b0c7` (2026-12-02), covers the Electron app and herdr-core.

## Decisions (the person, 2026-12-03)

1. **Name.** The project is Bottega: "we're building a software factory, so some kind of play on the name of factory to me makes sense"; "I like the name Bottega".
2. **Command.** `bot`: "we can rename also the CLI to BOT as well. I think that's kind of a nice idea. Kind of a plan Bottega, but also on short for robot CLI."
3. **Place.** `apps/bottega` in the Franklin monorepo: "I don't know if it needs to go into packages, right? I think it's good just to live under the apps package directory for now."
4. **Agents are terminals** running Claude Code and Codex, not Franklin agents: "Terminals not Franklin agents for now, yes tools could implement some of this behvaiour more cleanly, but the popular coding agents guarantee subscription compatability, maybe we add in the future, but not important".
5. **The UI is rewritten** on Franklin's shared UI: "I think we will rewrite the ui but we have shared UI".
6. **Written from scratch, in passes.** Each pass is sifted from the old spec and log, discussed with the person, then built by an orchestration in this repository.
   - "We will use a series of orchestrations in the franklin repo to do this".
   - "Roughly I would start to look at the spec and log and sift through ideas, in the first past focusing on just the CLI, then we would discuss implementing that from scratch. then again sift through the problems and discuss agent managmenet layer, then I think the extension based system."
   - The order stated earlier the same day: "we port the model layer first, then we discuss the agent management layer (to do with keeping terminals and therefore agents alive and managing their lifetime), then to discuss the terminal emulation component, then the ade we want to build and ideally the extension system."
   - The passes in this spec follow the longer order: the CLI, agent management, terminal emulation, the app, extensions.
7. **One on-disk format.** `bot` reads and writes the same on-disk format as today's `ojj` from the start: "It should be the same format when we move over immediately, and that if the format ever changes, that's kind of the point at which we get rid of the old design."
8. **The bar for moving into the app.** "The bar that we're trying to get to is basically to more or less reproduce this, the Orca plugin within a totally empty application." Plus switching between agents, which the plugin leaves to Orca: "how do you jump between different agents? Because at present we don't actually do that within our plugin. We click an agent and it opens up the Orcas agent. We need something akin to that."
9. **Until then, the work is reviewed in Orca.** "For a while this will take the form of we reviewing and jumping between chat in the orca panel for Franklikn, but then hopefully in the franlkin app at some point."
10. **GitButler's rules go.** "Franklin and global rules should get rid of, but. Wherever that instruction is, we have to get rid of that. That's step one." The global rules were removed on 2026-12-03 (Cautions 71); this repository's last one was removed with the commit that added this file.

Stated on 2026-12-02, before Bottega had a name, and still standing: "I want ideally a library I can depend on to do some of this work, but own the extension, app and UI layer."

## Open across passes

- **`bot` beside `but`.** GitButler's `but` stays installed, one letter away, in a repository both tools understand. The person has heard the caution and kept `bot`; whether anything guards against the typo is open.
- **Franklin's GitButler branches.** This repository is still a GitButler workspace with its own branches. Nothing has moved them, and no rule now mentions them.
- **Whether terminal emulation and the app are passes of their own.** The longer order names them; the shorter one goes from agent management to "the extension based system".
- **Where each pass's brief lives.** Proposed: the sift of each pass is written into this folder, so the old spec and log stay frozen inputs.

---

## Pass 1. The CLI

`bot`: the model and its command line. The input is orca-jj SPEC Part 1 (§1 to §9) and the log's "Version control" and "Agent orchestration" strands.

_Design: not written. It follows the sift of §1 to §9 and the log, and the discussion with the person._

### Said by the person (2026-12-03)

- **The setup verb is an outstanding to-do.** "we have as a sort of an outstanding to-do is the setup verb. Slash the init verb for bot." Its inputs: orca-jj SPEC §3.1 (the hidden worktree, and point 5: `ojj init` prepares nothing for the project's tools), §9.13 (`init` as a setup wizard), Cautions 18 and 27.
- **Where the worktree lives is open, for later.** "One part of me thinks that the sort of linked work tree should not be within the same folder structure but should be somewhere else, a special folder somewhere, but maybe that's not required. But that's a decision we can make later."
- **Root tools walking into `.jj-lanes/` is accepted for now.** "on the root tools, walk into JJ lanes, it's fine for now". Found on 2026-12-03 in this repository: run from the main checkout, Prettier checks every file under `.jj-lanes/` and ESLint does not ignore it; `tsc -b` and Vitest do not walk in.

### The command surface (the person, 2026-12-03, after reading Part 1)

Dictated, so some words are the transcriber's; a reading in square brackets is the agent's. These are directions, not yet a settled command list.

- **It needs better organisation.** "there's a review system, there's an attribution system, there's a branch system, person view, landsync and close. The settling a new branch, and then agents. and setting up structure in their hooks. I feel like some of this stuff needs to be better organized."
- **Review is the model to follow.** "the review system I like because it's sort of like, you can almost imagine it as a kind of extension that you have bought to review and then a series of subterms that make a lot of sense."
- **The noun comes first.** "OJJ branch clothes [close] would make more sense than close branch, and same thing with agent. Should be agent close."
- **Branch verbs move under `branch`.** "I'm not a fan of depend. Remove re [rename], also definitely not depend or rename, or maybe land close, and sync. Like I, well, sync is fine, but land should be, should be branch land." And: "plausibly, also like branch hide and branch unhide."
- **`sync` stays at the top level.** "sync is fine".
- **`agents seen` is fine as it is.** "Agent Scene [seen] is fine".
- **Hooks and skills are not top-level features.** "I'm not entirely sold about the skills and hooks being some top level feature. I feel like they should probably be a kind of part of setup, or in, or rather in it [init], I think." And: "I don't see a user manually doing any of this, however, maybe occasionally, like, say there is an update, you, you may need to reinstall. The point is, I never really want those as like as visible to the agent to really see those, etc. Oh, may maybe you do."
- **Unsure about `switch`.** "I don't quite know how our switch mechanism works, I have to look into that." And: "I'm not certain about what branch, like, should be branch switch".
- **Unsure about intents, leaning to remove.** "I feel Like might get rid of the intense [intent] system as it's slightly overcomplicates things."

### The command groups (agreed by the person, 2026-12-03)

Proposed by the agent from the directions above; the person: "I think this is correct. The only one that I think needs maybe a bit of discussion is depend".

| Group | Commands | Change from `ojj` |
| --- | --- | --- |
| Workspace | `bot`, `bot graph`, `bot sync`, `bot init` | `init` takes in hooks and skills |
| Branch | `bot branch new`, `close`, `land`, `depend`, `rename`, `hide`, `unhide`, `diff` | all but `new` were top-level |
| Agent | `bot agent new`, `close`, `wait`, `seen`, `switch` | `agent` and `agents` become one noun; `switch` moves here because it changes which lane a session is on and moves no files |
| Review | `bot review …` | unchanged |
| Attribution | `bot hunks`, `bot commit`, `bot absorb` | unchanged, top-level |

- **`init` has two parts, chosen by flag.** "when we get to what bot init does, part of it is to do with the work tree, and part of it is to do with setting up the agent. And I would say we should do something like bot init — all, which is the default — agents, which is hooks and skills, and then — work tree or something like that. Or maybe workspace." So: `bot init` (all, the default), `bot init --agents` (hooks and skills), and `bot init --worktree` or `--workspace` (name not chosen).
- **Intents stay for now, to be replaced by notes.** "Maybe the better approach is to use some kind of note system instead of an intense [intent]. So maybe leave intents in and say that it will, it should be phased out for notes soon as a to do." What a note is has not been discussed.
- **`depend` takes one branch and names its parents, its children, or both.** First: "You should be able to do like branch, bot branch, depend, and then it should be A depends on B, i.e., A is a parent of B, and that should be so parent branch, child branch." Then, settling the direction: "you do depend and then it's a node, and then you can either do — Children and then a list of children, and then — Parents and then a list of parents, and those are both optional, but you have to have at least one." Then, replacing that with add and remove: "it's bot branch depend, and then either add or remove, and in both cases, you've then put the branch and then a set of parents and children. It does a, it adds the sets in the add case and it subtracts the sets in the remove case, and if they weren't didn't exist in at the start when you remove them, I think it should say that you, it should error and say you, these don't exist, and there should be an optional force as well."
  - So: `bot branch depend add <branch> [--parents <branch>…] [--children <branch>…]` and `bot branch depend remove <branch> [--parents <branch>…] [--children <branch>…] [--force]`, with at least one of the two lists.
  - Why not replace: "you don't want to accident like if you basically need to add a new parent, you don't want to accidentally Drop old parents."
  - The command says what it did: "the CLI should communicate exactly that behavior."
  - What must be refused: "the contract should reject anything that would somehow break attribution, i.e., there would now be contestation on a line that it cannot be resolved through the dependency tree."
  - What it is for: "If I'm orchestrating something new, I will presumably want to add like here is like the start task, and here then the follow up task, etc. We got to just think of the most ergonomic way of doing this, of specifying the DAG".
- **`init`'s second flag is `--workspace`.** "Dash workspaces [`--workspace`] for the init-second flag."

### To do, named by the person (2026-12-03)

- **How skills and hooks are updated.** "another to do for us to discuss is, again, the open question about how we can update skills and hooks, etc." Earlier the same day: "I don't see a user manually doing any of this, however, maybe occasionally, like, say there is an update, you, you may need to reinstall."
- **Notes in place of intents** (above).
- **What `bot init` does in full** (above, and "Said by the person").

### Open questions

0. **Left open in the command list:**
   - what `--force` does on `bot branch depend remove`: only skip the error for a dependency that was not there, or more. Proposed: only that, and never the refusal of a change that would conflict (orca-jj SPEC §4.5.1);
   - whether `bot branch depend add` of a dependency that is already there is an error too;
   - whether `bot branch new` names its dependencies with `--parents` as well, in place of `--on`, since laying out a plan is mostly `branch new`;
   - the name of the settling step, `ojj setup done`, which collides with setup meaning `init`;
   - whether the hook handler, which the harness calls on every tool call, is left out of help so agents do not see it.
1. **Keep, drop, decide.** For each of orca-jj SPEC §1 to §9 and each Caution that touches the model: what `bot` keeps, what it drops, and what is still to decide. This is the sift itself.
2. **What "the same format" covers.** The files under `.jj/orca-jj/`, the lock, the `[orca-jj] base` and megamerge commit markers, the `.jj-lanes/` worktree, environment variables such as `JJ_LANES_BRANCH`, and the hooks' records. Which of these are format, and so fixed, and which are free to rename.
3. **`bot` and `ojj` in one workspace.** Both will run against the same files, with the Orca plugin still open. Do they share the lock as it is? What is the exit test for this pass: this repository, or orca-jj, worked on with `bot` alone?
4. **Tests as the definition of done.** Proposed: carry the old tests over, not the old code, since they hold the edge cases the Cautions found. Not confirmed.
5. **Dependencies.** `bot` and its hooks run in any repository, on every tool call. Proposed: the model and CLI import nothing from Franklin, or `@franklin/lib` at most. Not confirmed.
6. **Build and install.** `ojj` has no build step; this repository builds with `tsc -b`. How `bot` gets onto PATH, and how a change to `bot` is tried without breaking the agents that are using it.
7. **Where the code sits in `apps/bottega`.** The model and CLI must not import from the app's UI, so they can move to `packages/` later. The folder and package layout are open.
8. **The dispatch seam.** `bot agent` has to start an agent. Proposed: this pass defines the interface and pass 2 implements it. What `bot agent` does in the meantime (through Orca, as `ojj agent` does today, or nothing) is open.
9. **Hooks, skills and the preamble.** Whether the harness hooks belong to this pass (proposed: yes, they are how the registry learns of sessions); who owns the installed hooks and skills while both tools exist; and whether the skill and preamble, which name `ojj`, are rewritten now.
10. **One code path per verb.** The verb audit is open in the old spec (orca-jj SPEC §9.10): commit, depend, new branch, agent and sync differ between `ojj` and the panel, and GitHub is split between `ojj land` and the panel's Sync and Merge. Proposed: settle each verb once here.
11. **The "decided or proposed, not built" list** (orca-jj SPEC §9, fifteen items, among them propagation by copies, a stacked-PR flow for graphs, review's two scopes, several agents on one lane and `ojj init` as a setup wizard). Which of them enter this pass, and which wait.
12. **Unowned lines.** Most uncommitted lines are unowned because agents edit through the shell (Cautions 67). Whether the rewrite changes how attribution is recorded, within the same format.
13. **The log's own open questions on the model**: hunk ids in commit, a jj workspace per agent for builds, and intents in the base commit's description.

---

## Pass 2. Agent management

Keeping terminals, and so agents, alive, and managing their lifetime.

_Design: not written._

### Open questions

1. **What keeps terminals alive.** herdr-core, tmux in control mode, or a daemon of our own on node-pty. The half-day herdr-core check proposed on 2026-12-02 was not run.
2. **What herdr-core hands a client.** Raw terminal bytes that a terminal view can draw, or something else. Unverified; it shapes this pass and the next.
3. **Library or server.** The person wants "a library I can depend on". Keeping terminals alive after the app closes needs a process that outlives it. Where the line falls between what is depended on and what is owned.
4. **Who wakes an orchestrator.** An orchestrator is awake only while its own background wait runs (Cautions 65, marked serious). Whether the process that owns the terminals and sees turns end takes this over.
5. **Agents without a terminal** are invisible and cannot be focused, closed or marked seen (Cautions 26, orca-jj SPEC §13.7 and §19.5). What this layer does about agents it did not start.
6. **What survives a restart.** The processes, the scrollback, the binding of agent to lane, the terminal's size.
7. **Launching.** Starting each harness with the right environment, prompt and model without Orca (orca-jj SPEC §8.4.4 and §9.11), and what the preamble and `SessionStart` message become.
8. **Status.** The registry takes agent status from the harness's own hooks. Whether that stays the only source, or this layer adds what it sees.
9. **The host port** (the log, 2026-12-02): one interface between the worker and its host. Whether it still exists in a from-scratch design, and whether the Orca plugin is ever a second client of this layer.

---

## Pass 3. Terminal emulation

Showing an agent's terminal in the app.

_Design: not written._

### Open questions

1. **Whether this is a pass of its own**, or part of pass 2 or pass 4.
2. **The terminal view.** xterm.js was assumed in the discussion, not chosen.
3. **Hidden terminals.** A terminal that is not shown still receives output. Proposed: keep one view per agent alive and hide the rest; replay scrollback only after a restart. Not confirmed.
4. **Focus and keys** between the canvas and a terminal, which Orca's frames ruled out (orca-jj SPEC §19.1).
5. **What it is fed.** Depends on pass 2, question 2.

---

## Pass 4. The app

An app that reproduces the Orca plugin in an empty application, and adds switching between agents. The input is orca-jj SPEC Part 2 (§10 to §21).

_Design: not written._

### Open questions

1. **Switching between agents.** Proposed on 2026-12-03, not decided:
   - a terminal pane beside the canvas that follows the selected agent;
   - a key for the next agent that needs the person, ranked by state (Stuck, then Needs decision, then Needs review);
   - showing a terminal marks its turn seen;
   - later, a jump from a reviewed hunk to the agent that wrote it.
2. **What "more or less reproduce" leaves out.** Which parts of orca-jj SPEC Part 2 the first app must have, and which wait. This is the sift for this pass.
3. **The wanted list** (orca-jj SPEC §19): focus follows the Lanes tab, per-agent looks, next file in display order, `]` and `[` follow the selection, agents without a terminal. Which become requirements.
4. **The shared UI.** What Franklin's shared UI already has, and what Bottega needs that it lacks (a canvas, a diff and review view, a terminal).
5. **The shell.** Proposed: Electron on `@franklin/electron`, with the proxy library between window and main process. Not confirmed.
6. **Choosing a workspace.** The plugin binds to Orca's project list (orca-jj SPEC §11). What an app of its own does.
7. **The seam to extensions.** If extensions come last, lanes may be hard-wired into the shell and retrofitted later. Proposed: fix only the seam early. Not confirmed.
8. **A place for agents' requests on the board** (the log's open question under "The client").

---

## Pass 5. Extensions

The app's extension system.

_Design: not written._

### Open questions

1. **What an extension is here**, and what it can add: views, commands, verbs, agent kinds.
2. **Whether lanes is itself an extension** of an otherwise empty app, as the bar's wording ("within a totally empty application") suggests.
3. **Its relation to Franklin's extension kernel** (`@franklin/extensibility`): built on it, beside it, or separate.
4. **Order.** The person named it last ("ideally the extension system"). Whether its seam is needed before pass 4 is built (pass 4, question 7).
