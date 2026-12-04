import type { JjFailure } from './types.js';

export function describeJjFailure(failure: JjFailure): string {
	switch (failure.kind) {
		case 'not-found':
			return 'jj is not on the PATH';
		case 'failed':
			return `jj ${failure.args.join(' ')} failed: ${failure.stderr.trim()}`;
	}
}
