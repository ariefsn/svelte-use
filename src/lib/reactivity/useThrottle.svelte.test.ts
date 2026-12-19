import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { useThrottle } from './useThrottle.svelte.js';

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

describe('useThrottle', () => {
	test('passes the first change at once, then the latest one after the delay', () => {
		let source = $state(0);
		let throttled!: () => number;
		const cleanup = $effect.root(() => {
			throttled = useThrottle(() => source, 100);
		});
		flushSync();
		expect(throttled()).toBe(0);

		source = 1;
		flushSync();
		expect(throttled()).toBe(1);

		for (const next of [2, 3, 4]) {
			vi.advanceTimersByTime(20);
			source = next;
			flushSync();
		}
		expect(throttled()).toBe(1);
		vi.advanceTimersByTime(39);
		expect(throttled()).toBe(1);
		vi.advanceTimersByTime(1);
		expect(throttled()).toBe(4);
		cleanup();
	});

	test('drops a pending update when the source returns to the shown value', () => {
		let source = $state('a');
		let throttled!: () => string;
		const cleanup = $effect.root(() => {
			throttled = useThrottle(() => source, 100);
		});
		flushSync();
		source = 'b';
		flushSync();
		source = 'c';
		flushSync();
		source = 'b';
		flushSync();
		vi.advanceTimersByTime(500);
		expect(throttled()).toBe('b');
		cleanup();
	});

	test('does not update after destroy', () => {
		let source = $state(0);
		let throttled!: () => number;
		const cleanup = $effect.root(() => {
			throttled = useThrottle(() => source, 100);
		});
		flushSync();
		source = 1;
		flushSync();
		source = 2;
		flushSync();
		cleanup();
		vi.advanceTimersByTime(500);
		expect(throttled()).toBe(1);
	});
});
