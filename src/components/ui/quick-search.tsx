import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, ArrowUpRight, BookOpen, CornerDownLeft, FlaskConical, Gamepad2, Hash, MoonStar, NotebookPen, ScrollText, Sparkles } from 'lucide-react';
import { url } from '../../lib/site';
import { searchEntries } from '../../lib/match';
import type { SearchEntry } from '../../lib/search';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from './command';
import { Dialog, DialogContent, DialogTitle } from './dialog';

const shortcuts = [
	{ label: '玩 G05《猫主子别踩回车！》原创', path: 'lab/cat-keyboard/', icon: Gamepad2 },
	{ label: '玩 G04《今天不加班》3D 滑翔', path: 'lab/no-overtime/', icon: Gamepad2 },
	{ label: '去落霞湖摸鱼（G01）', path: 'lab/moyu/', icon: Gamepad2 },
	{ label: '对比小猫形象', path: 'studio/cat/', icon: Sparkles },
	{ label: '浏览 Vibe Lab', path: 'lab/', icon: FlaskConical },
	{ label: '全部文章', path: 'posts/', icon: BookOpen },
	{ label: '技术笔记', path: 'notes/', icon: NotebookPen },
	{ label: '按标签浏览', path: 'tags/', icon: Hash },
];

function QuickSearch({ entries, close }: { entries: SearchEntry[]; close: () => void }) {
	const [input, setInput] = useState('');
	const query = input.trim();
	const matches = searchEntries(entries, query);
	const results = query ? matches : [...matches].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
	const all = url('search/') + (query ? `?q=${encodeURIComponent(query)}` : '');
	return (
		<Dialog open onOpenChange={open => { if (!open) close(); }}>
			<DialogContent aria-describedby={undefined} onCloseAutoFocus={event => event.preventDefault()}>
				<DialogTitle className="quick-title">快速搜索与导航</DialogTitle>
				<Command label="站内内容" loop shouldFilter={false}>
					<CommandInput value={input} onValueChange={setInput} aria-label="快速搜索" placeholder="搜索文章、笔记、游戏和评测…" />
					<CommandList>
						{!query && <CommandGroup heading="快速前往">
							{shortcuts.map(({label, path, icon: Icon}) => (
								<CommandItem key={path} value={`go:${path}`} onSelect={() => location.assign(url(path))}>
									<Icon size={17} /><span className="quick-result">{label}</span><ArrowUpRight size={15} />
								</CommandItem>
							))}
							<CommandItem value="theme" onSelect={() => { document.getElementById('theme-toggle')?.click(); close(); }}>
								<MoonStar size={17} />切换亮暗主题
							</CommandItem>
						</CommandGroup>}
						{results.length > 0 && <CommandGroup heading={query ? `${matches.length} 个结果` : '最近发布'}>
							{results.map(entry => {
								const Icon = entry.group === '游戏' ? Gamepad2 : entry.group === '文章' ? ScrollText : entry.group === '笔记' ? NotebookPen : FlaskConical;
								return <CommandItem key={entry.url} value={entry.url} onSelect={() => location.assign(entry.url)}>
									<Icon size={17} /><span className="quick-result">{entry.title}<small>{entry.group} · {entry.date}</small></span>
									<CornerDownLeft size={15} />
								</CommandItem>;
							})}
						</CommandGroup>}
						<CommandEmpty>没找到相关内容，试试「摸鱼」或「Blender」。</CommandEmpty>
					</CommandList>
				</Command>
				<div className="quick-actions">
					<span>↑ ↓ 选择　↵ 打开　Esc 关闭</span>
					<a href={all}>{query ? '在搜索页查看' : '打开完整搜索'} <ArrowRight size={15} /></a>
				</div>
			</DialogContent>
		</Dialog>
	);
}

export function showSearch(entries: SearchEntry[], origin: HTMLElement) {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	function close() {
		root.unmount();
		host.remove();
		origin.focus({ preventScroll: true });
	}
	root.render(<QuickSearch entries={entries} close={close} />);
}
