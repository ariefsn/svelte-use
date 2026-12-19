<script lang="ts">
	import { useHotkeys } from '$lib/browser/useHotkeys.svelte.js';

	let last = $state('—');
	let count = $state(0);
	let enabled = $state(true);

	function record(name: string) {
		last = name;
		count += 1;
	}

	useHotkeys(
		{
			'mod+k': () => record('mod+k'),
			'shift+d': () => record('shift+d'),
			'?': () => record('?')
		},
		{ enabled: () => enabled }
	);
</script>

<div class="demo-wrap">
	<div class="row">
		<span class="label">last shortcut</span>
		<span class="value accent">{last}</span>
	</div>
	<div class="row">
		<span class="label">times</span>
		<span class="value">{count}</span>
	</div>
	<input
		type="text"
		placeholder="Shortcuts are ignored while typing here"
		aria-label="Test field"
	/>
	<div class="actions">
		<button onclick={() => (enabled = !enabled)}>{enabled ? 'Disable' : 'Enable'}</button>
	</div>
	<p class="hint">Press Cmd+K (Ctrl+K on Windows and Linux), Shift+D or ? on this page.</p>
</div>
