# @franklin/bottega-cli

The `bot` command. This package holds the command line and, as later lanes add them, the model code behind it. It never imports from the app's UI.

The spec is [`../spec/cli.md`](../spec/cli.md); how this package is organised was decided in [`../spec/cli/scaffold.md`](../spec/cli/scaffold.md).

## Layout

```
src/
  main.ts          process.argv in, exit code out
  registry.ts      the one list of subsystems
  run.ts           builds the command tree from the list, parses, returns an exit code
  subsystem/       types.ts: what a subsystem is
  error.ts         BotError: a message and an exit code
  utils/result.ts  Result and its ok and err factories
  client/          BotClient, the jj graph plus the patch log; checkRequirements
  jj/              runJj, the one place that starts jj; createJj binds it to a folder and environment
  scratch/         scratch(): a jj repository in a temp folder with a client and jj on it
  context/         what a command is given: folder, environment, output
  patch/           patches as Darcs has them, and the swap rule; no commands
  <subsystem>/     one folder per subsystem
```

## Patches

`patch/` is model code with no commands: `createPatchClient()` gives `diff`, `apply`, `invert`, `commute` and `sameEffect` over Darcs's patches (a hunk, an empty file added or removed, a whole-file change for a file that is not text). The brief, with what was decided, is [`../spec/cli/patch.md`](../spec/cli/patch.md).

`patches.diff('f', 'one', text('two'))` accepts a plain string on either side as shorthand for tagged text. Use `raw(bytes)` for a whole-file byte change or `fileContent(bytes)` to detect UTF-8 text. Successful application returns tagged content (`{ kind: 'text', text }` or `{ kind: 'raw', bytes }`), or `undefined` when the file is absent.

The tests in `src/patch/__tests__/darcs/` compare the hunks and swap results with Darcs's own answers for 300 pairs of edits. The cases in `cases.jsonl` run without Darcs. To record them again, run this from the CLI package with Darcs installed (`brew install darcs`):

```bash
RECORD_DARCS=1 npx vitest run src/patch/__tests__/darcs/record.test.ts
```

The property tests generate fresh cases on each run. When a law fails, fast-check prints a minimized `Counterexample` and a `seed` and `path`. To replay it, pass both to that property's `fc.assert` options. To keep the regression, copy the minimized inputs into a named test beside the affected operation or scenario, assert the expected result, and verify the test fails before applying the fix. The named test then runs regardless of the random seed or later changes to the generator.

## Adding a subsystem

A subsystem is a name and a `register` function that attaches its commands to the root with [commander](https://github.com/tj/commander.js). Give it a folder, export the subsystem from the folder's `index.ts`, and add it to the list in `src/registry.ts`. No other file changes.

```ts
// src/review/index.ts
import type { Subsystem } from '../subsystem/types.js';

export const review: Subsystem = {
	name: 'review',
	register(root, context) {
		const group = root.command('review').description('Mark hunks seen');
		group
			.command('seen')
			.argument('<hunk...>')
			.action((hunks: string[]) => {
				context.output.write(`${hunks.length} seen\n`);
			});
	},
};
```

Rules for a subsystem:

- **Use the context.** A command prints through `context.output` and reads the folder and environment from `context`. It never touches `process` or `console`, so a test can run it and read what it printed.
- **Throw `BotError` to stop.** `run` prints `error: <message>` on one line and returns the error's exit code. Do not call `process.exit`.
- **Commands call the model, never the reverse.** A subsystem that needs another's logic imports its model code, not its commands.
- **Arguments first, lists last.** A list option such as `--parents <branch...>` takes every word up to the next option, so write `bot branch depend add feat --parents main api --children ui`.
- **Hide a command from help** with `root.command('name', { hidden: true })`.

## Testing a command

```ts
const context = createMemoryContext({ cwd: '/repo' });
const exitCode = await run(['review', 'seen', 'r1'], context, [review]);
expect(context.stdout()).toBe('1 seen\n');
```

## Testing version control code

Tests call the client and check what it returns; the CLI is built on the same client. `scratch()` makes a jj repository in a temp folder, with the given files on `main` and jj reading only its own configuration (git's global ignore list still applies), and returns a client for it. `bot.jj(args)` runs jj there with that configuration and returns a `Result`; `await using` deletes the folder when the test ends, even when an assertion fails. Tests that need jj skip when `checkRequirements()` fails:

```ts
const requirements = await checkRequirements();

describe.skipIf(!requirements.ok)('branches', () => {
	it('…', async () => {
		await using bot = await scratch({ files: { 'f.txt': 'a\nb\n' } });
		expect(await bot.jj(['file', 'show', '-r', 'main', 'f.txt'])).toEqual(
			ok('a\nb\n'),
		);
	});
});
```

## Running it

`bot` is not on PATH and is tried only in scratch repositories; `ojj` remains the tool for this repository. After `npm run build` at the repository root:

```bash
node apps/bottega/cli/dist/main.js --help
```

## Start time

`bot` will be called by a hook on every tool call, so its cold start is tracked here. Each later lane that adds commands should measure again and add a row.

| Date | What was registered | `bot --help` | Bare `node -e ""` |
| --- | --- | --- | --- |
| 2026-12-04 | Empty registry, commander 15.1.0 | 34.2 ms | 20.7 ms |

Measured as the median of 30 runs after 3 warm-up runs, each started with `spawnSync`, on an Apple M2 Pro with Node 22.19.0, with the machine under heavy load (load average 23).
