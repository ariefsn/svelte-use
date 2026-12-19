import { useNow, type UseNowOptions } from './useNow.svelte.js';

export type UseTimestampOptions = UseNowOptions;

/** Alias of `useNow`, kept for compatibility until 2.0. Use `useNow` in new code. */
export function useTimestamp(options: UseTimestampOptions = {}): () => number {
	return useNow(options);
}
