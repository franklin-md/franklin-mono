import type { Meta, StoryObj } from '@storybook/react-vite';
import { skillsExtension } from '@franklin/agent';

import { ToolRenderingMatrix } from './harness.js';

const meta = {
	title: 'Conversation/Tool Rendering/Skills',
	component: ToolRenderingMatrix,
	parameters: { layout: 'centered' },
} satisfies Meta<typeof ToolRenderingMatrix>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Skill: Story = {
	args: {
		title: 'skill',
		toolName: skillsExtension.tools.skill.name,
		args: { name: 'json-canvas' },
		errorArgs: { name: 'pdf' },
		successOutput: {
			kind: 'loaded',
			name: 'json-canvas',
			source: 'claude-code',
			path: '/vault/.claude/skills/json-canvas/SKILL.md',
			instructions: 'Use nodes and edges.',
		},
		errorOutput: { kind: 'unknown', name: 'pdf', available: ['json-canvas'] },
		successResultText: 'Skill: json-canvas',
		errorResultText: 'Unknown skill "pdf". Available skills: json-canvas.',
	},
};
