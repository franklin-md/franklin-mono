import type { BotClient } from './types.js';

export function createClient(folder: string): BotClient {
	return { folder };
}
