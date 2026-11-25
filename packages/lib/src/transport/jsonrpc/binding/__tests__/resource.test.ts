import { describe, expect, it, vi } from 'vitest';
import {
	method,
	namespace,
	on,
	resource,
	stream,
} from '../../../../proxy/index.js';
import { createDuplexPair } from '../../../in-memory/index.js';
import { RpcError } from '../../errors.js';
import { MODES, bindPeers, flush } from './bind-peers.js';

class Counter {
	private value: number;
	readonly disposed = vi.fn();

	constructor(start: number) {
		this.value = start;
	}

	async increment(by: number, times: number): Promise<number> {
		this.value += by * times;
		return this.value;
	}

	async dispose(): Promise<void> {
		this.disposed();
	}
}

const counterDescriptor = namespace({
	counter: resource(
		namespace({
			increment: method<(by: number, times: number) => Promise<number>>(),
		}),
	),
});

describe.each(MODES)('JSON-RPC resource() (%s)', (mode) => {
	function bindCounters() {
		const instances: Counter[] = [];
		const peers = bindPeers(
			counterDescriptor,
			{
				counter: async (start: number) => {
					const instance = new Counter(start);
					instances.push(instance);
					return instance;
				},
			},
			mode,
		);
		return { ...peers, instances };
	}

	it('keeps leases isolated and preserves this-binding', async () => {
		const { remote } = bindCounters();

		const a = await remote.counter(10);
		const b = await remote.counter(100);

		expect(await a.increment(1, 2)).toBe(12);
		expect(await b.increment(5, 1)).toBe(105);
		expect(await a.increment(1, 1)).toBe(13);
	});

	it('disposes the instance once and rejects later calls', async () => {
		const { remote, instances } = bindCounters();
		const lease = await remote.counter(0);

		await lease.dispose();
		await lease.dispose();

		expect(instances[0]?.disposed).toHaveBeenCalledOnce();
		await expect(lease.increment(1, 1)).rejects.toBeInstanceOf(RpcError);
	});

	it('rejects connect when the factory fails', async () => {
		const { remote } = bindPeers(
			counterDescriptor,
			{
				counter: async () => {
					throw new Error('no capacity');
				},
			},
			mode,
		);

		await expect(remote.counter(0)).rejects.toThrow('no capacity');
	});

	it('disposes live leases when the server closes', async () => {
		const { remote, instances, closeServer } = bindCounters();
		await remote.counter(0);
		await remote.counter(1);

		await closeServer();

		expect(instances.map((i) => i.disposed.mock.calls.length)).toEqual([1, 1]);
	});

	it('rejects lease calls made after the client closed', async () => {
		const { remote, closeClient } = bindCounters();
		const lease = await remote.counter(0);

		await closeClient();

		await expect(lease.dispose()).rejects.toThrow('Connection closed');
	});
});

describe.each(MODES)('JSON-RPC resource(stream()) (%s)', (mode) => {
	const descriptor = namespace({
		spawn: resource(stream<string, string>()),
	});

	function bind() {
		const disposed = vi.fn();
		const locals: Array<ReturnType<typeof createDuplexPair<string>>['b']> = [];
		const peers = bindPeers(
			descriptor,
			{
				spawn: async () => {
					const pair = createDuplexPair<string>();
					locals.push(pair.b);
					// The process speaks first, before the client has the lease.
					void pair.b.writable.getWriter().write('ready');
					return {
						...pair.a,
						dispose: async () => {
							disposed();
							await pair.a.dispose();
						},
					};
				},
			},
			mode,
		);
		return { ...peers, disposed, locals };
	}

	it('delivers data written before the client held the lease', async () => {
		const { remote } = bind();

		const lease = await remote.spawn();

		expect((await lease.readable.getReader().read()).value).toBe('ready');
	});

	it('carries client writes to the instance', async () => {
		const { remote, locals } = bind();
		const lease = await remote.spawn();

		await lease.writable.getWriter().write('ping');

		expect((await locals[0]?.readable.getReader().read())?.value).toBe('ping');
	});

	it('kills the lease when the client closes the stream', async () => {
		const { remote, disposed } = bind();
		const lease = await remote.spawn();

		await lease.writable.close();
		await flush();

		expect(disposed).toHaveBeenCalledOnce();
	});

	it('ends the client stream when the lease is disposed', async () => {
		const { remote, disposed } = bind();
		const lease = await remote.spawn();
		const reader = lease.readable.getReader();
		await reader.read();

		await lease.dispose();

		expect(disposed).toHaveBeenCalledOnce();
		expect((await reader.read()).done).toBe(true);
	});
});

describe.each(MODES)('JSON-RPC resource(namespace(on())) (%s)', (mode) => {
	const descriptor = namespace({
		listen: resource(
			namespace({
				onRequest: on<string>(),
				respond: method<(id: string, status: number) => Promise<string>>(),
			}),
		),
	});

	it('pushes within a lease and unsubscribes when it is disposed', async () => {
		const unsubscribed = vi.fn();
		let push: ((data: string) => void) | undefined;
		const { remote } = bindPeers(
			descriptor,
			{
				listen: async () => ({
					onRequest(callback: (data: string) => void) {
						push = callback;
						return unsubscribed;
					},
					respond: async (id: string, status: number) => `${id}:${status}`,
					dispose: async () => {},
				}),
			},
			mode,
		);
		const lease = await remote.listen();
		const seen: string[] = [];

		lease.onRequest((data) => seen.push(data));
		await flush();
		push?.('req-1');
		await flush();

		expect(seen).toEqual(['req-1']);
		expect(await lease.respond('req-1', 200)).toBe('req-1:200');

		await lease.dispose();

		expect(unsubscribed).toHaveBeenCalledOnce();
	});
});
