<script lang="ts">
	import { useThrottle } from '$lib/reactivity/useThrottle.svelte.js';

	let raw = $state(50);
	const throttled = useThrottle(() => raw, 500);
</script>

<div class="demo-wrap">
	<p class="hint">Drag the slider: the throttled value follows at most twice per second.</p>
	<input type="range" min="0" max="100" bind:value={raw} aria-label="Value" />
	<div class="row">
		<span class="label">raw value</span>
		<span class="value">{raw}</span>
	</div>
	<div class="row">
		<span class="label">throttled</span>
		<span class="value accent">{throttled()}</span>
	</div>
</div>
