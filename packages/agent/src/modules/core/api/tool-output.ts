import type { RenderedToolOutput } from './tool.js';

export function textToolOutput(text: string): RenderedToolOutput {
	return { content: [{ type: 'text', text }] };
}

export function errorToolOutput(text: string): RenderedToolOutput {
	return { content: [{ type: 'text', text }], isError: true };
}
