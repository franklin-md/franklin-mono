export interface StreamOpenFrame {
	kind: 'open';
}

export interface StreamDataFrame {
	kind: 'data';
	data: unknown;
}

export interface StreamCloseFrame {
	kind: 'close';
}

export type StreamFrame = StreamOpenFrame | StreamDataFrame | StreamCloseFrame;

export function isStreamFrame(value: unknown): value is StreamFrame {
	if (typeof value !== 'object' || value == null) return false;
	const kind = (value as { kind?: unknown }).kind;
	return kind === 'open' || kind === 'data' || kind === 'close';
}
