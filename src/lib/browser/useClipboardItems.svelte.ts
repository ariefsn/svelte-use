import { useSupported } from './useSupported.svelte.js';

/** Content for one format. A promise lets `copy()` run in the click, before the data is ready. */
export type ClipboardContent = string | Blob | Promise<string | Blob>;

/** Options for `useClipboardItems`. */
export interface UseClipboardItemsOptions {
	/** Milliseconds `copied` stays `true` after a copy. Default `1500`. */
	copiedDuration?: number;
}

/** Return value of `useClipboardItems`. */
export interface UseClipboardItemsReturn {
	/** Whether the browser can read and write rich clipboard content. */
	isSupported: () => boolean;
	/** The items from the last `read()`. */
	items: () => ClipboardItem[];
	/** `true` for a short time after a successful copy. */
	copied: () => boolean;
	/** Copies one item in one or more formats, keyed by MIME type. Rejects when it fails. */
	copy: (content: Record<string, ClipboardContent>) => Promise<void>;
	/** Reads the clipboard. The browser may ask for permission, and rejects when denied. */
	read: () => Promise<ClipboardItem[]>;
}

function toBlob(content: string | Blob, type: string): Blob {
	return typeof content === 'string' ? new Blob([content], { type }) : content;
}

/** Copies and reads images, HTML and other rich content. For plain text, use `useClipboard`. */
export function useClipboardItems(options: UseClipboardItemsOptions = {}): UseClipboardItemsReturn {
	const { copiedDuration = 1500 } = options;

	const isSupported = useSupported(
		() => typeof ClipboardItem === 'function' && typeof navigator.clipboard?.write === 'function'
	);

	let items = $state.raw<ClipboardItem[]>([]);
	let copied = $state(false);

	// Plain `let`: timer bookkeeping, never reactive.
	let resetTimer: ReturnType<typeof setTimeout> | undefined;

	function assertSupported(): void {
		if (!isSupported()) throw new Error('Rich clipboard content is not supported here.');
	}

	async function copy(content: Record<string, ClipboardContent>): Promise<void> {
		assertSupported();

		// No `await` before `write()`: Safari only allows it directly inside the user's click.
		const entries = Object.entries(content).map(([type, value]) => [
			type,
			value instanceof Promise
				? value.then((resolved) => toBlob(resolved, type))
				: toBlob(value, type)
		]);
		await navigator.clipboard.write([new ClipboardItem(Object.fromEntries(entries))]);

		copied = true;
		clearTimeout(resetTimer);
		resetTimer = setTimeout(() => {
			copied = false;
		}, copiedDuration);
	}

	async function read(): Promise<ClipboardItem[]> {
		assertSupported();
		items = await navigator.clipboard.read();
		return items;
	}

	$effect(() => () => clearTimeout(resetTimer));

	return {
		isSupported,
		items: () => items,
		copied: () => copied,
		copy,
		read
	};
}
