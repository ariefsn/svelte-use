import { flushSync } from 'svelte';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { useResource } from './useResource.svelte.js';

interface Call {
	source: string;
	signal: AbortSignal;
	resolve: (value: string) => void;
	reject: (reason: Error | string) => void;
}

/** A fetcher whose calls are settled by hand, so response order is under test control. */
function manual() {
	const calls: Call[] = [];
	const fetcher = (source: string, { signal }: { signal: AbortSignal }) =>
		new Promise<string>((resolve, reject) => calls.push({ source, signal, resolve, reject }));
	return { calls, fetcher };
}

const settle = () => new Promise<void>((resolve) => queueMicrotask(() => queueMicrotask(resolve)));

let cleanup = () => {};
afterEach(() => {
	cleanup();
	cleanup = () => {};
	vi.useRealTimers();
});

describe('useResource', () => {
	test('loads on mount and again when the source changes, keeping the old value meanwhile', async () => {
		const { calls, fetcher } = manual();
		let id = $state('a');
		let resource!: ReturnType<typeof useResource<string, string>>;
		cleanup = $effect.root(() => {
			resource = useResource(() => id, fetcher);
		});
		flushSync();
		expect(resource.current()).toBeUndefined();
		expect(resource.isLoading()).toBe(true);
		calls[0].resolve('A');
		await settle();
		expect(resource.current()).toBe('A');
		expect(resource.isLoading()).toBe(false);

		id = 'b';
		flushSync();
		expect(resource.current()).toBe('A');
		expect(resource.isLoading()).toBe(true);
		calls[1].resolve('B');
		await settle();
		expect(resource.current()).toBe('B');
	});

	test('aborts an outdated load and ignores its late result or error', async () => {
		const { calls, fetcher } = manual();
		let id = $state('a');
		let resource!: ReturnType<typeof useResource<string, string>>;
		cleanup = $effect.root(() => {
			resource = useResource(() => id, fetcher);
		});
		flushSync();
		id = 'b';
		flushSync();
		id = 'c';
		flushSync();
		expect(calls.map((call) => call.signal.aborted)).toEqual([true, true, false]);
		calls[2].resolve('C');
		await settle();
		calls[0].resolve('A');
		calls[1].reject(new Error('late'));
		await settle();
		expect(resource.current()).toBe('C');
		expect(resource.error()).toBeNull();
		expect(resource.isLoading()).toBe(false);
	});

	test('debounces changes but not the first load', () => {
		vi.useFakeTimers();
		const { calls, fetcher } = manual();
		let query = $state('a');
		let resource!: ReturnType<typeof useResource<string, string>>;
		cleanup = $effect.root(() => {
			resource = useResource(() => query, fetcher, { debounce: 100 });
		});
		flushSync();
		expect(calls).toHaveLength(1);
		for (const next of ['ab', 'abc']) {
			query = next;
			flushSync();
			vi.advanceTimersByTime(50);
		}
		expect(calls).toHaveLength(1);
		expect(resource.isLoading()).toBe(true);
		vi.advanceTimersByTime(50);
		expect(calls.map((call) => call.source)).toEqual(['a', 'abc']);
	});

	test('does not load while the source is undefined', async () => {
		const { calls, fetcher } = manual();
		let id = $state<string | undefined>(undefined);
		let resource!: ReturnType<typeof useResource<string, string>>;
		cleanup = $effect.root(() => {
			resource = useResource(() => id, fetcher);
		});
		flushSync();
		await resource.refetch();
		expect(calls).toHaveLength(0);
		id = 'a';
		flushSync();
		expect(calls).toHaveLength(1);
		id = undefined;
		flushSync();
		expect(calls[0].signal.aborted).toBe(true);
		expect(resource.isLoading()).toBe(false);
	});

	test('reports errors, and refetch recovers', async () => {
		const { calls, fetcher } = manual();
		let resource!: ReturnType<typeof useResource<string, string>>;
		cleanup = $effect.root(() => {
			resource = useResource(() => 'a', fetcher);
		});
		flushSync();
		calls[0].reject('offline');
		await settle();
		expect(resource.error()?.message).toBe('offline');
		expect(resource.isLoading()).toBe(false);

		const done = resource.refetch();
		calls[1].resolve('A');
		await done;
		expect(resource.error()).toBeNull();
		expect(resource.current()).toBe('A');
	});

	test('state read by the fetcher does not trigger a load', () => {
		let calls = 0;
		let other = $state(0);
		cleanup = $effect.root(() => {
			useResource(
				() => 'a',
				async () => {
					calls += 1;
					return other;
				}
			);
		});
		flushSync();
		other = 1;
		flushSync();
		expect(calls).toBe(1);
	});

	test('mutate replaces the value, typed by initial', () => {
		const resource = (() => {
			let result!: ReturnType<typeof create>;
			const create = () =>
				useResource(
					() => undefined,
					async () => [1],
					{ initial: [0] }
				);
			cleanup = $effect.root(() => {
				result = create();
			});
			return result;
		})();
		resource.mutate([...resource.current(), 2]);
		expect(resource.current()).toEqual([0, 2]);
	});

	test('aborts on destroy', () => {
		const { calls, fetcher } = manual();
		cleanup = $effect.root(() => {
			useResource(() => 'a', fetcher);
		});
		flushSync();
		cleanup();
		expect(calls[0].signal.aborted).toBe(true);
	});
});
