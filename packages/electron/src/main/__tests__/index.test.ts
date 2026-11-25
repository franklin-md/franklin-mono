import {
	FILESYSTEM_ALLOW_ALL,
	MemoryOsInfo,
	type AbsolutePath,
	type Filesystem,
} from '@franklin/lib';
import type { Platform } from '@franklin/agent';
import { namespace } from '@franklin/lib/proxy';
import {
	bindJsonRpcClient,
	createDuplexPair,
	type JsonRpcMessage,
} from '@franklin/lib/transport';
import { describe, expect, it, vi } from 'vitest';

import { FRANKLIN_PROXY_CHANNEL } from '../../shared/channels.js';
import { connectIpcDuplex } from '../../shared/ipc/connect.js';
import { schema } from '../../shared/schema.js';
import { initializeMain } from '../index.js';
import { createMemoryIpc } from './memory-ipc.js';

const noop = async () => {};

function flush(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}

function createFilesystem(label: string): Filesystem {
	const files = new Map<string, Uint8Array>();
	return {
		readFile: async (path) => files.get(path) ?? new Uint8Array(),
		writeFile: async (path, content) => {
			files.set(
				path,
				typeof content === 'string'
					? new TextEncoder().encode(content)
					: content,
			);
		},
		mkdir: noop,
		access: noop,
		stat: async () => ({ isFile: true, isDirectory: false }),
		readdir: async () => [label],
		exists: async () => true,
		glob: async () => [],
		deleteFile: noop,
		resolve: async (...paths: string[]) => paths.join('/') as AbsolutePath,
	};
}

function createPlatform(label = 'main') {
	const environmentDisposed = vi.fn();
	const spawnDisposed = vi.fn();
	const unsubscribed = vi.fn();
	const agents: Array<ReturnType<typeof createDuplexPair<unknown>>['b']> = [];
	let pushRequest: ((request: unknown) => void) | undefined;

	const platform = {
		spawn: async () => {
			const pair = createDuplexPair<unknown>();
			agents.push(pair.b);
			return {
				...pair.a,
				dispose: async () => {
					spawnDisposed();
					await pair.a.dispose();
				},
			};
		},
		environment: async () => ({
			filesystem: createFilesystem(`${label}-env`),
			process: {
				exec: async () => ({ exit_code: 0, stdout: '', stderr: '' }),
			},
			web: {
				fetch: async () => {
					throw new Error('not implemented');
				},
			},
			osInfo: new MemoryOsInfo(),
			config: async () => ({
				fsConfig: {
					cwd: '/tmp' as AbsolutePath,
					permissions: FILESYSTEM_ALLOW_ALL,
				},
				netConfig: { allowedDomains: [], deniedDomains: [] },
			}),
			reconfigure: noop,
			dispose: async () => {
				environmentDisposed();
			},
		}),
		os: {
			process: {
				exec: async () => ({ exit_code: 0, stdout: '', stderr: '' }),
			},
			filesystem: createFilesystem(label),
			osInfo: new MemoryOsInfo(),
			openExternal: noop,
			net: {
				listenLoopback: async () => ({
					getRedirectUri: async () => 'http://127.0.0.1:1/callback',
					onRequest(callback: (request: unknown) => void) {
						pushRequest = callback;
						return unsubscribed;
					},
					respond: async () => {},
					dispose: noop,
				}),
				fetch: async () => {
					throw new Error('offline');
				},
			},
		},
		ai: {
			getApiKeyProviders: async () => [],
		},
	} as unknown as Platform;

	return {
		platform,
		agents,
		environmentDisposed,
		spawnDisposed,
		unsubscribed,
		pushRequest: (request: unknown) => pushRequest?.(request),
	};
}

function connectRenderer(ipc: ReturnType<typeof createMemoryIpc>): Platform {
	const binding = bindJsonRpcClient({
		duplex: connectIpcDuplex<JsonRpcMessage>(
			ipc.bridge(FRANKLIN_PROXY_CHANNEL),
		),
		server: schema,
		client: namespace({}),
	});
	binding.bind({});
	return binding.remote as Platform;
}

