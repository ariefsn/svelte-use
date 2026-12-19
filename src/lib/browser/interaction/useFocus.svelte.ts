/** Options for `useFocus`. */
export interface UseFocusOptions {
	/** Also count focus on any descendant, like CSS `:focus-within`. Default `false`. */
	within?: boolean;
}

/**
 * Tracks whether an element holds keyboard focus. With `within`, focus on a descendant counts too.
 */
export function useFocus(
	target: () => HTMLElement | null | undefined,
	options: UseFocusOptions = {}
): {
	focused: () => boolean;
} {
	const { within = false } = options;

	let focused = $state(false);

	$effect(() => {
		if (typeof document === 'undefined') return;

		const el = target();
		if (!el) return;

		// `focusin`/`focusout` bubble, `focus`/`blur` do not.
		const focusEvent = within ? 'focusin' : 'focus';
		const blurEvent = within ? 'focusout' : 'blur';

		function onFocus() {
			focused = true;
		}

		function onBlur(event: FocusEvent) {
			// Moving between two descendants is not a loss of focus.
			if (within && event.relatedTarget instanceof Node && el?.contains(event.relatedTarget))
				return;
			focused = false;
		}

		if (within && el.contains(document.activeElement)) focused = true;

		el.addEventListener(focusEvent, onFocus);
		el.addEventListener(blurEvent, onBlur);

		return () => {
			el.removeEventListener(focusEvent, onFocus);
			el.removeEventListener(blurEvent, onBlur);
			focused = false;
		};
	});

	return {
		focused: () => focused
	};
}
