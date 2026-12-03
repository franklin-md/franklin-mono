# Bottega: rules for agents

These rules add to the repository's `AGENTS.md` and to `apps/AGENTS.md`. Read [`README.md`](README.md), [`SPEC.md`](SPEC.md) and the spec you are working on (`spec/cli.md` or `spec/app.md`) before working here.

## Version control

- Work here goes through jj Lanes: the `ojj` command and the `jj-lanes` skill. Load the skill before your first change.
- Commit your own lines to your lane with `ojj commit`. Use plain `jj` only to read, with `--ignore-working-copy`.
- Do not run `but` (GitButler) or any git write. The repository is also a GitButler workspace; its branches and workspace are not yours to touch.
- Do not create lanes, change dependencies, push, land or open a pull request unless the person asks.
- Hand work for another lane to a new Fable agent on that lane: `ojj agent <branch> --agent claude --model claude-fable-5-2 -m "…"` (the person, 2026-11-30, in orca-jj: "hand off to fable agents goihng forwards").

## The frozen copy

- `docs/orca-jj/` is a frozen copy of the jj Lanes spec, log, evidence and skills from the `orca-jj` repository. Read it and cite it. Never edit, reformat or renumber it: the log's Cautions are cited by number and the spec by section.
- Prettier skips every Markdown file under `apps/bottega`, and ESLint skips the frozen copy. Keep the checks passing that way, not by rewriting the copy.
- The log (`docs/orca-jj/docs/jj-experiment.md`), the evidence (`docs/orca-jj/docs/evidence/`) and any temporary reading guide are local only: `.gitignore` here excludes them. Never commit them.
- `docs/orca-jj/skills/` is a record of the skills as they were. They are not installed from there.
- Never write in `/Users/afv/git/orca-jj`.

## The spec

- The spec is three files: `SPEC.md` for decisions that cover the whole project, `spec/cli.md` for `bot` (the model and its command line), and `spec/app.md` for the app. A decision the person states goes into the file it governs with their words, quoted, and the date. Do not paraphrase a decision into something they did not say.
- Mark what is proposed and not decided as proposed. Do not write design for a pass before the person has discussed it.
- When a question in "Open questions" is settled, move it to that pass's decisions with the person's words. When a new one comes up, add it.
- Cite the old material by section or number (`orca-jj SPEC §7.3`, `Cautions 65`) instead of copying it.
- Each pass is sifted from the old spec and log, discussed with the person, then built. Do not start building a pass until the person says it is ready.

## Code

- The model and command-line code must not import from the app's UI. They live in their own folder, so they can move to `packages/` later as a move and not a rewrite.
- `bot` reads and writes the same on-disk format as today's `ojj`. Do not change the format: a format change is the point where the old design is retired, and that is the person's decision.
- Bottega is written from scratch against the spec. Do not copy code from `orca-jj`.
