import {
	createContext,
	useContext,
	type ProviderProps,
	type ReactNode,
} from 'react';

/** Returns a named provider and a hook that reads `defaultValue` outside it. */
export function createDefaultContext<T>(
	name: string,
	defaultValue: T,
): [Provider: (props: ProviderProps<T>) => ReactNode, useValue: () => T] {
	const Context = createContext(defaultValue);

	function Provider({ value, children }: ProviderProps<T>) {
		return <Context.Provider value={value}>{children}</Context.Provider>;
	}
	Provider.displayName = `${name}Provider`;

	function useValue(): T {
		return useContext(Context);
	}

	return [Provider, useValue];
}
