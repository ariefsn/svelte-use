/** Whether an element takes typed text, so keyboard shortcuts should leave it alone. */
export function isEditable(el: Element | null): boolean {
	if (!el) return false;
	const tag = el.tagName;
	if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
	return el instanceof HTMLElement && el.isContentEditable;
}
