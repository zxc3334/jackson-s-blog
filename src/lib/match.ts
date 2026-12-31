import type { SearchEntry } from './search';

/** Title matches come before mentions in summaries or benchmark prompts. */
export function searchEntries(index: SearchEntry[], query: string) {
	const text = query.trim().toLowerCase();
	if (!text) return index;
	const titles: SearchEntry[] = [], mentions: SearchEntry[] = [];
	for (const entry of index) {
		if (entry.title.toLowerCase().includes(text)) titles.push(entry);
		else if (`${entry.group} ${entry.tags} ${entry.excerpt} ${entry.body}`.toLowerCase().includes(text)) mentions.push(entry);
	}
	return [...titles, ...mentions];
}
