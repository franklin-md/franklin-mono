import { describe, expect, it } from 'vitest';

import { checkRequirements } from '../requirements.js';

const requirements = await checkRequirements();

describe('checkRequirements', () => {
	it('reports jj missing when it is not on the PATH', async () => {
		expect(await checkRequirements({ PATH: '' })).toEqual({
			ok: false,
			error: { name: 'jj', reason: 'jj is not on the PATH' },
		});
	});

	it.skipIf(!requirements.ok)(
		'gives the version of jj when it is there',
		() => {
			expect(requirements).toMatchObject({
				ok: true,
				value: { jj: { version: expect.stringMatching(/^jj /) } },
			});
		},
	);
});
