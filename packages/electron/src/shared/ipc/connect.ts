import type { Duplex } from '@franklin/lib/transport';

import type { IpcBridge } from './bridge.js';
import { isIpcPacket } from './packet.js';
import { createIpcSession } from './session.js';

export function connectIpcDuplex<R, W = R>(bridge: IpcBridge): Duplex<R, W> {
	const session = createIpcSession<R, W>(
		crypto.randomUUID(),
		(packet) => {
			bridge.send(packet);
		},
		{ lateWrites: 'reject', onEnd: () => unsubscribe() },
	);

	const unsubscribe = bridge.subscribe((packet) => {
		if (!isIpcPacket(packet) || packet.session !== session.id) return;
		if (packet.kind === 'data') session.receive(packet.data);
		if (packet.kind === 'close') session.end(false);
	});
	// Subscribed first, so main can never push before the renderer listens.
	bridge.send({ kind: 'open', session: session.id });

	return session.duplex;
}
