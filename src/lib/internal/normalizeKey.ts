/** Normalises a raw `KeyboardEvent.key` value to a lowercase canonical name. */
export function normalizeKey(key: string): string {
	const lower = key.toLowerCase();
	switch (lower) {
		case 'control':
			return 'ctrl';
		case 'escape':
			return 'esc';
		case ' ':
			return 'space';
		case 'arrowup':
			return 'up';
		case 'arrowdown':
			return 'down';
		case 'arrowleft':
			return 'left';
		case 'arrowright':
			return 'right';
		default:
			return lower;
	}
}
