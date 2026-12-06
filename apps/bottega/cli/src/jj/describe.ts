import type { JjFailure } from './types.js';

export function describeJjFailure(failure: JjFailure): string {
	switch (failure.kind) {
		case 'no-jj':
			return 'jj is not on the PATH';
		case 'no-workspace':
			return `no jj workspace at ${failure.folder}`;
		case 'failed':
			return `jj ${failure.args.join(' ')} failed: ${failure.reason ?? failure.stderr.trim()}`;
	}
}
