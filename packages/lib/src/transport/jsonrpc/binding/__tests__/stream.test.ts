import { describe, expect, it, vi } from 'vitest';
import { namespace, stream } from '../../../../proxy/index.js';
import { createDuplexPair } from '../../../in-memory/index.js';
import { bindPeers, flush } from './bind-peers.js';

const descriptor = namespace({
	pipe: stream<string, string>(),
});

function bind() {
	const pair = createDuplexPair<string>();
	const dispose = vi.fn(() => pair.a.dispose());
	const peers = bindPeers(descriptor, {
		pipe: { ...pair.a, dispose },
	});
	return { ...peers, local: pair.b, dispose };
}

describe('JSON-RPC stream()', () => {
	it('carries chunks in both directions in order', async () => {
		const { remote, local } = bind();
		const toClient = local.writable.getWriter();
		const fromClient = local.readable.getReader();
		const clientWriter = remote.pipe.writable.getWriter();
		const clientReader = remote.pipe.readable.getReader();

		await toClient.write('a');
		await toClient.write('b');
		await clientWriter.write('x');
		await clientWriter.write('y');

		expect((await clientReader.read()).value).toBe('a');
		expect((await clientReader.read()).value).toBe('b');
		expect((await fromClient.read()).value).toBe('x');
		expect((await fromClient.read()).value).toBe('y');
	});

	it('delivers chunks written before the client attached', async () => {
		const pair = createDuplexPair<string>();
		const writer = pair.b.writable.getWriter();
		await writer.write('early');

		const { remote } = bindPeers(descriptor, { pipe: pair.a });

		expect((await remote.pipe.readable.getReader().read()).value).toBe('early');
	});

	it('disposes the server transport once when the client closes', async () => {
		const { remote, dispose } = bind();

		await remote.pipe.writable.close();
		await flush();

		expect(dispose).toHaveBeenCalledOnce();
	});

	it('ends the client readable when the server transport ends', async () => {
		const { remote, local } = bind();
		const reader = remote.pipe.readable.getReader();
		await flush();

		await local.writable.close();

		expect((await reader.read()).done).toBe(true);
	});

	it('rejects writes after the stream closed', async () => {
		const { remote } = bind();

		await remote.pipe.dispose();

		await expect(
			remote.pipe.writable.getWriter().write('late'),
		).rejects.toThrow();
	});

	it('disposes the server transport when the server closes', async () => {
		const { remote, closeServer, dispose } = bind();
		const reader = remote.pipe.readable.getReader();
		await flush();

		await closeServer();

		expect(dispose).toHaveBeenCalled();
		expect((await reader.read()).done).toBe(true);
	});
});
