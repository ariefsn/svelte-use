import { untrack } from 'svelte';

/** Options for `useResource`. */
export interface UseResourceOptions<T> {
	/** Value until the first load finishes, and the value on the server. */
	initial?: T;
	/** Milliseconds `source` must be still before loading. The load on mount never waits. Default `0`. */
	debounce?: number;
}

/** Return value of `useResource`. */
export interface UseResourceReturn<T> {
	/** The latest loaded value. Kept while the next one loads. */
	current: () => T;
	/** The error from the latest load, or `null`. */
	error: () => Error | null;
	/** `true` from the moment `source` changes until its load settles, debounce included. */
	isLoading: () => boolean;
	/** Loads again with the current source, skipping the debounce. Never rejects; see `error`. */
	refetch: () => Promise<void>;
	/** Replaces the value locally. A load still in flight overwrites it when it arrives. */
	mutate: (value: T) => void;
}

/** Loads a value for a source; pass `signal` on so an outdated request can be cancelled. */
export type ResourceFetcher<TSource, T> = (
	source: TSource,
	context: { signal: AbortSignal }
) => Promise<T>;

/**
 * Loads async data again whenever a reactive source changes. Outdated loads are aborted and their
 * results ignored, so responses cannot arrive out of order.
 */
export function useResource<TSource, T>(
	source: () => TSource | undefined,
	fetcher: ResourceFetcher<TSource, T>,
	options: UseResourceOptions<T> & { initial: T }
): UseResourceReturn<T>;
export function useResource<TSource, T>(
	source: () => TSource | undefined,
	fetcher: ResourceFetcher<TSource, T>,
	options?: UseResourceOptions<T>
): UseResourceReturn<T | undefined>;
export function useResource<TSource, T>(
	source: () => TSource | undefined,
	fetcher: ResourceFetcher<TSource, T>,
	options: UseResourceOptions<T> = {}
): UseResourceReturn<T | undefined> {
	const { initial, debounce = 0 } = options;

	let current = $state.raw<T | undefined>(initial);
	let error = $state.raw<Error | null>(null);
	let isLoading = $state(false);

	// Plain `let`s: request bookkeeping, never reactive.
	let controller: AbortController | null = null;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let mounted = false;

	function cancel(): void {
		clearTimeout(timer);
		controller?.abort();
		controller = null;
	}

	async function load(value: TSource): Promise<void> {
		cancel();
		const { signal } = (controller = new AbortController());
		isLoading = true;

		try {
			const result = await fetcher(value, { signal });
			if (signal.aborted) return;
			current = result;
			error = null;
		} catch (cause) {
			if (signal.aborted) return;
			error = cause instanceof Error ? cause : new Error(String(cause));
		}

		isLoading = false;
	}

	$effect(() => {
		const value = source();
		const wait = mounted ? debounce : 0;
		mounted = true;

		if (value === undefined) {
			isLoading = false;
			return;
		}

		if (wait > 0) {
			isLoading = true;
			timer = setTimeout(() => load(value), wait);
		} else {
			// Untracked: only `source` triggers a load, not state the fetcher happens to read.
			untrack(() => load(value));
		}

		return cancel;
	});

	// Separate from the effect above, which returns early without a source after a `refetch()`.
	$effect(() => cancel);

	return {
		current: () => current,
		error: () => error,
		isLoading: () => isLoading,
		refetch: async () => {
			const value = untrack(source);
			if (value !== undefined) await load(value);
		},
		mutate: (value) => {
			current = value;
		}
	};
}
