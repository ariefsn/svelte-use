import { describe, expect, test } from 'vitest';
import { useSelection } from './useSelection.svelte.js';

const list = ['a', 'b', 'c', 'd', 'e'];

describe('useSelection', () => {
	test('toggles items and reports them in list order', () => {
		const selection = useSelection(list, { initial: ['d'] });
		selection.toggle('b');
		expect(selection.selected()).toEqual(['b', 'd']);
		expect(selection.isSelected('b')).toBe(true);
		expect(selection.isPartiallySelected()).toBe(true);
		selection.toggle('b');
		expect(selection.selected()).toEqual(['d']);
	});

	test('selects a range in both directions', () => {
		const selection = useSelection(list);
		selection.toggle('b');
		selection.toggle('d', { range: true });
		expect(selection.selected()).toEqual(['b', 'c', 'd']);
		selection.clear();
		selection.toggle('d');
		selection.toggle('b', { range: true });
		expect(selection.selected()).toEqual(['b', 'c', 'd']);
	});

	test('a range also deselects', () => {
		const selection = useSelection(list, { initial: list });
		selection.toggle('b');
		selection.toggle('d', { range: true });
		expect(selection.selected()).toEqual(['a', 'e']);
	});

	test('a range without a starting point toggles one item', () => {
		const selection = useSelection(list);
		selection.toggle('c', { range: true });
		expect(selection.selected()).toEqual(['c']);
	});

	test('selectAll and clear', () => {
		const selection = useSelection(list);
		selection.selectAll();
		expect(selection.isAllSelected()).toBe(true);
		expect(selection.isPartiallySelected()).toBe(false);
		selection.clear();
		expect(selection.selected()).toEqual([]);
	});

	test('an empty list is not all selected', () => {
		expect(useSelection<string>([]).isAllSelected()).toBe(false);
	});

	test('drops items that leave the list', () => {
		let items = $state(['a', 'b', 'c']);
		const selection = useSelection(() => items);
		selection.selectAll();
		items = ['a', 'c'];
		expect(selection.selected()).toEqual(['a', 'c']);
		expect(selection.isAllSelected()).toBe(true);
	});

	test('key survives items being re-created', () => {
		let rows = $state([{ id: 1 }, { id: 2 }]);
		const selection = useSelection(() => rows, { key: (row) => row.id });
		selection.toggle(rows[1]);
		rows = [{ id: 1 }, { id: 2 }];
		expect(selection.selected()).toEqual([{ id: 2 }]);
		expect(selection.isSelected({ id: 2 })).toBe(true);
	});
});
