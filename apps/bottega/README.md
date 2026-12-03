# Bottega

Bottega is an app for jj Lanes: several coding agents share one jj working copy, each on a lane of a dependency graph, with attribution, review and land. Its command is `bot`.

It replaces the Orca plugin and the `ojj` command of the `orca-jj` repository, and is written from scratch here. The agents it runs are terminals running Claude Code and Codex.

Nothing is built yet. Bottega is built in passes (the CLI, agent management, terminal emulation, the app, extensions), each discussed with the person before it is built.

## Where things are

| Path | What |
| --- | --- |
| [`SPEC.md`](SPEC.md) | The Bottega spec: the decisions so far and, per pass, the open questions. The design is added as each pass is discussed. |
| [`AGENTS.md`](AGENTS.md) | Rules for agents working in this folder. |
| [`docs/orca-jj/`](docs/orca-jj/README.md) | A frozen copy of the jj Lanes spec, log, evidence and skills from `orca-jj`. Inputs to read, never to edit. |

There is no code, `package.json` or workspace wiring yet. They arrive with the CLI pass.