function setup() {
	const ipc = createMemoryIpc();
	const main = createPlatform();
	const handle = initializeMain(ipc.webContents, main.platform);
	return { ipc, handle, ...main, renderer: connectRenderer(ipc) };
}

describe('initializeMain', () => {
	it('serves multi-argument methods and binary payloads', async () => {
		const { renderer } = setup();
		const path = '/tmp/a.bin' as AbsolutePath;

		await renderer.os.filesystem.writeFile(path, new Uint8Array([1, 2, 3]));

		expect(await renderer.os.filesystem.readFile(path)).toEqual(
			new Uint8Array([1, 2, 3]),
		);
		expect(await renderer.os.filesystem.resolve('a', 'b', 'c')).toBe('a/b/c');
	});

	it('rejects with the message thrown by the platform', async () => {
		const { renderer } = setup();

		await expect(
			renderer.os.net.fetch({ url: 'https://example.com' } as never),
		).rejects.toThrow('offline');
	});

	it('serves an environment lease and disposes it once', async () => {
		const { renderer, environmentDisposed } = setup();

		const environment = await renderer.environment({} as never);

		expect(await environment.filesystem.readdir('/' as AbsolutePath)).toEqual([
			'main-env',
		]);

		await environment.dispose();

		expect(environmentDisposed).toHaveBeenCalledOnce();
	});

	it('carries the spawned agent stream in both directions', async () => {
		const { renderer, agents, spawnDisposed } = setup();

		const agent = await renderer.spawn();
		const writer = agent.writable.getWriter();
		const reader = agent.readable.getReader();
		await writer.write({ ping: 1 } as never);
		await agents[0]?.writable.getWriter().write({ pong: 1 });

		expect((await agents[0]?.readable.getReader().read())?.value).toEqual({
			ping: 1,
		});
		expect((await reader.read()).value).toEqual({ pong: 1 });

		await agent.dispose();

		expect(spawnDisposed).toHaveBeenCalledOnce();
		expect((await reader.read()).done).toBe(true);
	});

	it('pushes loopback requests and unsubscribes with the lease', async () => {
		const { renderer, pushRequest, unsubscribed } = setup();
		const listener = await renderer.os.net.listenLoopback({} as never);
		const seen: unknown[] = [];

		listener.onRequest((request) => seen.push(request));
		await flush();
		pushRequest({ id: 'req-1' });
		await flush();

		expect(seen).toEqual([{ id: 'req-1' }]);

		await listener.dispose();

		expect(unsubscribed).toHaveBeenCalledOnce();
	});

	it('disposes the previous document leases on reload', async () => {
		const { ipc, renderer, environmentDisposed } = setup();
		await renderer.environment({} as never);

		ipc.reload();
		const reloaded = connectRenderer(ipc);

		expect(await reloaded.os.filesystem.readdir('/' as AbsolutePath)).toEqual([
			'main',
		]);
		expect(environmentDisposed).toHaveBeenCalledOnce();
	});

	it('disposes leases when the window is destroyed', async () => {
		const { ipc, renderer, spawnDisposed } = setup();
		await renderer.spawn();

		ipc.destroy();
		await flush();

		expect(spawnDisposed).toHaveBeenCalledOnce();
	});

	it('rejects pending renderer calls when main disposes', async () => {
		const { handle, renderer, spawnDisposed } = setup();
		await renderer.spawn();
		await flush();

		await handle.dispose();
		await flush();

		expect(spawnDisposed).toHaveBeenCalledOnce();
		await expect(renderer.ai.getApiKeyProviders()).rejects.toThrow(
			'Connection closed',
		);
	});

	it('serves each window from its own platform', async () => {
		const first = createMemoryIpc();
		const second = createMemoryIpc();
		initializeMain(first.webContents, createPlatform('first').platform);
		initializeMain(second.webContents, createPlatform('second').platform);

		const root = '/' as AbsolutePath;

		expect(await connectRenderer(first).os.filesystem.readdir(root)).toEqual([
			'first',
		]);
		expect(await connectRenderer(second).os.filesystem.readdir(root)).toEqual([
			'second',
		]);
	});
});
