import { SvelteSet } from 'svelte/reactivity';
import { toGetter, type MaybeGetter } from '../internal/toGetter.js';

/** Options for `useSelection`. */
export interface UseSelectionOptions<T, K = T> {
	/** Identifies an item. Needed when items are re-created, e.g. on refetch. Default: the item itself. */
	key?: (item: T) => K;
	/** Items selected at the start. */
	initial?: readonly T[];
}

/** Return value of `useSelection`. */
export interface UseSelectionReturn<T> {
	/** The selected items, in list order. Items no longer in the list are left out. */
	selected: () => T[];
	/** Whether an item is selected. */
	isSelected: (item: T) => boolean;
	/** Toggles an item. With `range`, applies the same change from the last toggled item to this one. */
	toggle: (item: T, options?: { range?: boolean }) => void;
	/** Selects every item in the list. */
	selectAll: () => void;
	/** Clears the selection. */
	clear: () => void;
	/** Whether every item is selected. `false` for an empty list. */
	isAllSelected: () => boolean;
	/** Whether some but not all items are selected, for a checkbox's `indeterminate`. */
	isPartiallySelected: () => boolean;
}

/** Multi-select state for a list, with select-all and Shift-click ranges. */
export function useSelection<T, K = T>(
	items: MaybeGetter<readonly T[]>,
	options: UseSelectionOptions<T, K> = {}
): UseSelectionReturn<T> {
	const getItems = toGetter(items);
	// Without `key`, `K` defaults to `T`, so the item is its own key.
	const keyOf = options.key ?? ((item: T) => item as T & K);

	const keys = new SvelteSet<K>((options.initial ?? []).map(keyOf));

	// Plain `let`: where the next range starts, never rendered.
	let anchor: { key: K } | null = null;

	const selected = $derived(getItems().filter((item) => keys.has(keyOf(item))));

	function set(key: K, on: boolean): void {
		if (on) keys.add(key);
		else keys.delete(key);
	}

	function toggle(item: T, { range = false }: { range?: boolean } = {}): void {
		const key = keyOf(item);
		const on = !keys.has(key);

		const listed = getItems().map(keyOf);
		const from = range && anchor ? listed.indexOf(anchor.key) : -1;
		const to = listed.indexOf(key);

		if (from !== -1 && to !== -1) {
			for (const each of listed.slice(Math.min(from, to), Math.max(from, to) + 1)) set(each, on);
		} else {
			set(key, on);
		}

		anchor = { key };
	}

	return {
		selected: () => selected,
		isSelected: (item) => keys.has(keyOf(item)),
		toggle,
		selectAll: () => {
			for (const item of getItems()) keys.add(keyOf(item));
		},
		clear: () => {
			keys.clear();
			anchor = null;
		},
		isAllSelected: () => selected.length > 0 && selected.length === getItems().length,
		isPartiallySelected: () => selected.length > 0 && selected.length < getItems().length
	};
}
