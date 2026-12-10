import type { ProxyRuntime } from '../../../../../proxy/index.js';
import { bindOn } from './on/client.js';
import { bindResource } from './resource/client.js';
import { bindTransport } from './stream/client.js';
import type { BaseProxyRuntime } from './types.js';

export function deriveClient(base: BaseProxyRuntime): ProxyRuntime {
	return {
		bindNamespace: (key) => deriveClient(base.bindNamespace(key)),
		bindMethod: () => base.bindMethod(),
		bindNotification: () => base.bindNotification(),
		bindEvent: () => base.bindEvent(),
		bindOn: () => bindOn(base.bindEvent()),
		bindTransport: () =>
			bindTransport(
				base.bindNamespace('read').bindEvent(),
				base.bindNamespace('write').bindNotification(),
			),
		bindResource: () =>
			bindResource(base.bindMethod(), (id) =>
				deriveClient(base.bindNamespace(id)),
			),
	};
}
