import { describe, expect, it } from 'vitest';
import {
	isNamespaceDescriptor,
	isOnDescriptor,
	isResourceDescriptor,
	isStreamDescriptor,
} from '@franklin/lib/proxy';

import { schema } from '../schema.js';

describe('schema', () => {
	it('captures environment and spawn as proxy descriptors', () => {
		const spawn = schema.shape.spawn;
		const environment = schema.shape.environment;
		expect(spawn).toBeDefined();
		expect(environment).toBeDefined();
		expect(isResourceDescriptor(spawn) && isStreamDescriptor(spawn.inner)).toBe(
			true,
		);
		expect(
			isResourceDescriptor(environment) &&
				isNamespaceDescriptor(environment.inner),
		).toBe(true);
		expect(isNamespaceDescriptor(schema)).toBe(true);
		expect('createFlow' in schema.shape).toBe(false);
	});

	it('exposes os.net.listenLoopback as a namespace resource', () => {
		const os = schema.shape.os;
		if (!isNamespaceDescriptor(os)) {
			throw new Error('Expected schema.os to be a namespace');
		}
		const net = os.shape.net;
		if (!isNamespaceDescriptor(net)) {
			throw new Error('Expected schema.os.net to be a namespace');
		}
		const listenLoopback = net.shape.listenLoopback;
		if (
			!isResourceDescriptor(listenLoopback) ||
			!isNamespaceDescriptor(listenLoopback.inner)
		) {
			throw new Error(
				'Expected os.net.listenLoopback to be a namespace resource',
			);
		}
		const inner = listenLoopback.inner.shape;
		expect(inner.getRedirectUri).toBeDefined();
		expect(isOnDescriptor(inner.onRequest)).toBe(true);
		expect(inner.respond).toBeDefined();
	});
});
