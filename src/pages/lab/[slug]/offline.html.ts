import { readFileSync } from 'node:fs';
import type { APIRoute } from 'astro';
import { playables } from '../../../data/lab';

// 仅为明确标记的单文件 Demo 提供离线副本，原 HTML 和评测截图均保留。
export function getStaticPaths() {
	return playables.flatMap(({ slug, versions }) => versions
		.filter((version) => version.preview)
		.map(({ file }) => ({ params: { slug }, props: { file } })));
}

export const GET: APIRoute = ({ props }) => {
	const html = readFileSync(`public/${props.file}`, 'utf8');
	const offline = html.replace(/<link\b[^>]*href="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>/g, '');
	return new Response(offline, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
};
