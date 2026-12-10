import { describe, expect, it, vi } from 'vitest';
import { namespace, on } from '../../../../proxy/index.js';
import { bindPeers, flush } from './bind-peers.js';

const descriptor = namespace({
	onTick: on<number>(),
});

function bind() {
	const listeners = new Set<(data: number) => void>();
	const unsubscribed = vi.fn();
	const peers = bindPeers(descriptor, {
		onTick(callback) {
			listeners.add(callback);
			callback(0);
			return () => {
				listeners.delete(callback);
				unsubscribed();
			};
		},
	});
	const emit = (value: number) => {
		for (const listener of listeners) listener(value);
	};
	return { ...peers, emit, unsubscribed };
}

describe('JSON-RPC on()', () => {
	it('delivers pushes in order, including one made during subscribe', async () => {
		const { remote, emit } = bind();
		const seen: number[] = [];

		remote.onTick((value) => seen.push(value));
		await flush();
		emit(1);
		emit(2);
		await flush();

		expect(seen).toEqual([0, 1, 2]);
	});

	it('keeps subscriptions independent', async () => {
		const { remote, emit } = bind();
		const first: number[] = [];
		const second: number[] = [];

		const stopFirst = remote.onTick((value) => first.push(value));
		remote.onTick((value) => second.push(value));
		await flush();
		stopFirst();
		await flush();
		emit(7);
		await flush();

		expect(first).toEqual([0]);
		expect(second).toEqual([0, 7]);
	});

	it('unsubscribes on the server when the client unsubscribes', async () => {
		const { remote, unsubscribed } = bind();

		const stop = remote.onTick(() => {});
		await flush();
		stop();
		await flush();

		expect(unsubscribed).toHaveBeenCalledOnce();
	});

	it('keeps delivering after the client callback throws', async () => {
		const { remote, emit, unsubscribed } = bind();
		const reported = vi.spyOn(console, 'error').mockImplementation(() => {});
		const seen: number[] = [];

		remote.onTick((value) => {
			seen.push(value);
			throw new Error('listener failed');
		});
		await flush();
		emit(1);
		await flush();

		expect(seen).toEqual([0, 1]);
		expect(unsubscribed).not.toHaveBeenCalled();
		expect(reported).toHaveBeenCalledTimes(2);
		reported.mockRestore();
	});

	it('unsubscribes live subscriptions when the server closes', async () => {
		const { remote, closeServer, unsubscribed } = bind();

		remote.onTick(() => {});
		await flush();
		await closeServer();

		expect(unsubscribed).toHaveBeenCalledOnce();
	});
});
