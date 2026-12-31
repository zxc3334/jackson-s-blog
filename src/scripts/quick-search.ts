import type { SearchEntry } from '../lib/search';
import { url } from '../lib/site';

// Keep static links usable without JS. Only import React, cmdk and Radix on first open.
const link = document.querySelector<HTMLAnchorElement>('.search-link')!;
let opening = false;
let entries: SearchEntry[] | undefined;

async function openSearch(trigger: HTMLElement) {
	if (opening || document.querySelector('[data-slot="dialog-content"], [data-slot="popover-content"], dialog[open]')) return;
	opening = true;
	trigger.setAttribute('aria-busy', 'true');
	try {
		const [{ showSearch }, index] = await Promise.all([
			import('../components/ui/quick-search'),
			entries ?? loadIndex(),
		]);
		entries = index;
		showSearch(index, trigger);
	} catch {
		// A cached document can outlive its hashed chunks. The full page has an inline index.
		location.assign(link.href);
	} finally {
		opening = false;
		trigger.removeAttribute('aria-busy');
	}
}

async function loadIndex(): Promise<SearchEntry[]> {
	const embedded = document.getElementById('search-index');
	if (embedded) return JSON.parse(embedded.textContent!);
	const response = await fetch(url('search-index.json'));
	if (!response.ok) throw new Error('Search index unavailable');
	return response.json();
}

for (const trigger of document.querySelectorAll<HTMLElement>('[data-quick-search]')) {
	trigger.addEventListener('click', event => {
		if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		openSearch(trigger);
	});
}

document.addEventListener('keydown', event => {
	if (event.defaultPrevented || event.altKey || event.isComposing || document.documentElement.hasAttribute('data-work')) return;
	const command = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
	const slash = !event.ctrlKey && !event.metaKey && event.key === '/';
	if (!command && !slash) return;
	if (event.target instanceof HTMLElement && event.target.closest('dialog, [role="dialog"], [contenteditable], input, textarea, select')) return;
	event.preventDefault();
	const input = document.getElementById('search-input');
	if (slash && input) input.focus();
	else openSearch(document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : link);
});
