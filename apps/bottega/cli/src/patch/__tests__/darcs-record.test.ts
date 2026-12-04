import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { createPatchClient } from '../client.js';
import type { Content, Patch } from '../types.js';
import { edits, path } from './arbitraries.js';
import type { DarcsCase, DarcsCasesHeader, DarcsHunk } from './darcs-cases.js';
import { casesFile } from './darcs-cases.js';

// Records Darcs's answers into darcs-cases.jsonl. It needs Darcs
// (`brew install darcs`) and runs only when asked:
//
//   RECORD_DARCS=1 npx vitest run src/patch/__tests__/darcs-record.test.ts
//
// How Darcs is asked (tried on 2026-12-04 with darcs 2.18.5, about 1 s a
// case): record a base, then p, then q, each from the texts; obliterate p in
// a clone. If q went with it, q depends on p and they do not swap. Otherwise
// pull p back, and Darcs stores q′ and p′. Darcs makes its own hunks from the
// texts, so each case's lines are all distinct (see `edits`) and the
// comparison also checks that our diff finds the hunks Darcs finds.
const seed = 20261204;
const count = 300;
const parallel = 8;
const exec = promisify(execFile);
const env = {
	...process.env,
	DARCS_EMAIL: 'bot-patch <cases@example.invalid>',
};
const patches = createPatchClient();

async function darcs(cwd: string, ...args: string[]): Promise<string> {
	const { stdout } = await exec('darcs', args, { cwd, env });
	return stdout;
}

// `darcs log -v` prints a hunk as "hunk ./f <line>" and then "-old" and
// "+new" lines, each indented by four spaces.
async function hunkOf(repo: string, name: string): Promise<DarcsHunk> {
	const log = await darcs(repo, 'log', '-v', '--patches', `^${name}$`);
	const hunks: { line: number; old: string[]; new: string[] }[] = [];
	for (const line of log.split('\n')) {
		const body = line.slice(4);
		const start = /^hunk \.\/\S+ (\d+)$/.exec(body);
		const last = hunks.at(-1);
		if (start?.[1] !== undefined) {
			hunks.push({ line: Number(start[1]), old: [], new: [] });
		} else if (last !== undefined && body.startsWith('-')) {
			last.old.push(body.slice(1));
		} else if (last !== undefined && body.startsWith('+')) {
			last.new.push(body.slice(1));
		}
	}
	const [hunk, ...more] = hunks;
	if (hunk === undefined || more.length > 0) {
		throw new Error(`expected one hunk in ${name}, got:\n${log}`);
	}
	return hunk;
}

async function ask(
	base: string,
	afterP: string,
	afterQ: string,
): Promise<DarcsCase> {
	const dir = await mkdtemp(join(tmpdir(), 'bot-patch-darcs-'));
	try {
		const repo = join(dir, 'r');
		const file = join(repo, path);
		await darcs(dir, 'init', '-q', '--repodir', 'r');
		await writeFile(file, base);
		await darcs(repo, 'add', '-q', path);
		await darcs(repo, 'record', '-q', '-a', '-m', 'base');
		await writeFile(file, afterP);
		await darcs(repo, 'record', '-q', '-a', '-m', 'p');
		await writeFile(file, afterQ);
		await darcs(repo, 'record', '-q', '-a', '-m', 'q');
		const p = await hunkOf(repo, 'p');
		const q = await hunkOf(repo, 'q');

		const moved = join(dir, 'm');
		await darcs(dir, 'clone', '-q', 'r', 'm');
		await darcs(moved, 'obliterate', '-q', '-a', '--patches', '^p$');
		const left = await darcs(moved, 'log', '--patches', '^q$');
		if (!left.includes('* q')) {
			return { base, afterP, afterQ, p, q, darcs: { kind: 'conflict' } };
		}
		await darcs(moved, 'pull', '-q', '-a', '../r', '--patches', '^p$');
		return {
			base,
			afterP,
			afterQ,
			p,
			q,
			darcs: {
				kind: 'swapped',
				q: await hunkOf(moved, 'q'),
				p: await hunkOf(moved, 'p'),
			},
		};
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
}

function text(content: Content | undefined, patch: Patch): string {
	const result = patches.apply(content, patch);
	if (!result.applies || typeof result.content !== 'string') {
		throw new Error(
			`the generated patch does not apply: ${JSON.stringify(patch)}`,
		);
	}
	return result.content;
}

describe.runIf(process.env.RECORD_DARCS === '1')(
	'recording Darcs’s answers',
	() => {
		it('asks Darcs about random pairs of hunks and writes darcs-cases.jsonl', async () => {
			const version = (await darcs(tmpdir(), '--version')).trim();
			const samples = fc.sample(edits(['p', 'q']), { seed, numRuns: count });
			const cases: DarcsCase[] = [];
			for (let start = 0; start < samples.length; start += parallel) {
				const batch = samples
					.slice(start, start + parallel)
					.map(({ base, hunks }) => {
						const [p, q] = hunks;
						if (p === undefined || q === undefined) {
							throw new Error('edits gave fewer than two hunks');
						}
						const afterP = text(base, p);
						return ask(base, afterP, text(afterP, q));
					});
				cases.push(...(await Promise.all(batch)));
			}
			const header: DarcsCasesHeader = { darcs: version, seed };
			const lines = [header, ...cases].map((entry) => JSON.stringify(entry));
			await writeFile(casesFile, `${lines.join('\n')}\n`);

			expect(cases).toHaveLength(count);
		}, 600_000);
	},
);
