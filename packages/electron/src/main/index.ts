import type { Platform } from '@franklin/agent';
import { namespace } from '@franklin/lib/proxy';
import {
	bindJsonRpcServer,
	type JsonRpcMessage,
} from '@franklin/lib/transport';
import type { WebContents } from 'electron';

import { listenIpcDuplex } from './ipc/listen.js';
import { schema } from '../shared/schema.js';
import { FRANKLIN_PROXY_CHANNEL } from '../shared/channels.js';

export interface MainHandle {
	dispose(): Promise<void>;
}

/**
 * Serves `platform` to the renderer of `webContents`.
 *
 * Call this before the window loads its page: the renderer connects as soon
 * as it asks for the platform.
 */
export function initializeMain(
	webContents: WebContents,
	platform: Platform,
): MainHandle {
	const dispose = listenIpcDuplex<JsonRpcMessage>(
		webContents,
		FRANKLIN_PROXY_CHANNEL,
		(duplex) => {
			const binding = bindJsonRpcServer({
				duplex,
				server: schema,
				client: namespace({}),
			}).bind(platform);
			return () => binding.close();
		},
	);
	return { dispose };
}
