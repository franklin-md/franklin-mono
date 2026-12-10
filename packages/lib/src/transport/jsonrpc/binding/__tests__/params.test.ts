import { describe, expect, it, vi } from 'vitest';
import {
	bindClient,
	event,
	method,
	namespace,
} from '../../../../proxy/index.js';
import { JsonRpcProxyRuntime } from '../index.js';
import { bindPeers } from './bind-peers.js';

const descriptor = namespace({
	join: method<(...parts: string[]) => Promise<string>>(),
	write: method<(path: string, bytes: Uint8Array) => Promise<number>>(),
	count: method<(items: string[]) => Promise<number>>(),
	now: method<() => Promise<number>>(),
	range: event<(from: number, to: number) => AsyncIterable<number>>(),
});

function bind() {
	const now = vi.fn(async (...args: unknown[]) => args.length);
	const peers = bindPeers(descriptor, {
		join: async (...parts) => parts.join('/'),
		write: async (path, bytes) => path.length + bytes.byteLength,
		count: async (items) => items.length,
		now,
		async *range(from, to) {
			for (let i = from; i < to; i++) yield i;
		},
	});
	return { ...peers, now };
}

describe('JSON-RPC params', () => {
	it('passes every positional argument to a method', async () => {
		const { remote } = bind();

		expect(await remote.join('a', 'b', 'c')).toBe('a/b/c');
		expect(await remote.write('ab', new Uint8Array([1, 2, 3]))).toBe(5);
	});

	it('keeps a single array argument as one argument', async () => {
		const { remote } = bind();

		expect(await remote.count(['x', 'y'])).toBe(2);
	});

	it('calls a zero-argument method with no arguments', async () => {
		const { remote, now } = bind();

		expect(await remote.now()).toBe(0);
		expect(now).toHaveBeenCalledWith();
	});

	it('passes every positional argument to an event', async () => {
		const { remote } = bind();

		const seen: number[] = [];
		for await (const value of remote.range(2, 5)) seen.push(value);

		expect(seen).toEqual([2, 3, 4]);
	});

	it('sends every call by position, including a single object', () => {
		const send = vi.fn();
		const remote = bindClient(
			namespace({ add: method<(...args: unknown[]) => Promise<void>>() }),
			new JsonRpcProxyRuntime(send),
		);

		void remote.add({ a: 1 });
		void remote.add('x', 2);
		void remote.add();

		expect(
			send.mock.calls.map(([msg]) => (msg as { params: unknown }).params),
		).toEqual([[{ a: 1 }], ['x', 2], []]);
	});
});
