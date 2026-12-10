import { describe, expect, it } from 'vitest';
import { event, method, namespace } from '@franklin/lib';
import { bindPeers } from './bind-peers.js';

const serverDescriptor = namespace({
	inspect:
		method<
			(params: {
				readonly items: string[];
			}) => Promise<{ readonly items: string[] }>
		>(),
	stream:
		event<
			(params: {
				readonly topic: string[];
			}) => AsyncIterable<{ readonly items: string[] }>
		>(),
});

describe('JSON-RPC boundary cloning', () => {
	// Without a clone at the RPC boundary, local in-memory peers share nested
	// arrays and objects by reference. That leaks mutation across sides and, in
	// Mini-ACP, can alias `messages` between app and agent trackers.
	it('clones request params and method results across local peers', async () => {
		let seenParams:
			| {
					readonly items: string[];
			  }
			| undefined;
		let returnedResult:
			| {
					readonly items: string[];
			  }
			| undefined;

		const peers = bindPeers(serverDescriptor, {
			async inspect(params) {
				seenParams = params;
				returnedResult = { items: ['server'] };
				return returnedResult;
			},
			async *stream() {},
		});

		const payload = { items: ['client'] };
		const resultPromise = peers.remote.inspect(payload);
		payload.items.push('mutated-after-send');

		const result = await resultPromise;

		expect(seenParams).toEqual({ items: ['client'] });
		expect(seenParams).not.toBe(payload);
		expect(seenParams!.items).not.toBe(payload.items);

		expect(result).toEqual({ items: ['server'] });
		expect(result).not.toBe(returnedResult);
		expect(result.items).not.toBe(returnedResult!.items);

		await Promise.allSettled([peers.closeClient(), peers.closeServer()]);
	});

	it('clones streamed event payloads across local peers', async () => {
		let emitted:
			| {
					readonly items: string[];
			  }
			| undefined;

		const peers = bindPeers(serverDescriptor, {
			async inspect() {
				return { items: [] };
			},
			async *stream() {
				emitted = { items: ['stream-update'] };
				yield emitted;
			},
		});

		const iterable = peers.remote.stream({ topic: ['topic'] });
		const iterator = iterable[Symbol.asyncIterator]();
		const first = await iterator.next();

		expect(first.done).toBe(false);
		if (first.done) {
			throw new Error('Expected a streamed update');
		}
		expect(first.value).toEqual({ items: ['stream-update'] });
		expect(first.value).not.toBe(emitted);
		expect(first.value.items).not.toBe(emitted!.items);

		await Promise.allSettled([peers.closeClient(), peers.closeServer()]);
	});
});
