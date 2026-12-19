import { describe, expect, test } from 'vitest';
import { useStepper } from './useStepper.svelte.js';

describe('useStepper', () => {
	test('moves forward and stops at the last step', () => {
		const stepper = useStepper(['cart', 'address', 'payment']);
		expect(stepper.current()).toBe('cart');
		expect(stepper.isFirst()).toBe(true);
		stepper.next();
		stepper.next();
		stepper.next();
		expect(stepper.current()).toBe('payment');
		expect(stepper.index()).toBe(2);
		expect(stepper.isLast()).toBe(true);
	});

	test('stops at the first step', () => {
		const stepper = useStepper(['a', 'b'], { initial: 'b' });
		expect(stepper.current()).toBe('b');
		stepper.prev();
		stepper.prev();
		expect(stepper.current()).toBe('a');
	});

	test('goTo, isBefore and isAfter', () => {
		const stepper = useStepper(['a', 'b', 'c']);
		stepper.goTo('b');
		expect(stepper.isBefore('c')).toBe(true);
		expect(stepper.isBefore('b')).toBe(false);
		expect(stepper.isAfter('a')).toBe(true);
		expect(stepper.isAfter('c')).toBe(false);
	});

	test('ignores names that are not in the list', () => {
		const steps: string[] = ['a', 'b'];
		const stepper = useStepper(steps, { initial: 'nope' });
		expect(stepper.current()).toBe('a');
		stepper.goTo('nope');
		expect(stepper.current()).toBe('a');
		expect(stepper.isBefore('nope')).toBe(false);
		expect(stepper.isAfter('nope')).toBe(false);
	});
});
