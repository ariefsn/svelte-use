import { afterEach, describe, expect, test, vi } from 'vitest';
import { useClipboardItems, type UseClipboardItemsReturn } from './useClipboardItems.svelte.js';

let cleanup = () => {};

afterEach(() => {
	cleanup();
	cleanup = () => {};
	vi.useRealTimers();
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

function setup(): UseClipboardItemsReturn {
	let api!: UseClipboardItemsReturn;
	cleanup = $effect.root(() => {
		api = useClipboardItems({ copiedDuration: 100 });
	});
	return api;
}

/** The real clipboard needs page focus and permission, so only the calls into it are stubbed. */
const stubWrite = () => vi.spyOn(navigator.clipboard, 'write').mockResolvedValue();

describe('useClipboardItems', () => {
	test('writes one item with every format, and copied resets', async () => {
		vi.useFakeTimers();
		const write = stubWrite();
		const api = setup();
		const png = new Blob(['x'], { type: 'image/png' });
		await api.copy({
			'text/plain': 'hi',
			'text/html': Promise.resolve('<b>hi</b>'),
			'image/png': png
		});

		const [item] = write.mock.calls[0][0];
		expect(item.types).toEqual(['text/plain', 'text/html', 'image/png']);
		expect(await (await item.getType('text/html')).text()).toBe('<b>hi</b>');
		expect((await item.getType('image/png')).type).toBe('image/png');

		expect(api.copied()).toBe(true);
		vi.advanceTimersByTime(100);
		expect(api.copied()).toBe(false);
	});

	test('calls write synchronously, inside the user gesture', () => {
		const write = stubWrite();
		void setup().copy({ 'text/html': new Promise<string>(() => {}) });
		expect(write).toHaveBeenCalledOnce();
	});

	test('rejects when the browser denies, and copied stays false', async () => {
		const denied = new DOMException('denied', 'NotAllowedError');
		vi.spyOn(navigator.clipboard, 'write').mockRejectedValue(denied);
		vi.spyOn(navigator.clipboard, 'read').mockRejectedValue(denied);
		const api = setup();
		await expect(api.copy({ 'text/plain': 'x' })).rejects.toBe(denied);
		await expect(api.read()).rejects.toBe(denied);
		expect(api.copied()).toBe(false);
	});

	test('read returns the items and keeps them', async () => {
		const item = new ClipboardItem({ 'text/plain': 'x' });
		vi.spyOn(navigator.clipboard, 'read').mockResolvedValue([item]);
		const api = setup();
		expect(api.items()).toEqual([]);
		expect(await api.read()).toEqual([item]);
		expect(api.items()[0]).toBe(item);
	});

	test('rejects where ClipboardItem is missing', async () => {
		vi.stubGlobal('ClipboardItem', undefined);
		const api = setup();
		expect(api.isSupported()).toBe(false);
		await expect(api.copy({ 'text/plain': 'x' })).rejects.toThrow('not supported');
		await expect(api.read()).rejects.toThrow('not supported');
	});
});
