import type { RenderedToolOutput } from '../../modules/core/api/tool.js';
import {
	errorToolOutput,
	textToolOutput,
} from '../../modules/core/api/tool-output.js';
import type { Skill } from './types.js';

export type SkillLoadedOutput = {
	readonly kind: 'loaded';
	readonly name: string;
	readonly source: string;
	readonly path: string;
	readonly instructions: string;
};

export type SkillUnknownOutput = {
	readonly kind: 'unknown';
	readonly name: string;
	readonly available: readonly string[];
};

export type SkillToolOutput = SkillLoadedOutput | SkillUnknownOutput;

export function toSkillOutput(
	name: string,
	skills: readonly Skill[],
): SkillToolOutput {
	const skill = skills.find((candidate) => candidate.name === name);
	if (skill === undefined) {
		return {
			kind: 'unknown',
			name,
			available: skills.map((candidate) => candidate.name),
		};
	}
	return {
		kind: 'loaded',
		name: skill.name,
		source: skill.source,
		path: skill.path,
		instructions: skill.body,
	};
}

export function renderSkillOutput(output: SkillToolOutput): RenderedToolOutput {
	switch (output.kind) {
		case 'loaded':
			return textToolOutput(`Skill: ${output.name}\n\n${output.instructions}`);
		case 'unknown':
			return errorToolOutput(unknownSkillMessage(output));
	}
}

function unknownSkillMessage(output: SkillUnknownOutput): string {
	if (output.available.length === 0) {
		return `Unknown skill "${output.name}". No skills are available.`;
	}
	return `Unknown skill "${output.name}". Available skills: ${output.available.join(', ')}.`;
}
