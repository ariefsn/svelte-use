import { untrack } from 'svelte';
import { toGetter, type MaybeGetter } from '../../internal/toGetter.js';

/** Options for `useFocusTrap`. */
export interface UseFocusTrapOptions {
	/** Whether the trap is on. Default `true`, so it runs for as long as the target is mounted. */
	active?: MaybeGetter<boolean>;
	/** Element to focus on activation. Defaults to the first tabbable one, then the container. */
	initialFocus?: () => HTMLElement | null | undefined;
	/** Give focus back to the previously focused element on release. Default `true`. */
	returnFocus?: boolean;
}

interface Trap {
	container: HTMLElement;
	returnTo: Element | null;
}

/** Active traps, newest last. Only filled from effects, so it stays empty on the server. */
const stack: Trap[] = [];

const TABBABLE = [
	'a[href]',
	'area[href]',
	'button',
	'input:not([type="hidden"])',
	'select',
	'textarea',
	'summary',
	'audio[controls]',
	'video[controls]',
	'[contenteditable]:not([contenteditable="false"])',
	'[tabindex]'
].join(',');

/** Elements Tab can reach, in document order. A radio group counts once, as it does natively. */
function getTabbable(container: HTMLElement): HTMLElement[] {
	const candidates = Array.from(container.querySelectorAll<HTMLElement>(TABBABLE)).filter(
		(el) =>
			el.tabIndex >= 0 &&
			!el.matches(':disabled') &&
			!el.closest('[inert]') &&
			el.getClientRects().length > 0 &&
			getComputedStyle(el).visibility !== 'hidden'
	);

	return candidates.filter((el) => {
		if (!(el instanceof HTMLInputElement) || el.type !== 'radio' || !el.name) return true;
		const group = candidates.filter(
			(other): other is HTMLInputElement =>
				other instanceof HTMLInputElement &&
				other.type === 'radio' &&
				other.name === el.name &&
				other.form === el.form
		);
		const stop =
			group.find((radio) => radio === document.activeElement) ??
			group.find((radio) => radio.checked) ??
			group[0];
		return el === stop;
	});
}

/** Focuses the container itself, which needs a `tabindex` to be focusable at all. */
function focusContainer(container: HTMLElement): void {
	if (!container.hasAttribute('tabindex')) container.tabIndex = -1;
	container.focus();
}

/**
 * Keeps Tab and Shift+Tab inside an element while active, then gives focus back. When traps are
 * nested, only the newest one acts.
 */
export function useFocusTrap(
	target: () => HTMLElement | null | undefined,
	options: UseFocusTrapOptions = {}
): void {
	const { initialFocus, returnFocus = true } = options;
	const isActive = toGetter(options.active ?? true);

	$effect(() => {
		const container = target();
		if (!container || !isActive()) return;

		const el = container;
		const trap: Trap = { container: el, returnTo: document.activeElement };
		stack.push(trap);

		// Untracked: a change to `initialFocus` must not restart the trap.
		const initial = untrack(() => initialFocus?.());
		if (initial) initial.focus();
		else if (!el.contains(document.activeElement)) {
			const first = getTabbable(el)[0];
			if (first) first.focus();
			else focusContainer(el);
		}

		function onKeydown(event: KeyboardEvent): void {
			if (event.key !== 'Tab' || event.defaultPrevented || stack.at(-1) !== trap) return;

			const tabbable = getTabbable(el);
			const first = tabbable[0];
			const last = tabbable.at(-1);

			if (!first || !last) {
				event.preventDefault();
				focusContainer(el);
				return;
			}

			const current = document.activeElement;
			const outside = current === el || !el.contains(current);

			if (event.shiftKey && (outside || current === first)) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && (outside || current === last)) {
				event.preventDefault();
				first.focus();
			}
		}

		document.addEventListener('keydown', onKeydown);

		return () => {
			document.removeEventListener('keydown', onKeydown);

			const index = stack.indexOf(trap);
			const above = stack[index + 1];
			stack.splice(index, 1);

			if (above) {
				// Released from under a newer trap: pass on the return target rather than move focus now.
				if (above.returnTo && el.contains(above.returnTo)) above.returnTo = trap.returnTo;
				return;
			}

			if (!returnFocus) return;

			// Focus already elsewhere means the user put it there, so leave it alone.
			const current = document.activeElement;
			const abandoned = !current || current === document.body || el.contains(current);
			if (abandoned && trap.returnTo instanceof HTMLElement && trap.returnTo.isConnected) {
				trap.returnTo.focus();
			}
		};
	});
}
