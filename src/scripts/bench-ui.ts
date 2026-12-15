/** 评测展示页共用的客户端交互：一键复制与图片灯箱 */

export function initCopyButtons(selector = '.bench-copy-btn') {
	document.querySelectorAll<HTMLButtonElement>(selector).forEach((btn) => {
		btn.addEventListener('click', async () => {
			let text = btn.dataset.copyText ?? '';
			if (!text && btn.dataset.copyTarget) {
				const target = document.querySelector(btn.dataset.copyTarget);
				text = target?.textContent ?? '';
			}
			if (!text) return;
			const prev = btn.textContent;
			try {
				await navigator.clipboard.writeText(text);
				btn.textContent = '已复制 ✓';
			} catch {
				btn.textContent = '复制失败';
			}
			setTimeout(() => {
				btn.textContent = prev;
			}, 1600);
		});
	});
}

interface LightboxOptions {
	rootId: string;
	imgId: string;
	captionId: string;
	triggerSelector: string;
}

export function initLightbox({ rootId, imgId, captionId, triggerSelector }: LightboxOptions) {
	const lightbox = document.getElementById(rootId);
	const lightboxImg = document.getElementById(imgId) as HTMLImageElement | null;
	const lightboxCaption = document.getElementById(captionId);
	if (!lightbox || !lightboxImg || !lightboxCaption) return;

	const closeLightbox = () => {
		lightbox.hidden = true;
		lightboxImg.src = '';
		document.body.style.overflow = '';
	};

	document.querySelectorAll<HTMLButtonElement>(triggerSelector).forEach((btn) => {
		btn.addEventListener('click', () => {
			const src = btn.dataset.zoomSrc ?? '';
			const caption = btn.dataset.zoomCaption ?? '';
			if (!src) return;
			lightboxImg.src = src;
			lightboxImg.alt = caption;
			lightboxCaption.textContent = caption;
			lightbox.hidden = false;
			document.body.style.overflow = 'hidden';
		});
	});

	document.querySelectorAll('[data-lightbox-close]').forEach((el) => {
		el.addEventListener('click', closeLightbox);
	});

	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape' && !lightbox.hidden) {
			closeLightbox();
		}
	});
}
