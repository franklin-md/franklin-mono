import type { IpcPacket } from './packet.js';

export interface IpcBridge {
	send(packet: IpcPacket): void;
	subscribe(listener: (packet: unknown) => void): () => void;
}
