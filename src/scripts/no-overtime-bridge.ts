/** Narrow host bridge for sandboxed G04《今天不加班》: persists best flight record & forwards Space/R. */
export function connectNoOvertime(frame: HTMLIFrameElement) {
	const app = 'no-overtime.v1';
	let best = { time: null as number | null, score: 0, rank: '', flights: 0 };

	function merge(data: unknown) {
		if (!data || typeof data !== 'object') return;
		const d = data as Record<string, unknown>;
		const ranks: Record<string, number> = { '': 0, C: 1, B: 2, A: 3, S: 4 };
		if (typeof d.score === 'number' && Number.isFinite(d.score) && d.score >= 0 && d.score <= 99999) {
			best.score = Math.max(best.score, Math.round(d.score));
		}
		if (typeof d.time === 'number' && Number.isFinite(d.time) && d.time > 0 && d.time < 600) {
			best.time = best.time == null ? d.time : Math.min(best.time, d.time);
		}
		if (typeof d.rank === 'string' && d.rank in ranks && ranks[d.rank] > ranks[best.rank]) {
			best.rank = d.rank;
		}
		if (typeof d.flights === 'number' && Number.isSafeInteger(d.flights) && d.flights >= 0 && d.flights < 100000) {
			best.flights = Math.max(best.flights, d.flights);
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
		if (event.code === 'Space') {
			event.preventDefault();
			if (!event.repeat) {
				frame.contentWindow?.postMessage({ app, type: 'launch' }, '*');
				frame.contentWindow?.postMessage({ app, type: 'dive', active: true }, '*');
			}
		}
		if (event.code === 'KeyR' && !event.repeat) {
			frame.contentWindow?.postMessage({ app, type: 'restart' }, '*');
		}
	});
	window.addEventListener('keyup', (event) => {
		if (event.code === 'Space') frame.contentWindow?.postMessage({ app, type: 'dive', active: false }, '*');
	});
	window.addEventListener('storage', (event) => { if (event.key === app) sync(); });
	sync();
}
