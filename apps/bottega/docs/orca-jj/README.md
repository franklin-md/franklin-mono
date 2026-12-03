# orca-jj: frozen inputs

These files are a frozen copy of the jj Lanes experiment that Bottega replaces. They are inputs to the Bottega spec ([`../../SPEC.md`](../../SPEC.md)): read them, cite them, never edit them. This `README.md` is the only file here that is not a copy.

## Where they came from

Copied on 2026-12-03 from `/Users/afv/git/orca-jj/.jj-lanes` (the hidden jj worktree of the `orca-jj` repository), byte for byte, with the same relative paths:

| Here | What it is |
| --- | --- |
| `SPEC.md` | The jj Lanes spec. Part 1 (§1 to §9) is the model and `ojj`; Part 2 (§10 to §21) is the Orca client. |
| `AGENTS.md` | orca-jj's development rules. They applied to that repository and are not rules for this one. |
| `docs/jj-experiment.md` | The running log: ideas, decisions, open questions and the numbered Cautions. |
| `docs/design/` | Design notes. |
| `docs/evidence/` | Evidence behind the log's entries: write-ups, scripts and screenshots. |
| `skills/` | The `jj-lanes` and `agent-states` skills as they were. They are not installed from here. |

## The jj change they were copied at

```
$ jj --ignore-working-copy log -r @ --no-graph
puozsxym faracea2000@gmail.com 2026-12-03 11:34:59 9acd35ce
(empty) (no description set)
```

- `@` is the working copy on top of the megamerge (`qzkuolqz`, commit `b6fce97b`).
- The `docs` lane, which carries everything under `docs/`, was at `zwpmnmyz` (commit `b12f5820`): "Log: Bottega, a client of our own written from scratch in the Franklin monorepo".
- The files were copied from disk, so they include any edit that was uncommitted in that shared working copy at the time. jj's last snapshot showed none.

## Rules

- Do not edit, reformat or renumber anything here. The log's Cautions are cited by number (`Cautions 65`) and the spec by section (`§9.11`); a formatter renumbers and rewraps them.
- The folder is excluded from Prettier (`.prettierignore`) and ESLint (`eslint.config.mjs`) at the repository root for that reason. Keep it excluded; do not make it pass by rewriting it.
- The scripts under `docs/evidence/` are records. They assume the orca-jj repository and are not run from here.
- To take a newer copy, replace the whole folder from the source and update the change above. Do not merge by hand.
