import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { useFocusTrap, type UseFocusTrapOptions } from './useFocusTrap.svelte.js';

let host: HTMLElement;
let cleanups: (() => void)[] = [];

beforeEach(() => {
	host = document.createElement('div');
	host.innerHTML = `
		<button id="opener">open</button>
		<div id="outer">
			<button id="a">a</button>
			<button disabled>off</button>
			<button style="display:none">hidden</button>
			<input id="b" />
			<div id="inner"><button id="c">c</button><button id="d">d</button></div>
		</div>
		<div id="empty"></div>
		<div id="radios">
			<button id="r0">r0</button>
			<input type="radio" name="g" id="r1" /><input type="radio" name="g" id="r2" />
		</div>
		<button id="after">after</button>`;
	document.body.appendChild(host);
});

afterEach(() => {
	for (const cleanup of cleanups.reverse()) cleanup();
	cleanups = [];
	host.remove();
});

const byId = (id: string) => document.getElementById(id) as HTMLElement;
const focusedId = () => document.activeElement?.id;

function trap(id: string, options?: UseFocusTrapOptions): () => void {
	const stop = $effect.root(() => useFocusTrap(() => byId(id), options));
	flushSync();
	let stopped = false;
	const once = () => {
		if (!stopped) stop();
		stopped = true;
	};
	cleanups.push(once);
	return once;
}

describe('useFocusTrap', () => {
	test('focuses the first tabbable element, and wraps with Tab and Shift+Tab', async () => {
		trap('outer');
		expect(focusedId()).toBe('a');
		await userEvent.tab({ shift: true });
		expect(focusedId()).toBe('d');
		await userEvent.tab();
		expect(focusedId()).toBe('a');
		await userEvent.tab();
		expect(focusedId()).toBe('b');
	});

	test('honours initialFocus', () => {
		trap('outer', { initialFocus: () => byId('b') });
		expect(focusedId()).toBe('b');
	});

	test('brings focus back in when it was moved outside', async () => {
		trap('outer');
		byId('after').focus();
		await userEvent.tab();
		expect(focusedId()).toBe('a');
	});

	test('holds focus on a container with nothing tabbable', async () => {
		trap('empty');
		expect(focusedId()).toBe('empty');
		await userEvent.tab();
		expect(focusedId()).toBe('empty');
	});

	test('treats an unchecked radio group at the end as one stop', async () => {
		trap('radios');
		await userEvent.tab();
		expect(focusedId()).toBe('r1');
		await userEvent.tab();
		expect(focusedId()).toBe('r0');
	});

	test('gives focus back on release', () => {
		byId('opener').focus();
		const stop = trap('outer');
		stop();
		expect(focusedId()).toBe('opener');
	});

	test('does not give focus back when returnFocus is false, or the user moved on', () => {
		byId('opener').focus();
		trap('outer', { returnFocus: false })();
		expect(focusedId()).toBe('a');

		byId('opener').focus();
		const stop = trap('outer');
		byId('after').focus();
		stop();
		expect(focusedId()).toBe('after');
	});

	test('follows a reactive active', () => {
		let active = $state(false);
		byId('opener').focus();
		trap('outer', { active: () => active });
		expect(focusedId()).toBe('opener');
		active = true;
		flushSync();
		expect(focusedId()).toBe('a');
		active = false;
		flushSync();
		expect(focusedId()).toBe('opener');
	});

	test('only the newest nested trap acts, and the older one resumes after it', async () => {
		trap('outer');
		const stopInner = trap('inner');
		expect(focusedId()).toBe('c');
		await userEvent.tab({ shift: true });
		expect(focusedId()).toBe('d');
		stopInner();
		expect(focusedId()).toBe('a');
		await userEvent.tab({ shift: true });
		expect(focusedId()).toBe('d');
	});

	test('releasing the older trap first still returns focus to the original element', () => {
		byId('opener').focus();
		const stopOuter = trap('outer');
		const stopInner = trap('inner');
		stopOuter();
		expect(focusedId()).toBe('c');
		stopInner();
		expect(focusedId()).toBe('opener');
	});
});
