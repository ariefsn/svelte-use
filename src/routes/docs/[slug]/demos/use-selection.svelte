<script lang="ts">
	import { useSelection } from '$lib/state/useSelection.svelte.js';

	const files = ['report.pdf', 'notes.md', 'photo.jpg', 'budget.xlsx', 'logo.svg'];
	const selection = useSelection(files);
</script>

<div class="demo-wrap">
	<label class="flex items-center gap-2 text-[0.88rem]">
		<input
			type="checkbox"
			checked={selection.isAllSelected()}
			indeterminate={selection.isPartiallySelected()}
			onchange={() => (selection.isAllSelected() ? selection.clear() : selection.selectAll())}
		/>
		Select all
	</label>
	{#each files as file (file)}
		<label class="flex items-center gap-2 text-[0.88rem] select-none">
			<input
				type="checkbox"
				checked={selection.isSelected(file)}
				onclick={(event) => selection.toggle(file, { range: event.shiftKey })}
			/>
			{file}
		</label>
	{/each}
	<div class="row">
		<span class="label">selected</span>
		<span class="value accent">{selection.selected().join(', ') || '—'}</span>
	</div>
	<p class="hint">Click one, then Shift-click another to select everything in between.</p>
</div>
