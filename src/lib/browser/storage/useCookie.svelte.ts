import type { UseStorageReturn } from './useStorage.svelte.js';

/** Options for `useCookie`. */
export interface UseCookieOptions<T> {
	/** Path the cookie applies to. Default `'/'`. */
	path?: string;
	/** Lifetime in seconds. Without this or `expires`, it ends with the browser session. */
	maxAge?: number;
	/** Expiry date. `maxAge` wins when both are set. */
	expires?: Date;
	/** When to send the cookie with cross-site requests. Default `'lax'`. `'none'` needs `secure`. */
	sameSite?: 'strict' | 'lax' | 'none';
	/** Only send over HTTPS. Default `false`. */
	secure?: boolean;
	/** Domain the cookie applies to. Defaults to the current host only. */
	domain?: string;
	/** Custom serialiser. Defaults to the text as is for strings, `JSON.stringify` otherwise. */
	serializer?: (value: T) => string;
	/** Custom deserialiser. Defaults to the text as is for strings, `JSON.parse` otherwise. */
	deserializer?: (raw: string) => T;
}

function readCookie(name: string): string | null {
	const prefix = `${encodeURIComponent(name)}=`;
	const entry = document.cookie.split('; ').find((part) => part.startsWith(prefix));
	return entry === undefined ? null : decodeURIComponent(entry.slice(prefix.length));
}

/** Reactive cookie. Unlike Web Storage, the server receives it with every request. */
export function useCookie<T>(
	name: string,
	initial: T,
	options: UseCookieOptions<T> = {}
): UseStorageReturn<T> {
	const { path = '/', maxAge, expires, sameSite = 'lax', secure = false, domain } = options;

	// Strings stay unquoted, so a server reads `dark` rather than `"dark"`.
	const isText = typeof initial === 'string';
	const serialize =
		options.serializer ?? ((v: T) => (typeof v === 'string' && isText ? v : JSON.stringify(v)));
	const deserialize =
		options.deserializer ??
		((raw: string) => (isText ? (raw as T & string) : (JSON.parse(raw) as T)));

	function read(): T {
		if (typeof document === 'undefined') return initial;
		try {
			const raw = readCookie(name);
			return raw === null ? initial : deserialize(raw);
		} catch {
			// Malformed, or cookies are blocked in this context.
			return initial;
		}
	}

	function write(raw: string, lifetime: string): void {
		if (typeof document === 'undefined') return;
		const parts = [`${encodeURIComponent(name)}=${encodeURIComponent(raw)}`, `path=${path}`];
		if (domain) parts.push(`domain=${domain}`);
		if (lifetime) parts.push(lifetime);
		parts.push(`samesite=${sameSite}`);
		if (secure) parts.push('secure');
		try {
			document.cookie = parts.join('; ');
		} catch {
			// Cookies are blocked; the reactive value still updates.
		}
	}

	function getLifetime(): string {
		if (maxAge !== undefined) return `max-age=${maxAge}`;
		return expires ? `expires=${expires.toUTCString()}` : '';
	}

	let value = $state<T>(read());

	return {
		get value() {
			return value;
		},
		set: (next) => {
			value = next;
			write(serialize(next), getLifetime());
		},
		remove: () => {
			value = initial;
			write('', 'max-age=0');
		}
	};
}
