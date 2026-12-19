<script lang="ts">
	import { useCookie } from '$lib/browser/storage/useCookie.svelte.js';

	const name = useCookie('svelte-use-demo', 'guest', { maxAge: 60 * 60 });
</script>

<div class="demo-wrap">
	<input
		type="text"
		value={name.value}
		oninput={(event) => name.set(event.currentTarget.value)}
		aria-label="Cookie value"
	/>
	<div class="row">
		<span class="label">value</span>
		<span class="value accent">{name.value || '—'}</span>
	</div>
	<div class="actions">
		<button onclick={name.remove}>remove()</button>
	</div>
	<p class="hint">Reload the page: the value survives for an hour.</p>
</div>
