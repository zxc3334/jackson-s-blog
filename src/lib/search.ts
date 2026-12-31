import { formatDate, getPublishedPosts, isNote, makeExcerpt, plainText, postPath } from './posts';
import { kinds, labItems, labPath } from '../data/lab';

export interface SearchEntry {
	title: string;
	url: string;
	date: string;
	group: string;
	tags: string;
	excerpt: string;
	body: string;
}

/** Same production draft filtering and matching fields in quick search and /search/. */
export async function getSearchIndex(): Promise<SearchEntry[]> {
	const posts = await getPublishedPosts();
	return [
		...posts.map((post) => ({
			title: post.data.title, url: postPath(post), date: formatDate(post.data.date),
			group: isNote(post) ? '笔记' : '文章', tags: post.data.tags.join(' '),
			excerpt: makeExcerpt(post, 160), body: plainText(post.body ?? '').slice(0, 1200),
		})),
		...labItems.map((item) => ({
			title: item.title, url: labPath(item), date: item.date, group: kinds[item.kind],
			tags: [...item.tags, item.source].join(' '), excerpt: item.description,
			body: item.kind === 'benchmark' ? item.cases.join(' ') : `${item.caseId ?? ''} ${item.method}`,
		})),
	];
}
