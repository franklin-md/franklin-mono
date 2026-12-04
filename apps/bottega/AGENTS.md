# Bottega: rules for agents

These rules add to the repository's `AGENTS.md` and to `apps/AGENTS.md`. Read [`README.md`](README.md), [`SPEC.md`](SPEC.md) and the spec you are working on (`spec/cli.md` or `spec/app.md`) before working here.

## Version control

- Work here goes through jj Lanes: the `ojj` command and the `jj-lanes` skill. Load the skill before your first change.
- Commit your own lines to your lane with `ojj commit`. Use plain `jj` only to read, with `--ignore-working-copy`.
- Do not run `but` (GitButler) or any git write. The repository is also a GitButler workspace; its branches and workspace are not yours to touch.
- Do not create lanes, change dependencies, push, land or open a pull request unless the person asks.
- Hand work for another lane to a new Fable agent on that lane: `ojj agent <branch> --agent claude --model claude-fable-5-2 -m "…"` (the person, 2026-11-30, in orca-jj: "hand off to fable agents goihng forwards").

## The old documents

- `docs/orca-jj/` holds the documents of jj Lanes, the experiment Bottega replaces: its spec, its log with the numbered Cautions, design notes, evidence, skills and old rules. Use them: read them and cite them when you work on the specs.
- The whole folder is local only (the person, 2026-12-03: "I don't want these committed. I still want the agent to make use of them"). `.gitignore` here excludes it. Never commit anything from it, and do not paste long passages of it into committed files.
- If the folder is missing in your checkout, copy it from `/Users/afv/git/orca-jj/.jj-lanes` (`SPEC.md`, `AGENTS.md`, `docs/`, `skills/`); its `README.md` says what was copied and when.
- Never edit, reformat or renumber it: the log is cited by Caution number and the spec by section. Its `AGENTS.md` and `skills/` are records, not rules for this folder.
- Never write in `/Users/afv/git/orca-jj`.

## The spec

- The spec is three files: `SPEC.md` for decisions that cover the whole project, `spec/cli.md` for `bot` (the model and its command line), and `spec/app.md` for the app. Each lane of the CLI pass also has a short brief in `spec/cli/`, which the person reads before that lane starts; read your lane's brief first. A decision the person states goes into the file it governs with their words, quoted, and the date. Do not paraphrase a decision into something they did not say.
- Mark what is proposed and not decided as proposed. Do not write design for a pass before the person has discussed it.
- When a question in "Open questions" is settled, move it to that pass's decisions with the person's words. When a new one comes up, add it.
- Cite the old material by section or number (`orca-jj SPEC §7.3`, `Cautions 65`) instead of copying it.
- Each pass is sifted from the old spec and log, discussed with the person, then built. Do not start building a pass until the person says it is ready.
- The spec is changed on the lane `bottega` only, which holds this folder's spec and no code (the person, 2026-12-04): "if you want to change this spec at all, and in the other branches you have to change them, then the agent has to just switch to the Bottega branch, make the change there, and switch back." So from another lane: commit your own lines, `ojj switch bottega`, change the spec and commit it, then `ojj switch` back.
- While you are on `bottega`, commit only your spec file, by hunk id (`ojj hunks`, then `ojj commit -m "…" <hunk-id>…`), and never a hunk in another file. On 2026-12-04 a commit on `bottega` took another lane's unowned lines in the root `package.json`, `tsconfig.json`, `vitest.config.ts` and `package-lock.json`. Lines written by a script or by `npm install` are unowned: commit yours to your own lane, by hunk id, as soon as they exist.

## Code

- The model and command-line code must not import from the app's UI. They live in their own folder, so they can move to `packages/` later as a move and not a rewrite.
- `bot` reads and writes the same on-disk format as today's `ojj`. Do not change the format: a format change is the point where the old design is retired, and that is the person's decision.
- Bottega is written from scratch against the spec. Do not copy code from `orca-jj`.
