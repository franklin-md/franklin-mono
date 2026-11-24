import type { AbsolutePath } from '@franklin/lib';
import type {
	AbsoluteLocation,
	HomeLocation,
	ProjectLocation,
} from './types.js';

export function projectLocation(path: string): ProjectLocation {
	return { kind: 'project', path };
}

export function homeLocation(path: string): HomeLocation {
	return { kind: 'home', path };
}

export function absoluteLocation(path: AbsolutePath): AbsoluteLocation {
	return { kind: 'absolute', path };
}
