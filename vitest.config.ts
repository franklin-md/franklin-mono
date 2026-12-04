import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		projects: [
			'packages/*/vitest.config.ts',
			'packages/extensions/*/vitest.config.ts',
			'packages/ui/*/vitest.config.ts',
			'apps/*/vitest.config.ts',
			'apps/bottega/*/vitest.config.ts',
			'apps/shared/*/vitest.config.ts',
		],
	},
});
