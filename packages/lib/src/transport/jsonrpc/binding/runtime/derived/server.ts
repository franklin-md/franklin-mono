import type { ServerRuntime } from '../../../../../proxy/index.js';
import { registerOn } from './on/server.js';
import { registerResource } from './resource/server.js';
import { registerTransport } from './stream/server.js';
import type { BaseServerRuntime } from './types.js';

export function deriveServer(
	base: BaseServerRuntime,
	onStreamRemoteClose?: () => Promise<void>,
): ServerRuntime {
	return {
		registerNamespace: (key) =>
			deriveServer(base.registerNamespace(key), onStreamRemoteClose),
		registerMethod: (handler) => base.registerMethod(handler),
		registerNotification: (handler) => base.registerNotification(handler),
		registerEvent: (handler) => base.registerEvent(handler),
		registerOn: (handler) =>
			registerOn((event) => base.registerEvent(event), handler),
		// TODO: rename to registerTransport when stream() descriptor is renamed
		registerTransport: (transport) =>
			registerTransport(
				{
					registerRead: (handler) =>
						base.registerNamespace('read').registerEvent(handler),
					registerWrite: (handler) =>
						base.registerNamespace('write').registerNotification(handler),
				},
				transport,
				onStreamRemoteClose,
			),
		registerResource: (factory) =>
			registerResource(
				(handler) => base.registerMethod(handler),
				(id, kill) => deriveServer(base.registerNamespace(id), kill),
				factory,
			),
	};
}
