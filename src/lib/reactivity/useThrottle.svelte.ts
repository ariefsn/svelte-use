/**
 * Throttles a reactive getter: the first change passes at once, later ones at most once per
 * `delay` milliseconds. The latest value always arrives.
 */
export function useThrottle<T>(getter: () => T, delay = 300): () => T {
	const initial = getter();

	// Raw, so the value keeps its identity and can be compared with the source.
	let throttled = $state.raw<T>(initial);

	// Plain `let`s: bookkeeping, never reactive.
	let current = initial;
	let lastUpdate = -Infinity;

	$effect(() => {
		const value = getter();
		if (Object.is(value, current)) return;

		function update(): void {
			lastUpdate = Date.now();
			current = value;
			throttled = value;
		}

		const remaining = delay - (Date.now() - lastUpdate);
		if (remaining <= 0) {
			update();
			return;
		}

		const id = setTimeout(update, remaining);
		return () => clearTimeout(id);
	});

	return () => throttled;
}
