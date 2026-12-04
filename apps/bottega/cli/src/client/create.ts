import type { JjEnv } from '../jj/types.js';
import type { BotClient } from './types.js';

export function createClient(folder: string, env: JjEnv): BotClient {
	return { folder, env };
}
