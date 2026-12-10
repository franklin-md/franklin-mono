import type { Platform } from '@franklin/agent';
import { namespace } from '@franklin/lib/proxy';
import {
	bindJsonRpcClient,
	type JsonRpcMessage,
} from '@franklin/lib/transport';

import type { IpcBridge } from '../shared/ipc/bridge.js';
import { connectIpcDuplex } from '../shared/ipc/connect.js';
import { schema } from '../shared/schema.js';

declare global {
	interface Window {
		__franklinIpc: IpcBridge;
	}
}

let platform: Platform | null = null;

export function createElectronPlatform(): Platform {
	if (!platform) {
		const binding = bindJsonRpcClient({
			duplex: connectIpcDuplex<JsonRpcMessage>(window.__franklinIpc),
			server: schema,
			client: namespace({}),
		});
		// Nothing is served to main; binding starts dispatch of its replies.
		binding.bind({});
		platform = binding.remote as Platform;
	}

	return platform;
}
