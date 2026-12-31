/**
 * 发布产物审计（工单 06）：构建后校验产物完整性、内部链接与 RSS 合规性。
 * 用法：node scripts/check-dist.mjs
 */
import { XMLParser } from 'fast-xml-parser';
import fs from 'node:fs';
import path from 'node:path';

const DIST = 'dist';
const BASE = '/';
const failures = [];
const check = (ok, label, detail = '') => {
	console.log(`${ok ? '✓' : '✗'} ${label}${detail ? ` — ${detail}` : ''}`);
	if (!ok) failures.push(label);
};

// --- 1. 产物文件 ---
const files = [];
(function walk(dir) {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		entry.isDirectory() ? walk(full) : files.push(full);
	}
})(DIST);

const rel = files.map((f) => f.slice(DIST.length + 1));
const required = [
	'index.html', '404.html', 'lab/index.html', 'about/index.html', 'tags/index.html', 'posts/index.html',
	'notes/index.html', 'search/index.html', 'search-index.json', 'studio/cat/index.html',
	'image-bench/index.html', 'code-bench/index.html', '3d-bench/index.html',
	'rss.xml', 'favicon.svg', 'brand/cat-midnight.svg', 'brand/cat-v1.svg', 'brand/cat-v2.svg', 'brand/cat-v3.svg', 'brand/cat-v4.svg',
	'lab/moyu/index.html', 'demos/moyu/index.html', 'images/lab/moyu.webp',
	'lab/no-overtime/index.html', 'demos/no-overtime/index.html', 'images/lab/no-overtime.webp',
	'lab/cat-keyboard/index.html', 'demos/cat-keyboard/index.html', 'images/lab/cat-keyboard.webp',
];
check(
	required.every((f) => rel.includes(f)),
	'必需产物齐备',
	`${rel.length} 个文件`,
);
check(!rel.some((f) => f === 'dist' || f.includes('node_modules')), '产物中无杂项目录');

