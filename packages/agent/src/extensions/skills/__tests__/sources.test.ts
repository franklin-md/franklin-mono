import { describe, expect, it } from 'vitest';
import { claudeCodeSkillSource } from '../sources/claude-code.js';
import { codexSkillSource } from '../sources/codex.js';

describe('claudeCodeSkillSource', () => {
	it('searches project then user .claude/skills by default', () => {
		expect(claudeCodeSkillSource()).toEqual({
			name: 'claude-code',
			locations: [
				{ kind: 'project', path: '.claude/skills' },
				{ kind: 'home', path: '.claude/skills' },
			],
		});
	});

	it('limits locations to the requested kinds', () => {
		expect(claudeCodeSkillSource({ kinds: ['project'] }).locations).toEqual([
			{ kind: 'project', path: '.claude/skills' },
		]);
	});

	it('ignores kinds the source does not declare', () => {
		expect(claudeCodeSkillSource({ kinds: ['absolute'] }).locations).toEqual(
			[],
		);
	});
});

describe('codexSkillSource', () => {
	it('searches project, user and system locations by default', () => {
		expect(codexSkillSource()).toMatchObject({
			name: 'codex',
			locations: [
				{ kind: 'project', path: '.agents/skills' },
				{ kind: 'home', path: '.agents/skills' },
				{ kind: 'absolute', path: '/etc/codex/skills' },
			],
		});
	});

	it('keeps the declared location order regardless of option order', () => {
		expect(
			codexSkillSource({ kinds: ['absolute', 'project'] }).locations,
		).toEqual([
			{ kind: 'project', path: '.agents/skills' },
			{ kind: 'absolute', path: '/etc/codex/skills' },
		]);
	});
});
