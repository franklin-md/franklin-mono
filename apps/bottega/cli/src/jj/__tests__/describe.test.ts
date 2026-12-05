import { describe, expect, it } from 'vitest';

import { describeJjFailure } from '../describe.js';

describe('describeJjFailure', () => {
	it('says jj is missing', () => {
		expect(describeJjFailure({ kind: 'no-jj' })).toBe('jj is not on the PATH');
	});

	it('names the folder with no workspace', () => {
		expect(
			describeJjFailure({ kind: 'no-workspace', folder: '/tmp/repo' }),
		).toBe('no jj workspace at /tmp/repo');
	});

	it('gives the command and what jj said', () => {
		expect(
			describeJjFailure({
				kind: 'failed',
				args: ['log', '-r', 'nope'],
				exitCode: 1,
				reason: undefined,
				stderr: "Error: Revision `nope` doesn't exist\n",
			}),
		).toBe("jj log -r nope failed: Error: Revision `nope` doesn't exist");
	});

	it("gives Node's reason when jj did not exit on its own", () => {
		expect(
			describeJjFailure({
				kind: 'failed',
				args: ['file', 'show', 'big.txt'],
				exitCode: undefined,
				reason: 'stdout maxBuffer length exceeded',
				stderr: '',
			}),
		).toBe('jj file show big.txt failed: stdout maxBuffer length exceeded');
	});
});
