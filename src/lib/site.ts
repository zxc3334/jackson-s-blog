/** 站点级常量与站内路径 */
export const SITE = {
	title: 'Jackson 的博客',
	description: 'Jackson 的技术博客与 Vibe Lab。记录后端、基础设施与 AI 工程，分享模型实测和可直接体验的交互作品。',
	author: 'Jackson',
	github: 'https://github.com/zxc3334',
	lang: 'zh-CN',
} as const;

export const NAV_LINKS = [
	{ href: '', label: '首页' },
	{ href: 'lab/', label: 'Vibe Lab' },
	{ href: 'posts/', label: '文章' },
	{ href: 'notes/', label: '笔记' },
	{ href: 'about/', label: '关于' },
] as const;

// Astro 的 BASE_URL 不带尾斜杠，统一从这里生成站内路径。
const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '');

export function url(path = '') {
	return path ? `${BASE}/${path.replace(/^\/+/, '')}` : `${BASE}/`;
}

export function absoluteUrl(path: string, site: URL | undefined) {
	return new URL(url(path), site ?? 'https://evalmyvibe.cn').href;
}

export function navSection(pathname: string) {
	const path = pathname.slice(BASE.length).replace(/^\//, '').replace(/\/?$/, '/');
	if (path === '/') return '';
	if (/^(code|3d|image)-bench\//.test(path)) return 'lab/';
	if (path.startsWith('posts/notes/')) return 'notes/';
	if (path.startsWith('tags/')) return 'posts/';
	return path.split('/')[0] + '/';
}
