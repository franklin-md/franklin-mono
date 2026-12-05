import { tmpdir } from 'node:os';

import { createJj } from '../jj/create.js';
import { describeJjFailure } from '../jj/describe.js';
import type { JjEnv } from '../jj/types.js';
import { err, ok } from '../utils/result.js';
import type { Result } from '../utils/result.js';
import type { MissingRequirement, Requirements } from './types.js';

// Whether this machine has what the client needs: for now only jj. Tests that
// need jj skip when this fails. Later jj may be bundled with `bot`, or
// `bot init` may download it (the person, 2026-12-04: "we should bundle up
// Jiu Jitsu into the CLI so that it always has it. Or maybe like the init step
// always ensures that it's downloaded").
export async function checkRequirements(
	env: JjEnv = process.env,
): Promise<Result<Requirements, MissingRequirement>> {
	const version = await createJj(tmpdir(), env)(['--version']);
	if (!version.ok) {
		return err({ name: 'jj', reason: describeJjFailure(version.error) });
	}
	return ok({ jj: { version: version.value.trim() } });
}
