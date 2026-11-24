import { BookOpen } from 'lucide-react';

import { skillsExtension, type SkillToolOutput } from '@franklin/agent';
import {
	createToolRenderer,
	type ToolRenderProps,
	type ToolRendererRegistryEntries,
	type ToolStatus,
} from '@franklin/react';

import { ToolSummary, ToolSummaryBadge } from '../summary.js';

type SkillArgs = {
	name: string;
};

function skillLabel(status: ToolStatus, output?: SkillToolOutput): string {
	switch (status) {
		case 'in-progress':
			return 'Loading skill';
		case 'success':
			return 'Loaded skill';
		case 'error':
			return output?.kind === 'unknown' ? 'Unknown skill' : 'Skill failed';
	}
}

function skillDisplayName(args: { readonly name?: unknown }): string {
	return typeof args.name === 'string' ? args.name.trim() : '';
}

function SkillSummary({
	args,
	block,
	status,
}: ToolRenderProps<SkillArgs, SkillToolOutput>) {
	const name = skillDisplayName(args);

	return (
		<ToolSummary icon={BookOpen} label={skillLabel(status, block.output)}>
			{name && <ToolSummaryBadge>{name}</ToolSummaryBadge>}
		</ToolSummary>
	);
}

export const skillToolRenderers = [
	createToolRenderer(skillsExtension.tools.skill, {
		icon: () => BookOpen,
		summary: (props) => <SkillSummary {...props} />,
	}),
] satisfies ToolRendererRegistryEntries;
