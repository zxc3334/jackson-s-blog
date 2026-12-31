const form = document.querySelector<HTMLFormElement>('#lab-tools')!;
const types = Array.from(form.querySelectorAll<HTMLButtonElement>('[data-type]'));
const input = form.querySelector<HTMLInputElement>('input[name=q]')!;
const picker = form.querySelector<HTMLElement>('.tag-picker')!;
const launch = picker.querySelector('button')!;
const results = form.querySelector<HTMLElement>('.results')!;
const chips = form.querySelector<HTMLElement>('.filter-chips')!;
const groups = document.querySelectorAll<HTMLElement>('.lab-group');
const cards = Array.from(document.querySelectorAll<HTMLElement>('.lab-card'), el => ({
	el, tags: JSON.parse(el.dataset.tags!) as string[],
}));
const tags = [...new Set(cards.flatMap(card => card.tags))].sort((a, b) => a.localeCompare(b, 'zh-CN'));
const params = new URLSearchParams(location.search);
let type = types.find(btn => btn.dataset.type === params.get('type'))?.dataset.type ?? 'all';
let tag = tags.find(item => item === params.get('tag')) ?? '';
input.value = params.get('q') ?? '';
let updatePicker: ((value: string) => void) | undefined;

// Keep React out of the default Lab payload. The server-rendered trigger is replaced on first use.
async function openPicker() {
	if (launch.hasAttribute('aria-busy')) return;
	launch.setAttribute('aria-busy', 'true');
	try {
		const { mountPicker } = await import('../components/ui/tag-picker');
		updatePicker = mountPicker(picker, {
			value: tag,
			options: ['', ...tags].map(label => ({
				tag: label, count: cards.filter(card => !label || card.tags.includes(label)).length,
			})),
			onChange: next => { tag = next; filter(); },
		});
	} catch {
		// Keep the text search and type filters available if a lazy chunk was evicted.
		launch.removeAttribute('aria-busy');
		launch.querySelector('span')!.textContent = '点击重试';
	}
}
launch.addEventListener('click', openPicker);
launch.addEventListener('keydown', event => {
	if (event.key === 'ArrowDown') { event.preventDefault(); openPicker(); }
});

function chip(label: string, remove: () => void) {
	const button = document.createElement('button');
	button.type = 'button';
	button.className = 'tag';
	button.setAttribute('aria-label', `移除条件：${label}`);
	button.textContent = `${label} ×`;
	button.addEventListener('click', () => {
		remove();
		filter();
		(chips.querySelector('button') ?? input).focus();
	});
	chips.append(button);
}

function filter() {
	const query = input.value.trim();
	const q = query.toLowerCase();
	types.forEach(btn => btn.setAttribute('aria-pressed', String(type === btn.dataset.type)));
	if (updatePicker) updatePicker(tag);
	else {
		launch.querySelector('span')!.textContent = tag || '全部标签';
		launch.dataset.filtered = String(!!tag);
		launch.setAttribute('aria-label', `按标签筛选：${tag || '全部标签'}`);
	}
	let count = 0;
	for (const { el, tags } of cards) {
		const matches = (type === 'all' || el.dataset.kind === type) && (!tag || tags.includes(tag));
		el.hidden = !matches || !el.dataset.keywords!.includes(q);
		if (!el.hidden) count++;
	}
	groups.forEach(group => group.hidden = !group.querySelector('.lab-card:not([hidden])'));
	results.hidden = !query && !tag && type === 'all';
	results.querySelector('[role=status]')!.textContent = count ? `找到 ${count} 项` : '没有匹配的作品，试试移除一个条件。';
	chips.replaceChildren();
	if (type !== 'all') chip(types.find(btn => btn.dataset.type === type)!.dataset.label!, () => { type = 'all'; });
	if (tag) chip(tag, () => { tag = ''; });
	if (query) chip(`“${query}”`, () => { input.value = ''; });
	const current = new URL(location.href);
	for (const [key, val] of Object.entries({ type: type === 'all' ? '' : type, tag, q: query })) {
		if (val) current.searchParams.set(key, val);
		else current.searchParams.delete(key);
	}
	if (current.href !== location.href) history.replaceState(null, '', current);
}

types.forEach(btn => btn.addEventListener('click', () => { type = btn.dataset.type!; filter(); }));
input.addEventListener('input', filter);
form.addEventListener('submit', event => { event.preventDefault(); filter(); });
form.addEventListener('reset', event => {
	event.preventDefault();
	input.value = tag = '';
	type = 'all';
	filter();
	types[0].focus();
});
filter();
form.hidden = false;
