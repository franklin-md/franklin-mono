import { describe, expect, it } from 'vitest';
import {
	event,
	method,
	namespace,
	notification,
} from '../../../../proxy/index.js';
import { bindPeers } from './bind-peers.js';

const descriptor = namespace({
	hang: method<() => Promise<never>>(),
	ticks: event<() => AsyncIterable<number>>(),
	ping: notification<() => Promise<void>>(),
});

function bind() {
	return bindPeers(descriptor, {
		hang: () => new Promise<never>(() => {}),
		async *ticks() {
			yield 1;
		},
		async ping() {},
	});
}

describe('JSON-RPC peer close', () => {
	it('rejects pending and later calls when the remote peer closes', async () => {
		const { remote, closeServer } = bind();
		const pending = remote.hang();

		await closeServer();

		await expect(pending).rejects.toThrow('Connection closed');
		await expect(remote.hang()).rejects.toThrow('Connection closed');
	});

	it('rejects events opened after the remote peer closes', async () => {
		const { remote, closeServer } = bind();

		await closeServer();

		await expect(remote.ticks()[Symbol.asyncIterator]().next()).rejects.toThrow(
			'Connection closed',
		);
	});

	it('rejects notifications sent after the remote peer closes', async () => {
		const { remote, closeServer } = bind();

		await closeServer();

		await expect(remote.ping()).rejects.toThrow('Connection closed');
	});
});
