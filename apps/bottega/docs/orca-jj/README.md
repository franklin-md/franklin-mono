# orca-jj: frozen inputs

A copy of the documents of jj Lanes, the experiment Bottega replaces. They are inputs to the Bottega specs ([`../../spec/cli.md`](../../spec/cli.md), [`../../spec/app.md`](../../spec/app.md)): read them and cite them, never edit them.

| Here | What it is | Committed |
| --- | --- | --- |
| `SPEC.md` | The jj Lanes spec. Part 1 (§1 to §9) is the model and `ojj`; Part 2 (§10 to §21) is the Orca client. | yes |
| `docs/design/` | Design notes. | yes |
| `skills/` | The `jj-lanes` and `agent-states` skills as they were. Not installed from here. | yes |
| `docs/jj-experiment.md` | The running log: decisions, open questions and the numbered Cautions. | no, local only |
| `docs/evidence/` | Write-ups, scripts and screenshots behind the log's entries. | no, local only |

The log and the evidence stay on disk for the person and the agents working here, and are never committed (`apps/bottega/.gitignore`). The specs cite the log as `Cautions n`; that resolves only where the log is present.

## Source

Copied unchanged on 2026-12-03 from `/Users/afv/git/orca-jj/.jj-lanes`, at jj change `puozsxym` (the working copy on megamerge `qzkuolqz`; the `docs` lane at `zwpmnmyz`). A checkout without the local-only files takes them from there.

orca-jj's own `AGENTS.md` was not kept: it held the rules for developing the Orca plugin, and none of them apply here.

## Rules

- Do not edit, reformat or renumber anything here: the log is cited by Caution number and the spec by section.
- To take a newer copy, replace the files from the source and update the change above.
