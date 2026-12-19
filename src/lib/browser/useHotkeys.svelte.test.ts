import { flushSync } from 'svelte';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { useHotkeys, type HotkeyBindings, type UseHotkeysOptions } from './useHotkeys.svelte.js';

let cleanup = () => {};

afterEach(() => {
	cleanup();
	cleanup = () => {};
	vi.restoreAllMocks();
	document.body.replaceChildren();
});

function setup(bindings: HotkeyBindings, options?: UseHotkeysOptions) {
	cleanup = $effect.root(() => useHotkeys(bindings, options));
	flushSync();
}

function press(key: string, init: KeyboardEventInit = {}, target: EventTarget = window) {
	const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
	target.dispatchEvent(event);
	return event;
}

describe('useHotkeys', () => {
	test.for([
		['MacIntel', 'metaKey', 'ctrlKey'],
		['Win32', 'ctrlKey', 'metaKey']
	] as const)('mod on %s is %s', ([platform, right, wrong]) => {
		vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
		const fn = vi.fn();
		setup({ 'mod+k': fn });
		press('k', { [wrong]: true });
		expect(fn).not.toHaveBeenCalled();
		press('k', { [right]: true });
		expect(fn).toHaveBeenCalledOnce();
	});

	test('modifiers must match exactly', () => {
		const plain = vi.fn();
		const shifted = vi.fn();
		setup({ 'ctrl+k': plain, 'ctrl+shift+k': shifted });
		press('K', { ctrlKey: true, shiftKey: true });
		expect(plain).not.toHaveBeenCalled();
		expect(shifted).toHaveBeenCalledOnce();
		press('k');
		press('k', { ctrlKey: true, altKey: true });
		expect(plain).not.toHaveBeenCalled();
	});

	test.for([
		['?', '?', { shiftKey: true }],
		['esc', 'Escape', {}],
		['space', ' ', {}],
		['ctrl+plus', '+', { ctrlKey: true, shiftKey: true }],
		['cmd+up', 'ArrowUp', { metaKey: true }],
		['alt+k', '˚', { altKey: true, code: 'KeyK' }],
		['option+e', 'Dead', { altKey: true, code: 'KeyE' }],
		['ctrl+k', 'л', { ctrlKey: true, code: 'KeyK' }],
		['shift+1', '!', { shiftKey: true, code: 'Digit1' }]
	] as const)('%s matches', ([combo, key, init]) => {
		const fn = vi.fn();
		setup({ [combo]: fn });
		press(key, init);
		expect(fn).toHaveBeenCalledOnce();
	});

	test('uses the typed letter, not its position, on other Latin layouts', () => {
		const fn = vi.fn();
		setup({ 'ctrl+k': fn });
		press('t', { ctrlKey: true, code: 'KeyK' });
		expect(fn).not.toHaveBeenCalled();
	});

	test('is ignored in inputs unless told otherwise', () => {
		const input = document.body.appendChild(document.createElement('input'));
		const fn = vi.fn();
		setup({ k: fn });
		press('k', {}, input);
		expect(fn).not.toHaveBeenCalled();
		cleanup();
		setup({ k: fn }, { ignoreInputs: false });
		press('k', {}, input);
		expect(fn).toHaveBeenCalledOnce();
	});

	test('ignores key repeat and IME composition', () => {
		const fn = vi.fn();
		setup({ k: fn });
		press('k', { repeat: true });
		press('k', { isComposing: true });
		expect(fn).not.toHaveBeenCalled();
	});

	test('prevents the default only on a match, and only when asked', () => {
		setup({ k: () => {} });
		expect(press('k').defaultPrevented).toBe(true);
		expect(press('j').defaultPrevented).toBe(false);
		cleanup();
		setup({ k: () => {} }, { preventDefault: false });
		expect(press('k').defaultPrevented).toBe(false);
	});

	test('follows a reactive enabled, and stops on destroy', () => {
		let enabled = $state(false);
		const fn = vi.fn();
		setup({ k: fn }, { enabled: () => enabled });
		press('k');
		expect(fn).not.toHaveBeenCalled();
		enabled = true;
		flushSync();
		press('k');
		expect(fn).toHaveBeenCalledOnce();
		cleanup();
		press('k');
		expect(fn).toHaveBeenCalledOnce();
	});

	test('can listen on one element', () => {
		const el = document.body.appendChild(document.createElement('div'));
		const fn = vi.fn();
		setup({ k: fn }, { target: () => el });
		press('k');
		expect(fn).not.toHaveBeenCalled();
		press('k', {}, el);
		expect(fn).toHaveBeenCalledOnce();
	});
});
