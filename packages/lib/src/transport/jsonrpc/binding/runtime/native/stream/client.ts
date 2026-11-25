import type { Transport } from '../../../../../../proxy/index.js';
import { createNotification } from '../../../../message/notification.js';
import type { ClientBindingState } from '../../types.js';
import { createPaths } from '../paths.js';
import { createStreamEndpoint } from './endpoint.js';
import { isStreamFrame } from './frame.js';

export function bindTransport(
	state: ClientBindingState,
	prefix: string,
): Transport {
	const paths = createPaths(prefix);
	const downPath = paths.forStreamDown();

	const endpoint = createStreamEndpoint({
		send: (frame) => {
			state.send(createNotification(paths.forStreamUp(), frame));
		},
		onClose: () => {
			state.routes.delete(downPath);
		},
	});

	state.routes.set(downPath, (frame) => {
		if (isStreamFrame(frame)) endpoint.receive(frame);
	});
	// The server starts piping only once the client is listening, so nothing
	// written before this point is lost.
	state.send(createNotification(paths.forStreamUp(), { kind: 'open' }));

	return endpoint.duplex;
}
