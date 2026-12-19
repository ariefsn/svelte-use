import { afterEach, describe, expect, test, vi } from 'vitest';
import { useCookie } from './useCookie.svelte.js';

const name = 'use-cookie-test';

afterEach(() => {
	vi.restoreAllMocks();
	document.cookie = `${name}=; path=/; max-age=0`;
});

describe('useCookie', () => {
	test('starts with initial and writes only on set', () => {
		const theme = useCookie(name, 'light');
		expect(theme.value).toBe('light');
		expect(document.cookie).not.toContain(name);
		theme.set('dark');
		expect(theme.value).toBe('dark');
		expect(document.cookie).toContain(`${name}=dark`);
	});

	test('reads an existing cookie, including special characters', () => {
		const text = 'a; b=c, "é" 100% 日本';
		useCookie(name, '').set(text);
		expect(useCookie(name, '').value).toBe(text);
	});

	test('stores other types as JSON', () => {
		useCookie(name, { size: 1 }).set({ size: 2 });
		expect(useCookie(name, { size: 1 }).value).toEqual({ size: 2 });
	});

	test('falls back to initial when the cookie is malformed', () => {
		document.cookie = `${name}=%E0%A4%A; path=/`;
		expect(useCookie(name, 'ok').value).toBe('ok');
		document.cookie = `${name}={oops; path=/`;
		expect(useCookie(name, 5).value).toBe(5);
	});

	test('remove deletes the cookie and resets the value', () => {
		const theme = useCookie(name, 'light');
		theme.set('dark');
		theme.remove();
		expect(theme.value).toBe('light');
		expect(document.cookie).not.toContain(name);
	});

	test('passes the attributes on, and remove reuses path and domain', () => {
		const write = vi.spyOn(document, 'cookie', 'set').mockImplementation(() => {});
		const cookie = useCookie(name, 'a', {
			path: '/app',
			domain: 'example.com',
			maxAge: 60,
			sameSite: 'none',
			secure: true
		});
		cookie.set('b');
		expect(write).toHaveBeenLastCalledWith(
			`${name}=b; path=/app; domain=example.com; max-age=60; samesite=none; secure`
		);
		cookie.remove();
		expect(write).toHaveBeenLastCalledWith(
			`${name}=; path=/app; domain=example.com; max-age=0; samesite=none; secure`
		);
		useCookie(name, 'a', { expires: new Date(0) }).set('c');
		expect(write.mock.lastCall?.[0]).toContain('expires=Thu, 01 Jan 1970 00:00:00 GMT');
	});

	test('uses a custom serialiser pair', () => {
		const options = {
			serializer: (d: Date) => d.toISOString(),
			deserializer: (raw: string) => new Date(raw)
		};
		useCookie(name, new Date(0), options).set(new Date(1000));
		expect(useCookie(name, new Date(0), options).value.getTime()).toBe(1000);
	});
});
