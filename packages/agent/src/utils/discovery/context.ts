import type { ReconfigurableEnvironment } from '../../modules/environment/api/types.js';
import type { DiscoveryContext } from './types.js';

export async function createDiscoveryContext(
	environment: ReconfigurableEnvironment,
): Promise<DiscoveryContext> {
	const [config, homeDir] = await Promise.all([
		environment.config(),
		environment.osInfo.getHomeDir(),
	]);
	return {
		filesystem: environment.filesystem,
		cwd: config.fsConfig.cwd,
		homeDir,
	};
}
