<script lang="ts">
	import { useClipboardItems } from '$lib/browser/useClipboardItems.svelte.js';

	const clipboard = useClipboardItems();
	let message = $state('');

	/** Draws a small PNG, so there is a real image to paste somewhere. */
	function drawImage(): Promise<Blob> {
		const canvas = document.createElement('canvas');
		canvas.width = 160;
		canvas.height = 80;
		const context = canvas.getContext('2d');
		if (context) {
			context.fillStyle = '#a78bfa';
			context.fillRect(0, 0, 160, 80);
		}
		return new Promise((resolve, reject) =>
			canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))))
		);
	}

	async function run(action: () => Promise<string>) {
		try {
			message = await action();
		} catch (error) {
			message = error instanceof Error ? error.message : String(error);
		}
	}

	const copyImage = () =>
		run(async () => {
			await clipboard.copy({ 'image/png': drawImage() });
			return 'Image copied';
		});

	const copyRich = () =>
		run(async () => {
			await clipboard.copy({ 'text/html': '<b>Bold</b> text', 'text/plain': 'Bold text' });
			return 'Rich text copied';
		});

	const read = () =>
		run(async () => {
			const items = await clipboard.read();
			return items.flatMap((item) => item.types).join(', ') || 'Clipboard is empty';
		});
</script>

<div class="demo-wrap">
	{#if clipboard.isSupported()}
		<div class="actions">
			<button onclick={copyImage}>Copy image</button>
			<button onclick={copyRich}>Copy rich text</button>
			<button onclick={read}>Read formats</button>
		</div>
		<div class="row">
			<span class="label">copied</span>
			<span class="value accent">{clipboard.copied()}</span>
		</div>
		<div class="row">
			<span class="label">result</span>
			<span class="value">{message || '—'}</span>
		</div>
	{:else}
		<p class="muted">Rich clipboard content is not supported in this browser.</p>
	{/if}
	<p class="hint">Copy, then paste into a document or chat. Reading asks for permission.</p>
</div>
