# Bottega — app spec

The spec of the Bottega app, the client of `bot`: keeping agents' terminals alive, showing them, the app itself and its extension system. These are passes 2 to 5 of Bottega. The decisions that cover the whole project are in [`../SPEC.md`](../SPEC.md); the command line and the model are specified in [`cli.md`](cli.md).

**Status: skeleton.** One section per pass, each with its open questions and no design. A pass is designed after the person has discussed it.

The input is orca-jj SPEC Part 2 (§10 to §21) and the log's "The client" strand, in the local-only folder `../docs/orca-jj/` (not in git; see [`../AGENTS.md`](../AGENTS.md)). They are cited as `orca-jj SPEC §n` and `Cautions n`.

Agent management (pass 2) is placed here as the agent's reading: the person named two specs, "Bot CLI spec" and "the Bottega App or client", and did not say which one holds it.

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
