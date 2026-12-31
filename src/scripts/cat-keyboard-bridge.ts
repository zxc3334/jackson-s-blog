/** Narrow host bridge for sandboxed G05《猫主子别踩回车！》: persists high score & forwards Space/R. */
export function connectCatKeyboard(frame: HTMLIFrameElement) {
	const app = 'cat-keyboard.v1';
	let best = { score: 0, rank: '', shipped: 0, plays: 0 };

	function merge(data: unknown) {
		if (!data || typeof data !== 'object') return;
		const d = data as Record<string, unknown>;
		const ranks: Record<string, number> = { '': 0, C: 1, B: 2, A: 3, S: 4 };
		if (typeof d.score === 'number' && Number.isFinite(d.score) && d.score >= 0 && d.score <= 999999) {
			best.score = Math.max(best.score, Math.round(d.score));
		}
		if (typeof d.shipped === 'number' && Number.isSafeInteger(d.shipped) && d.shipped >= 0 && d.shipped < 10000) {
			best.shipped = Math.max(best.shipped, d.shipped);
		}
		if (typeof d.plays === 'number' && Number.isSafeInteger(d.plays) && d.plays >= 0 && d.plays < 100000) {
			best.plays = Math.max(best.plays, d.plays);
		}
		if (typeof d.rank === 'string' && d.rank in ranks && ranks[d.rank] > ranks[best.rank]) {
			best.rank = d.rank;
		}
	}

	function sync() {
		try { merge(JSON.parse(localStorage.getItem(app) ?? 'null')); } catch {}
		frame.contentWindow?.postMessage({ app, type: 'restore', data: best }, '*');
	}

	window.addEventListener('message', (event) => {
		if (event.source !== frame.contentWindow || event.origin !== 'null' || event.data?.app !== app) return;
		if (event.data.type === 'load') sync();
		if (event.data.type === 'save') {
			merge(event.data.data);
			try { localStorage.setItem(app, JSON.stringify(best)); } catch {}
		}
	});

	window.addEventListener('keydown', (event) => {
		if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
		if (document.querySelector('[role=dialog]')) return;
		if (event.target instanceof HTMLElement && event.target.closest('a, button, input, select, textarea, [contenteditable]')) return;
		if (frame.getBoundingClientRect().bottom < innerHeight / 2) return;
		if (event.code === 'Space' && !event.repeat) {
			event.preventDefault();
			frame.contentWindow?.postMessage({ app, type: 'space' }, '*');
		}
		if (event.code === 'KeyR' && !event.repeat) {
			frame.contentWindow?.postMessage({ app, type: 'restart' }, '*');
		}
	});
	window.addEventListener('storage', (event) => { if (event.key === app) sync(); });
	sync();
}
