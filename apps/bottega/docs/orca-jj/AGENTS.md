# jj Lanes — development rules

Read `SPEC.md` (the jj Lanes spec: Part 1 the model, Part 2 the Orca client; its Appendix B maps
the § numbers of the GitButler Lanes spec it replaced), `docs/jj-experiment.md` (the running log
of decisions, evidence and Cautions), `src/contracts.ts` and `src/protocol.ts` before writing
code. Host APIs:
`/Applications/Orca.app/Contents/Resources/bin/orca skills get orca-plugin-authoring` and its
`--reference references/<file>.md` (host-api, events, recipes, testing, manifest), plus the
generated `.orca/types/`. jj: `jj <cmd> --help` (jj 0.47 here; it changes quickly). Never guess private
RPCs or flags.
Reference patterns: `/Users/afv/git/orca-beads-board` (read only).

## Boundaries

- Work only in `/Users/afv/git/orca-jj`. Never touch Franklin or any other real
  repository, installed Orca, other plugins, or global agent config. Tests that need jj
  create scratch repositories under `os.tmpdir()` and remove them.
- You are not alone in this checkout. Edit only the paths you own. `src/contracts.ts`,
  `src/protocol.ts`, `orca-plugin.json`, `package.json` and config files belong to the
  coordinator: if you need a change, say so in your report (you may add a temporary local type
  and flag it).
- orca-jj is built with itself. Work in the hidden jj worktree
  `/Users/afv/git/orca-jj/.jj-lanes/` on your lane, with `ojj` (skill `jj-lanes`). Never edit
  the main checkout; it moves only when the person lands work on `main`.
- The dev plugin hot-reloads from `.jj-lanes/` (the person, 2026-11-30: "I feel it should be in
  .jj-lanes"), so every save under `src/` or `ui/` reloads it for every agent. Keep those files
  loading between saves. A tool call during a reload may go unrecorded: check
  `ojj hunks --unowned` before committing. The `ojj` on PATH runs the main checkout's code;
  to try changes to `ojj` itself, run `./bin/ojj` in `.jj-lanes/`.
- Hand work to another lane with a Fable agent (the person, 2026-11-30: "hand off to fable
  agents goihng forwards"): `ojj agent <branch> --agent claude --model claude-fable-5-2 -m "…"`.
- Commit only to your lane, with `ojj commit`. No git commits, no pushes, and no
  `orca plugin dev load|watch|enable` (they need the user's approval).
  `orca plugin validate|check|test|types` are fine.

## Experiment log

- Everything under `docs/` lives on the `docs` lane, not `main` (the person, 2026-11-30: "minus
  docs which move to a lane"), so every lane sees the log and no lane carries it. The `docs`
  lane is never landed (the person: "Never land it"). Commit your
  `docs/` hunks there, apart from your code: `ojj commit -m "<msg>" -b docs <path>...`.
- `docs/jj-experiment.md` is the running log the person reviews (Cautions on 2026-12-05). Record
  as they happen, on the `docs` lane, under the strand it belongs to (Version control, Agent
  orchestration, The client): findings under its "Ideas that transfer" or "Ideas new with jj",
  anything that went wrong or is unverified as a Caution in its list, numbered on from the
  highest in any list (what happened, what the code does about it, what to look at), and the
  person's decisions with their own words under its "Decisions".
- Keep each experiment's script in `docs/evidence/` (scratch repos only) and name it in the log,
  so a result can be rerun.

## Spec

- `SPEC.md` is the source of truth for behaviour. When the user states a clear, specific
  decision (a rule, a behaviour, or a deferral such as "adopt X once Orca supports it"),
  record it as a numbered point in the section it governs, in the same change as the code.
  Code comments cite it as `SPEC §n.m`.

## Code

- TypeScript ESM, no build step: Orca transpiles `.ts`. Relative imports are extensionless
  (`./model`). `import type` for types. No runtime npm dependencies.
- Small single-purpose modules; a folder's `index.ts` re-exports only from inside that folder.
- Child processes: `execFile` with argument arrays, explicit `cwd`, timeouts, bounded output,
  `AbortSignal` support. Paths and names are data, never shell syntax.
- UI frames: no network, no `innerHTML` with data (text nodes only), style from `--orca-*` CSS
  variables, light and dark.
- Comments explain why, briefly. No docstrings on internals.

## Tests and checks

- Plain Node tests: `*.node-test.ts`, `node:test` + `node:assert/strict`, run one file with
  `npx tsx --test <file>` or all with `npm run test:node`.
- Orca test-kit tests (`mountWorker`, `mockHost`, from `orca/testing`): `*.test.ts`, run with
  `npm run test:plugin` (runs every `*.test.ts`; other workstreams' files may be mid-change).
- Before reporting: `npm run typecheck`, `npm run lint`, `npx prettier --check <your paths>`, and
  your tests. Test observable behaviour, races and error paths, not internals.

## Report

Finish with: files changed, checks run and their results, deviations from SPEC/contracts and
why, known limitations, and requested contract changes. Write the same into
`docs/evidence/<workstream>.md`.
