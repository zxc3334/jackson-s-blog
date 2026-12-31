/** 通用评测交互。使用原生按钮与 dialog，焦点限制、Esc 和关闭后的焦点恢复由浏览器处理。 */
function initCopyButtons() {
	document.querySelectorAll<HTMLButtonElement>('.bench-copy-btn').forEach((button) => {
		const label = button.textContent;
		let timer: number;
		button.setAttribute('aria-live', 'polite');
		button.addEventListener('click', async () => {
			const text = button.dataset.copyText ?? document.querySelector(button.dataset.copyTarget!)?.textContent;
			if (!text) return;
			try {
				await navigator.clipboard.writeText(text);
				button.textContent = '已复制 ✓';
			} catch {
				button.textContent = '复制失败';
			}
			window.clearTimeout(timer);
			timer = window.setTimeout(() => { button.textContent = label; }, 1600);
		});
	});
}

function initLightbox() {
	const dialog = document.querySelector<HTMLDialogElement>('.bench-lightbox')!;
	const image = dialog.querySelector('img')!;
	const title = dialog.querySelector('#zoom-title')!;
	document.querySelectorAll<HTMLButtonElement>('[data-zoom-src]').forEach((button) => {
		button.addEventListener('click', () => {
			image.src = button.dataset.zoomSrc!;
			image.alt = button.dataset.zoomCaption ?? '';
			title.textContent = image.alt;
			dialog.showModal();
		});
	});
	dialog.addEventListener('click', (event) => {
		if (event.target === dialog) dialog.close();
	});
	dialog.addEventListener('close', () => image.removeAttribute('src'));
}

function initFilters() {
	const buttons = document.querySelectorAll<HTMLButtonElement>('.bench-filters [data-filter]');
	const sections = document.querySelectorAll<HTMLElement>('[data-section]');
	const frames = document.getElementById('global-frame-switch');
	function apply(filter: string) {
		buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
		sections.forEach((section) => {
			section.hidden = filter !== 'all' && section.dataset.section !== filter;
		});
		if (frames) frames.hidden = filter === 'backend';
	}
	buttons.forEach((button) => button.addEventListener('click', () => apply(button.dataset.filter!)));

	// 同时覆盖题号、题库表格和浏览器历史中的深链接。
	function reveal(hash: string) {
		const target = document.getElementById(hash.slice(1));
		if (target?.closest('[data-section][hidden]')) {
			apply('all');
			target.scrollIntoView();
		}
	}
	document.querySelectorAll<HTMLAnchorElement>('a[href^="#case-"]').forEach((link) => {
		link.addEventListener('click', () => reveal(link.hash));
	});
	window.addEventListener('hashchange', () => reveal(location.hash));
}

export function initBench() {
	initCopyButtons();
	initLightbox();
	initFilters();
}
