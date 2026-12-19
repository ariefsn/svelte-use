<script lang="ts">
	import { useResource } from '$lib/async/useResource.svelte.js';

	interface Todo {
		id: number;
		title: string;
	}

	let id = $state(1);

	const todo = useResource(
		() => id,
		async (value, { signal }): Promise<Todo> => {
			const response = await fetch(`https://jsonplaceholder.typicode.com/todos/${value}`, {
				signal
			});
			if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
			return response.json();
		},
		{ debounce: 300 }
	);
</script>

<div class="demo-wrap">
	<input type="range" min="1" max="50" bind:value={id} aria-label="Todo id" />
	<div class="row">
		<span class="label">id</span>
		<span class="value">{id}</span>
	</div>
	<div class="row">
		<span class="label">isLoading</span>
		<span class="value">{todo.isLoading()}</span>
	</div>
	<div class="row">
		<span class="label">current</span>
		<span class="value accent">{todo.current()?.title ?? '—'}</span>
	</div>
	{#if todo.error()}
		<div class="row">
			<span class="label">error</span>
			<span class="value text-danger">{todo.error()?.message}</span>
		</div>
	{/if}
	<div class="actions">
		<button onclick={todo.refetch}>refetch()</button>
	</div>
	<p class="hint">Drag quickly: only the last id is loaded, and an outdated request is aborted.</p>
</div>
