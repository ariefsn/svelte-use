<script lang="ts">
	import { useFocusTrap } from '$lib/browser/interaction/useFocusTrap.svelte.js';

	let panel = $state<HTMLElement | null>(null);
	let open = $state(false);

	useFocusTrap(() => panel, { active: () => open });
</script>

<div class="demo-wrap">
	<div class="actions">
		<button onclick={() => (open = true)} disabled={open}>Open panel</button>
	</div>

	{#if open}
		<div
			bind:this={panel}
			class="bg-surface border-border flex flex-col gap-2 rounded-lg border p-3"
			role="dialog"
			aria-label="Trapped panel"
		>
			<input type="text" placeholder="First field" aria-label="First field" />
			<input type="text" placeholder="Second field" aria-label="Second field" />
			<div class="actions">
				<button onclick={() => (open = false)}>Close</button>
			</div>
		</div>
	{/if}

	<p class="hint">
		Open the panel and keep pressing Tab: focus goes around inside it. Closing returns focus to
		where it was.
	</p>
</div>
