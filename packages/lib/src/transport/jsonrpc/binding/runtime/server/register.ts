import type { RegisteredHandler, ServerBindingState } from '../types.js';

export function register(
	state: ServerBindingState,
	name: string,
	registration: RegisteredHandler,
): () => void {
	state.handlers.set(name, registration);
	return () => {
		if (state.handlers.get(name) === registration) state.handlers.delete(name);
	};
}
