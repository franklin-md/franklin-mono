# Bottega

Bottega is an app for jj Lanes: several coding agents share one jj working copy, each on a lane of a dependency graph, with attribution, review and land. Its command is `bot`.

It replaces the Orca plugin and the `ojj` command of the `orca-jj` repository, and is written from scratch here. The agents it runs are terminals running Claude Code and Codex.

Nothing is built yet. Bottega is built in passes (the CLI, agent management, terminal emulation, the app, extensions), each discussed with the person before it is built.

## Where things are

| Path | What |
| --- | --- |
| [`SPEC.md`](SPEC.md) | What covers the whole project: the decisions so far, in the person's words, and what is open across passes. |
| [`spec/cli.md`](spec/cli.md) | The `bot` CLI spec: the model and its command line. |
| [`spec/app.md`](spec/app.md) | The app spec: agent management, terminal emulation, the app and extensions. |
| [`AGENTS.md`](AGENTS.md) | Rules for agents working in this folder. |
| `docs/orca-jj/` | The jj Lanes spec, log, evidence and skills from `orca-jj`: inputs to read, never to edit. Local only, not in git; see `AGENTS.md` for where to get it. |

There is no code, `package.json` or workspace wiring yet. They arrive with the CLI pass.
