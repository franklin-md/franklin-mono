import { EventEmitter } from 'node:events';

import type { WebContents } from 'electron';

import type { IpcBridge } from '../../shared/ipc/bridge.js';

type Listener = (event: unknown, packet: unknown) => void;

// An in-memory stand-in for one window's IPC pipe. Packets are cloned and
// delivered asynchronously in order, as Electron does.
export function createMemoryIpc() {
	const events = new EventEmitter();
	const mainListeners = new Map<string, Set<Listener>>();
	let rendererListeners = new Set<(packet: unknown) => void>();
	let destroyed = false;

	const webContents = Object.assign(events, {
		ipc: {
			on(channel: string, listener: Listener) {
				const listeners = mainListeners.get(channel) ?? new Set();
				listeners.add(listener);
				mainListeners.set(channel, listeners);
			},
			removeListener(channel: string, listener: Listener) {
				mainListeners.get(channel)?.delete(listener);
			},
		},
		send(_channel: string, packet: unknown) {
			if (destroyed) throw new TypeError('Object has been destroyed');
			const document = rendererListeners;
			const copy = structuredClone(packet);
			queueMicrotask(() => {
				for (const listener of document) listener(copy);
			});
		},
		isDestroyed: () => destroyed,
	}) as unknown as WebContents;

	return {
		webContents,

		bridge(channel: string): IpcBridge {
			const document = rendererListeners;
			return {
				send(packet) {
					const copy = structuredClone(packet);
					queueMicrotask(() => {
						for (const listener of mainListeners.get(channel) ?? []) {
							listener({}, copy);
						}
					});
				},
				subscribe(listener) {
					document.add(listener);
					return () => document.delete(listener);
				},
			};
		},

		// A reload discards the old document's listeners.
		reload() {
			rendererListeners = new Set();
		},

		destroy() {
			destroyed = true;
			events.emit('destroyed');
		},
	};
}
