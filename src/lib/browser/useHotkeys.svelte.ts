import { isEditable } from '../internal/isEditable.js';
import { normalizeKey } from '../internal/normalizeKey.js';
import { toGetter, type MaybeGetter } from '../internal/toGetter.js';

/** Maps a combination such as `'mod+k'` to its handler. */
export type HotkeyBindings = Record<string, (event: KeyboardEvent) => void>;

/** Options for `useHotkeys`. */
export interface UseHotkeysOptions {
	/** Element to listen on. Defaults to `window`. */
	target?: () => HTMLElement | Document | Window | null | undefined;
	/** Whether the shortcuts are on. Default `true`. */
	enabled?: MaybeGetter<boolean>;
	/** Call `preventDefault()` on a match. Default `true`. */
	preventDefault?: boolean;
	/** Ignore key presses while the user is typing in a field. Default `true`. */
	ignoreInputs?: boolean;
}

interface Hotkey {
	key: string;
	ctrl: boolean;
	shift: boolean;
	alt: boolean;
	meta: boolean;
}

function isApple(): boolean {
	return /mac|iphone|ipad|ipod/i.test(navigator.platform);
}

/** Parses `'mod+shift+k'`. `mod` is Cmd on Apple devices and Ctrl elsewhere. */
function parseHotkey(combo: string): Hotkey {
	const hotkey: Hotkey = { key: '', ctrl: false, shift: false, alt: false, meta: false };

	for (const raw of combo.split('+')) {
		const part = raw.trim().toLowerCase();
		if (part === 'mod') hotkey[isApple() ? 'meta' : 'ctrl'] = true;
		else if (part === 'ctrl' || part === 'control') hotkey.ctrl = true;
		else if (part === 'shift') hotkey.shift = true;
		else if (part === 'alt' || part === 'option') hotkey.alt = true;
		else if (part === 'meta' || part === 'cmd' || part === 'command') hotkey.meta = true;
		else if (part === 'plus') hotkey.key = '+';
		else if (part) hotkey.key = normalizeKey(part);
	}

	return hotkey;
}

function matchesKey(event: KeyboardEvent, key: string): boolean {
	if (normalizeKey(event.key) === key) return true;

	// Option on macOS and non-Latin layouts change `event.key`, so fall back to the physical key.
	const isRemapped = event.key === 'Dead' || /^[^\x20-\x7e]$/u.test(event.key);
	if (/^[a-z]$/.test(key)) return isRemapped && event.code === `Key${key.toUpperCase()}`;
	if (/^\d$/.test(key)) return (isRemapped || event.shiftKey) && event.code === `Digit${key}`;
	return false;
}

function matches(event: KeyboardEvent, hotkey: Hotkey): boolean {
	if (!hotkey.key || !matchesKey(event, hotkey.key)) return false;
	if (event.ctrlKey !== hotkey.ctrl || event.altKey !== hotkey.alt) return false;
	if (event.metaKey !== hotkey.meta) return false;

	// A symbol like `?` already implies Shift, so `'?'` must match without spelling it out.
	const impliesShift = /^[^a-z0-9\s]$/.test(hotkey.key);
	return event.shiftKey === hotkey.shift || (impliesShift && event.shiftKey);
}

/** Runs a handler when a keyboard shortcut is pressed. Modifiers must match exactly. */
export function useHotkeys(bindings: HotkeyBindings, options: UseHotkeysOptions = {}): void {
	const { target, preventDefault = true, ignoreInputs = true } = options;
	const isEnabled = toGetter(options.enabled ?? true);

	$effect(() => {
		if (!isEnabled()) return;

		const el = target ? target() : window;
		if (!el) return;

		function onKeydown(event: Event): void {
			if (!(event instanceof KeyboardEvent) || event.repeat || event.isComposing) return;

			// The composed path sees through shadow roots, where `target` is only the host.
			const origin = event.composedPath()[0];
			if (ignoreInputs && origin instanceof Element && isEditable(origin)) return;

			for (const [combo, handler] of Object.entries(bindings)) {
				if (!matches(event, parseHotkey(combo))) continue;
				if (preventDefault) event.preventDefault();
				handler(event);
			}
		}

		el.addEventListener('keydown', onKeydown);
		return () => el.removeEventListener('keydown', onKeydown);
	});
}
