import type { Transport } from '../../../../../../proxy/index.js';
import { connect } from '../../../../../streams/duplex/connect.js';
import type { Duplex } from '../../../../../streams/types.js';
import { createNotification } from '../../../../message/notification.js';
import { register } from '../../server/register.js';
import type { ServerBindingState } from '../../types.js';
import { createPaths } from '../paths.js';
import { createStreamEndpoint } from './endpoint.js';
import { isStreamFrame } from './frame.js';

export function registerTransport(
	state: ServerBindingState,
	prefix: string,
	transport: Transport,
	onStreamRemoteClose?: () => Promise<void>,
): () => Promise<void> {
	const paths = createPaths(prefix);
	let tunnel: Duplex<unknown, unknown> | null = null;
	let closePromise: Promise<void> | null = null;

	const close = () => {
		closePromise ??= (async () => {
			if (tunnel) {
				await tunnel.dispose();
				return;
			}
			await Promise.allSettled([
				endpoint.duplex.dispose(),
				transport.dispose(),
			]);
		})();
		return closePromise;
	};

	const endpoint = createStreamEndpoint({
		send: (frame) => {
			state.send(createNotification(paths.forStreamDown(), frame));
		},
		onRemoteClose: () => {
			// Resource-scoped: the lease kill closes the local transport.
			// Direct stream: closing the tunnel closes the local transport.
			void (onStreamRemoteClose ?? close)().catch(state.onError);
		},
	});

	const offFrames = register(state, paths.forStreamUp(), {
		kind: 'notification',
		handler: async (frame: unknown) => {
			if (!isStreamFrame(frame)) return;
			if (frame.kind === 'open') {
				tunnel ??= connect(transport, endpoint.duplex);
				return;
			}
			endpoint.receive(frame);
		},
	});

	return () => {
		offFrames();
		// For resource-scoped streams, only close the remote side on
		// unregister. The resource lifecycle (kill) handles the local
		// transport close via the instance's dispose.
		if (onStreamRemoteClose) return endpoint.duplex.dispose();
		return close();
	};
}
