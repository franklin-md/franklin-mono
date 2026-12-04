import { tmpdir } from 'node:os';

import { runJj } from '../jj/run.js';
import type { JjEnv } from '../jj/types.js';
import { err, ok } from '../result/factory.js';
import type { Result } from '../result/types.js';
import type { MissingRequirement, Requirements } from './types.js';

// Whether this machine has what the client needs: for now only jj. Tests that
// need jj skip when this fails. Later jj may be bundled with `bot`, or
// `bot init` may download it (the person, 2026-12-04: "we should bundle up
// Jiu Jitsu into the CLI so that it always has it. Or maybe like the init step
// always ensures that it's downloaded").
export async function checkRequirements(
	env: JjEnv = process.env,
): Promise<Result<Requirements, MissingRequirement>> {
	const version = await runJj(['--version'], { cwd: tmpdir(), env });
	if (!version.ok) {
		return err({
			name: 'jj',
			reason:
				version.error.kind === 'not-found'
					? 'jj is not on the PATH'
					: `jj --version failed: ${version.error.stderr.trim()}`,
		});
	}
	return ok({ jj: { version: version.value.trim() } });
}
