import type {
	EventHandler,
	NotificationHandler,
	Transport,
} from '../../../../../../proxy/index.js';
import { pump } from '../../../../../streams/readable/pump.js';
import { AsyncEventQueue } from '../../../event-queue.js';

export interface StreamRegistrars {
	registerRead(handler: EventHandler): () => void;
	registerWrite(handler: NotificationHandler): () => void;
}

export function registerTransport(
	registrars: StreamRegistrars,
	transport: Transport,
	onStreamRemoteClose?: () => Promise<void>,
): () => Promise<void> {
	const writer = transport.writable.getWriter();
	let reading: AsyncEventQueue<unknown> | null = null;
	let disposePromise: Promise<void> | null = null;

	const disposeLocal = () => {
		disposePromise ??= transport.dispose();
		return disposePromise;
	};

	const offRead = registrars.registerRead(() => {
		const queue = new AsyncEventQueue<unknown>(() => {
			// The client cancelled the read side, which closes the stream.
			// Resource-scoped: the lease kill closes the local transport.
			void (onStreamRemoteClose ?? disposeLocal)().catch(() => {});
		});
		// A stream has one reader; a second open would find it locked.
		if (reading) {
			queue.fail(new Error('Stream is already open'));
			return queue;
		}
		reading = queue;
		void pump(transport.readable, (chunk) => {
			queue.push(chunk);
		}).then(() => {
			queue.complete();
		});
		return queue;
	});

	const offWrite = registrars.registerWrite(async (chunk: unknown) => {
		await writer.write(chunk);
	});

	return async () => {
		offRead();
		offWrite();
		// For resource-scoped streams, only end the remote side on
		// unregister. The resource lifecycle (kill) handles the local
		// transport close via the instance's dispose.
		reading?.complete();
		if (!onStreamRemoteClose) await disposeLocal();
	};
}