// --- 2. 内部链接无死链 ---
const htmlFiles = files.filter((f) => f.endsWith('.html'));
let linkCount = 0;
for (const file of htmlFiles) {
	const html = fs.readFileSync(file, 'utf8');
	for (const match of html.matchAll(/(?:href|src|data-active|data-mobile|data-initial|data-zoom-src|data-version|data-preview)="([^"]+)"/g)) {
		const target = match[1];
		if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(target)) continue; // 外链 / data: / 锚点跳过
		if (target.includes('${')) continue; // 跳过内联脚本中的 JS 模板字符串
		let sub;
		if (target.startsWith(BASE)) {
			sub = target.slice(BASE.length).split(/[?#]/)[0];
		} else if (target.startsWith('/')) {
			continue; // 其他绝对路径（非本站 base）跳过
		} else {
			const targetPath = target.split(/[?#]/)[0];
			if (!targetPath) continue;
			let decoded;
			try {
				decoded = decodeURIComponent(targetPath);
			} catch {
				failures.push(`非法 URL 编码 ${file} -> ${target}`);
				continue;
			}
			const resolved = path.resolve(path.dirname(file), decoded);
			const relResolved = path.relative(DIST, resolved);
			if (relResolved.startsWith('..') || path.isAbsolute(relResolved)) {
				failures.push(`站外相对链接 ${file} -> ${target}`);
				continue;
			}
			sub = relResolved;
		}
		linkCount++;
		const candidates =
			sub === ''
				? ['index.html']
				: [sub, `${sub}.html`, path.join(sub, 'index.html')].flatMap((c) => {
						try {
							return [c, decodeURIComponent(c)];
						} catch {
							return [c];
						}
					});
		if (!candidates.some((c) => fs.statSync(path.join(DIST, c), { throwIfNoEntry: false })?.isFile())) {
			failures.push(`死链 ${file} -> ${target}`);
		}
	}
}
check(!failures.some((f) => f.startsWith('死链')), '内部链接无死链', `${linkCount} 条站内链接`);

// Lab 中的原始版本和预览文件都要可访问，目录本身不能代替 index.html。
const lab = fs.readFileSync(path.join(DIST, 'lab/index.html'), 'utf8');
const previews = rel.filter((file) => /^lab\/[^/]+\/index\.html$/.test(file));
const versions = new Set();
const unsafe = [];
for (const file of previews) {
	const html = fs.readFileSync(path.join(DIST, file), 'utf8');
	const frames = html.match(/<iframe\b[^>]*>/g) ?? [];
	if (frames.length !== 1 || !/ sandbox="allow-scripts"/.test(frames[0]) || !/ referrerpolicy="no-referrer"/.test(frames[0])) {
		unsafe.push(file);
	}
	for (const [, version] of html.matchAll(/data-version="([^"]+)"/g)) versions.add(version);
}
check(previews.length > 0 && previews.every((f) => lab.includes(`href="/${path.dirname(f)}/"`)), 'Lab 收录所有预览页', `${previews.length} 项`);
check(unsafe.length === 0, 'Lab 沙箱仅启用脚本且不发送来源', unsafe.join(', '));
const demos = rel.filter((file) => /^demos\/(code-bench|code-evals)\/.+\.html$/.test(file));
check(demos.length > 0 && demos.every((file) => versions.has(`/${file}`)), '编程评测 Demo 均可在 Lab 切换', `${demos.length} 份`);

// --- 3. RSS 2.0 合规性 ---
const xml = fs.readFileSync(path.join(DIST, 'rss.xml'), 'utf8');
const channel = new XMLParser({ ignoreAttributes: false }).parse(xml).rss?.channel;
check(xml.startsWith('<?xml'), 'RSS 含 XML 声明');
check(channel?.title && channel?.link && channel?.description, 'RSS channel 字段完整');
const items = channel?.item ? [channel.item].flat() : [];
check(items.length > 0, 'RSS 含文章条目', `${items.length} 条`);
check(
	items.every((i) => i.title && i.link && i.pubDate && i.guid),
	'RSS 每条含 title/link/pubDate/guid',
);

check(
	items.every((item) => {
		if (!URL.canParse(item.link)) return false;
		const target = new URL(item.link);
		return target.origin === new URL(channel.link).origin && fs.existsSync(path.join(DIST, target.pathname, 'index.html'));
	}),
	'RSS 条目链接均指向本站页面',
);

// --- 4. 草稿隔离 ---
const draftMarker = '未完成的草稿标题';
const leaked = files.filter((f) => fs.readFileSync(f, 'utf8').includes(draftMarker));
check(leaked.length === 0, '草稿未泄露到产物', leaked.join(', ') || '无命中');

// --- 5. 每条 RSS/搜索索引链接可解析 ---
const searchHtml = fs.readFileSync(path.join(DIST, 'search/index.html'), 'utf8');
const indexMatch = searchHtml.match(/<script type="application\/json" id="search-index">([\s\S]*?)<\/script>/);
check(Boolean(indexMatch), '搜索索引内嵌于 search 页');
if (indexMatch) {
	const index = JSON.parse(indexMatch[1].replace(/&#(\d+);/g, (_, c) => String.fromCharCode(Number(c))));
	check(
		index.every((p) => fs.existsSync(path.join(DIST, p.url.slice(BASE.length), 'index.html'))),
		'搜索索引链接均指向真实页面',
		`${index.length} 条`,
	);
}

// --- 6. 主题切换脚本行为（在最小 DOM 桩上执行真实产物中的代码）---
const indexHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
// The default scene must work without JavaScript. Keep all locally selectable variants in sync.
const studioHtml = fs.readFileSync(path.join(DIST, 'studio/cat/index.html'), 'utf8');
const catSlots = [...indexHtml.matchAll(/data-cat-slot="([^"]+)"/g)].map(match => match[1]);
const choices = [...studioHtml.matchAll(/data-apply-cat="([^"]+)"/g)].map(match => match[1]);
check(
	catSlots.includes('midnight') && indexHtml.includes('data-cat="midnight"') &&
	indexHtml.includes('id="brand-mark" src="/brand/cat-midnight.svg"') && indexHtml.includes('rel="icon" href="/favicon.svg"'),
	'深夜猫、导航头像与标签页图标已在首屏输出',
);
check(
	choices.length === catSlots.length && choices.every(id => catSlots.includes(id)),
	'工作台与首页的形象清单一致', `${choices.length} 款`,
);
const initScript = indexHtml.match(/<head>.*?<script>([\s\S]*?)<\/script>/)?.[1];
const toggleScript = indexHtml.match(/<script id="theme-switch">([\s\S]*?)<\/script>/)?.[1];
check(Boolean(initScript && toggleScript), '主题初始化与切换脚本均已内联');

if (initScript && toggleScript) {
	const run = (systemDark, stored) => {
		const store = new Map(stored ? [['theme', stored]] : []);
		const doc = { documentElement: { dataset: {} } };
		const button = { handlers: {}, addEventListener: (_, fn) => (button.handlers.click = fn) };
		globalThis.document = { ...doc, getElementById: () => button };
		globalThis.localStorage = {
			getItem: (k) => store.get(k) ?? null,
			setItem: (k, v) => store.set(k, v),
		};
		globalThis.matchMedia = () => ({ matches: systemDark });
		new Function(initScript)();
		const afterInit = document.documentElement.dataset.theme;
		new Function(toggleScript)();
		button.handlers.click();
		return { afterInit, afterClick: document.documentElement.dataset.theme, persisted: store.get('theme') };
	};

	const firstVisit = run(true, null);
	check(firstVisit.afterInit === 'dark', '无存储时跟随系统暗色偏好', `data-theme=${firstVisit.afterInit}`);
	check(run(false, null).afterInit === 'light', '无存储时跟随系统亮色偏好');
	check(run(false, 'dark').afterInit === 'dark', '已有存储时优先使用存储值');
	check(
		firstVisit.afterClick === 'light' && firstVisit.persisted === 'light',
		'点击切换后同步写入 localStorage',
		`${firstVisit.afterInit} → ${firstVisit.afterClick}`,
	);
}

if (failures.length) console.error(failures.join('\n'));
console.log(`\n${failures.length === 0 ? '✅ 产物审计通过' : `❌ ${failures.length} 项未通过`}`);
process.exit(failures.length === 0 ? 0 : 1);
