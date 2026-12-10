import { ipcRenderer } from 'electron';

import type { IpcBridge } from '../shared/ipc/bridge.js';

export function bindPreloadIpc(channel: string): IpcBridge {
	return {
		send(packet) {
			ipcRenderer.send(channel, packet);
		},

		subscribe(listener) {
			const handler = (_event: Electron.IpcRendererEvent, packet: unknown) => {
				listener(packet);
			};
			ipcRenderer.on(channel, handler);
			return () => {
				ipcRenderer.removeListener(channel, handler);
			};
		},
	};
}
