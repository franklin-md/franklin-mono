export interface IpcOpenPacket {
	kind: 'open';
	session: string;
}

export interface IpcDataPacket {
	kind: 'data';
	session: string;
	data: unknown;
}

export interface IpcClosePacket {
	kind: 'close';
	session: string;
}

// Every packet names the renderer document it belongs to. A reload starts a
// new session, so packets still in flight from the previous document are
// dropped instead of being mistaken for the new one's.
export type IpcPacket = IpcOpenPacket | IpcDataPacket | IpcClosePacket;

export function isIpcPacket(value: unknown): value is IpcPacket {
	if (typeof value !== 'object' || value == null) return false;
	const { kind, session } = value as { kind?: unknown; session?: unknown };
	return (
		typeof session === 'string' &&
		(kind === 'open' || kind === 'data' || kind === 'close')
	);
}
