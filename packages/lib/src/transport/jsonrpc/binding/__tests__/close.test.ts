import { describe, expect, it } from 'vitest';
import { method, namespace } from '../../../../proxy/index.js';
import { bindPeers } from './bind-peers.js';

const descriptor = namespace({
	hang: method<() => Promise<never>>(),
});

describe('JSON-RPC peer close', () => {
	it('rejects pending and later calls when the remote peer closes', async () => {
		const { remote, closeServer } = bindPeers(descriptor, {
			hang: () => new Promise<never>(() => {}),
		});
		const pending = remote.hang();

		await closeServer();

		await expect(pending).rejects.toThrow('Connection closed');
		await expect(remote.hang()).rejects.toThrow('Connection closed');
	});
});
