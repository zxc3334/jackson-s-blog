/** Narrow interface for the opaque-origin fishing game. Never pass through arbitrary storage keys. */
export function connectMoyu(frame: HTMLIFrameElement) {
	const app = 'moyu.v1';
	const title = document.title;
	const root = document.documentElement;
	const fish = new Set<string>();
	let high = 0;
	let persisted = true;
	function merge(data: unknown) {
		if (!data || typeof data !== 'object' || !('ids' in data) || !('high' in data)) return;
		if (!Array.isArray(data.ids) || data.ids.length > 16 || !data.ids.every(id => typeof id === 'string' && /^[a-z]{1,12}$/.test(id))) return;
		if (typeof data.high !== 'number' || !Number.isSafeInteger(data.high) || data.high < 0 || data.high > 2700) return;
		for (const id of data.ids) if (fish.size < 16) fish.add(id);
		high = Math.max(high, data.high);
	}
	function sync() {
		try { merge(JSON.parse(localStorage.getItem(app) ?? 'null')); } catch { persisted = false; }
		frame.contentWindow?.postMessage({ app, type: 'restore', data: { ids: [...fish], high }, persisted }, '*');
	}
	function work(active: boolean) {
		root.toggleAttribute('data-work', active);
		document.title = active ? 'Service Console · Overview' : title;
	}
	window.addEventListener('message', (event) => {
		if (event.source !== frame.contentWindow || event.origin !== 'null' || event.data?.app !== app) return;
		const {type, data} = event.data;
		if (type === 'load') { work(false); sync(); }
		if (type === 'work' && typeof data === 'boolean') work(data);
		if (type === 'save') {
			merge(data);
			try { localStorage.setItem(app, JSON.stringify({ ids: [...fish], high })); }
			catch { persisted = false; sync(); }
		}
	});
	// Let a keyboard player start before the iframe receives focus. Keep Space on links and buttons native.
	let holding = false;
	function release(cancel = false) {
		if (!holding) return;
		holding = false;
		frame.contentWindow?.postMessage({ app, type: cancel ? 'cancel' : 'release' }, '*');
	}
	window.addEventListener('keydown', (event) => {
		if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.defaultPrevented || document.querySelector('[role=dialog]')) return;
		if (event.key === 'Escape' && !event.repeat) frame.contentWindow?.postMessage({ app, type: 'work' }, '*');
		if (event.code !== 'Space' || root.hasAttribute('data-work') || event.shiftKey) return;
		if (event.target instanceof HTMLElement && event.target.closest('a, button, input, select, textarea, [contenteditable]')) return;
		if (frame.getBoundingClientRect().bottom < innerHeight / 2) return;
		event.preventDefault();
		if (!event.repeat) {
			holding = true;
			frame.contentWindow?.postMessage({ app, type: 'press' }, '*');
		}
	});
	window.addEventListener('keyup', event => { if (event.code === 'Space') release(); });
	window.addEventListener('blur', () => release(true));
	window.addEventListener('storage', (event) => { if (event.key === app) sync(); });
	// Either the frame or the parent can finish loading first.
	sync();
}
