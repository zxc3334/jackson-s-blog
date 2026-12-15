/** 字节数格式化（展示用，非精确计算） */
export function formatBytes(bytes: number | null | undefined) {
	if (!bytes) return '—';
	if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)}MB`;
	if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)}KB`;
	return `${bytes}B`;
}
