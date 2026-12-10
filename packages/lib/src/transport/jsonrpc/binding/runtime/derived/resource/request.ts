export interface ResourceConnectRequest {
	kind: 'connect';
	args: unknown[];
}

export interface ResourceDisposeRequest {
	kind: 'dispose';
	lease: string;
}

export type ResourceRequest = ResourceConnectRequest | ResourceDisposeRequest;
