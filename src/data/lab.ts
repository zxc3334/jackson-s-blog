/** Lab 的构建期目录。独立作品只需在 works 添加一条记录，见 docs/ADDING-LAB-ITEMS.md。 */
import { CODE_CASES } from './codeEvals';
import { CODE_BENCH_MODELS, CODE_BENCH_RESULTS } from './codeBenchModels';
import { THREE_D_CASES, THREE_D_MODELS } from './3dEvals';
import { BENCH_CASES, BENCH_DIMENSIONS, resolveBenchImage } from './imageBench';
import { url } from '../lib/site';

export const kinds = { benchmark: '评测', demo: 'Demo', game: '游戏', experiment: '实验' } as const;
type Kind = keyof typeof kinds;
interface Entry {
	slug: string;
	title: string;
	date: string;
	description: string;
	source: string;
	tags: string[];
	cover?: string;
	pinned?: boolean;
	wip?: boolean;
}
interface Benchmark extends Entry {
	kind: 'benchmark';
	count: number;
	article: string;
	cases: string[];
}
interface Work extends Entry {
	kind: Exclude<Kind, 'benchmark'>;
	code?: string;
	difficulty?: string;
	viral?: string;
	inspiration?: { label: string; href: string };
	method: string;
	prompt?: string;
}
export interface Playable extends Work {
	versions: { label: string; file: string; preview?: string }[];
	caseId?: string;
}
export type LabItem = Benchmark | Playable;

const works: Work[] = [
	// 作品入口默认为 public/demos/<slug>/index.html。
	{
		slug: 'cat-keyboard',
		code: 'G05',
		title: '猫主子别踩回车！',
		kind: 'game',
		date: '2026-12-30',
		pinned: true,
		difficulty: '★★★',
		viral: '★★★★★',
		description: '完全原创的「激光笔 × 机械键盘」玩法：用光标当逗猫激光笔，引像素猫爪踩绿色键帮你上线，绝不能让它在误输入 rm -rf 后踩到右下角大红 ENTER！',
		source: 'Jackson · 原创机制 · Canvas 2D',
		tags: ['原创机制', '机械键盘', '像素猫', 'Canvas'],
		cover: 'images/lab/cat-keyboard.webp',
		method: '原创「激光笔引诱猫爪敲机械键盘」机制，零外部依赖。鼠标/手指充当紫红色激光点，像素猫的眼睛实时追随光点，双爪在 3D 立体键帽上抬爪蓄力、拍击下沉并触发 RGB 波纹与 Web Audio 合成的机械轴 Thock 声。点击屏幕可释放「强光脉冲」拉回偷袭回车键的猫爪，按 Space 可抛出「小鱼干」紧急解围。',
		prompt: `原创设计并实现一款不抄袭现有小游戏套路、强契合开发者日常的浏览器创意游戏《猫主子别踩回车！》（G05）。

【核心原创机制：激光笔 × 机械键盘 × 人猫结对编程】
- 画面构成：顶部是一块实时滚动的线上终端屏幕（jackson@prod-k8s:~/deploy），中间是 6×4 客制化紫色 3D 立体背光机械键盘（20 颗开发者功能键帽 + 右上角 2u 宽「⌫ Ctrl+Z」撤销键 + 右下角 2u 宽大红「↵ ENTER」回车键），博客同款 V1 紫色像素猫趴在键盘上方探出脑袋，眼睛实时盯住玩家的光标。
- 操控反直觉但 3 秒上手：玩家不是直接按键，而是挥动鼠标/手指充当「紫红逗猫激光笔」——像素猫的绒毛猫爪会实时追着激光点游走、抬爪蓄力、然后重重拍下键帽（带键帽物理下沉、邻键 RGB 波纹与 Web Audio 合成的机械轴 Thock 音 + 猫叫）。
- 爽点与危机闭环：
  1. 引导猫爪拍亮「绿色任务键」（GIT / TEST / BUILD / REDIS / K8S / SHIP 等）即可替你提交代码得分并叠连击。
  2. 随着临近 18:00 发版，键盘会亮起「红色高危键」（rm -rf / DROP DB / push -f / kill -9）与「琥珀色 CPU 88°C 发烫键」。一旦猫爪误踩红键，致命命令将直接写入顶部终端，同时第二只调皮猫爪会亮起红色虚线锁定右下角大红「↵ ENTER」悄悄伸过去！
  3. 玩家必须在回车被踩下前，用激光点（或点击触发「强光脉冲」/ 按 Space 抛出「小鱼干诱饵」）强行拉回猫爪并引导它拍下右上角闪蓝光的「⌫ Ctrl+Z」，清掉高危命令赢取「极限救火 +250」！
  4. 守住 75 秒零删库准时发版即可生成 S/A/B/C 评级与可保存的「人猫结对上线纪念卡」（若 3 颗生产健康心耗尽则弹出爆笑「线上事故甩锅单」）。

【技术要求】
- 原生 HTML + CSS + Canvas 2D + Web Audio API 零外部依赖，兼容 sandbox="allow-scripts" 沙箱 iframe，通过 postMessage 桥接持久化最高分，同时支持桌面鼠标与移动端触屏拖拽。`,
	},
	{
		slug: 'no-overtime',
		code: 'G04',
		title: '今天不加班',
		kind: 'game',
		date: '2026-12-30',
		pinned: true,
		difficulty: '★★★★',
		viral: '★★★★★',
		inspiration: { label: 'Cyanoir（下班飞回家）', href: 'https://cyanoir.com/' },
		description: '18:00 准点从 42F 写字楼天台一跃而下，操控翼装像素猫滑翔穿过黄昏霓虹城市，躲开老板空中弹幕，精准降落在家中阳台。',
		source: 'Jackson · WebGL 3D',
		tags: ['3D', 'WebGL', '滑翔', '精准降落'],
		cover: 'images/lab/no-overtime.webp',
		method: '零外部依赖纯原生 WebGL 1.0 + GLSL 定制黄昏天空与程序化摩天楼灯光着色器，叠加 2D HUD 与 Web Audio 程序风声/音效。按住 Space/W 俯冲蓄速、松开滑翔拉升、A/D 压坡转向、S 开减速伞精准落点，支持手机拖拽转向与成绩卡生成。',
		prompt: `设计并实现一款名为《今天不加班》（G04）的 3D 城市滑翔与精准降落浏览器小游戏（灵感来自 Cyanoir「下班飞回家」）。

【核心体验与设定】
- 场景：18:00 准点下班，主角是博客同款紫色像素猫（穿紫金翼装 + 橘红小领巾），站在 42F「加班科技大厦」天台边缘。
- 目标：一跃而下，穿越约 2050 米的黄昏霓虹摩天楼峡谷，在天黑前稳稳降落在远方亮着暖灯的「温暖的家 · 落日阳台」靶心上。
- 情绪价值：打开即看到壮阔黄昏城市与远处金色回家光柱，5 秒内上手，零门槛一跃起飞，重玩刷最短回家时间与 S 级落点。

【核心玩法与物理手感】
1. 俯冲与滑翔循环：按住 Space / W 收翼俯冲加速（FOV 扩张 + 速度线 + 风声呼啸）；松开后自然展翼滑翔，将高速动能转化为柔和升力。
2. 压坡转向：A / D 或 ← / →（手机端左右拖拽或触屏按钮）流畅侧倾盘旋，相机跟随压坡。
3. 上升气流环：沿途设置紫金发光 3D 气流环，穿环瞬间加速 + 抬升高度并叠加连击音效。
4. 老板消息拦截：红色悬浮 3D 弹幕障碍携带真实职场消息（「老板：在吗？」「需求微调一下」「五分钟对齐会」等）；撞上会短暂减速震屏，贴身绕过触发「已读不回 +150」奖励。
5. 精准降落与结算：临近阳台按住 S / ↓ 打开减速伞缓降，根据距离靶心误差（7m / 15m / 28m）与触地速度评定 S / A / B / C 级，支持生成可保存的纪念成绩卡，并通过沙箱桥接保存历史最快纪录。

【技术与工程约束】
- 零 CDN / 零重型 3D 库，纯原生 HTML + CSS + WebGL 1.0 GLSL 着色器 + Canvas 2D HUD + Web Audio API，可在 sandbox="allow-scripts" 沙箱 iframe 与离线环境直接运行。
- 程序化天空着色器随飞行时间从落日金橙渐变到深夜紫蓝；建筑立面在片元着色器中程序化生成暖黄/青蓝/紫色灯光窗格与距离雾。
- 同时适配桌面键鼠与移动端触屏，确保 60fps 流畅、无控制台报错、无横向溢出。`,
	},
	{
		slug: 'moyu',
		code: 'G01',
		title: '摸鱼.exe',
		kind: 'game',
		date: '2026-12-30',
		pinned: true,
		difficulty: '★★',
		viral: '★★★★★',
		inspiration: { label: '别叫我空军', href: 'https://www.bilibili.com/toy/xiaozhou/index.html' },
		description: '陪像素猫在落霞湖钓五竿。湖里有鱼，也有过期的 API Key 和准时下班通知书。',
		source: 'Jackson · Canvas 2D',
		tags: ['像素风', '钓鱼', '休闲', 'Canvas'],
		cover: 'images/lab/moyu.webp',
		method: '用原生 Canvas 绘制像素湖景，灵感来自《别叫我空军》和程序员的日常。按住按钮或空格蓄力，松开抛竿；看到「!」再按住收线，张力变红时松手。',
		prompt: `基于首页原创黑色像素猫，制作一款名为《摸鱼.exe》（G01）的像素风落霞湖钓鱼小游戏：
- 场景：黄昏落霞湖木栈桥、远山、飞鸟、动态水面倒影与涟漪，像素猫戴橘红小领巾坐桥边垂钓。
- 手感：每局 5 竿，长按蓄力抛竿（金色区提高稀有度）→ 等待浮漂出现「!」→ 按住收线并控制张力避免断线。
- 程序员图鉴：16 格收藏（含过期 API Key、周五下午的需求、永不宕机的服务器、准时下班通知书、隐藏款正在摸鱼的程序员）。
- 特色功能：一键老板键（Esc 瞬间切换模拟 Service Console 监控面板）、Web Audio 音效、成绩纪念卡生成与沙箱安全本地存档。`,
	},
];

const codeDate = '2026-12-24'; // 两模型合并运行日期，参考实现早于此批次
const codeSource = CODE_BENCH_MODELS.map((model) => model.label).join(' × ');
const frontend = CODE_CASES.filter((item) => item.type === 'frontend');
const backend = CODE_CASES.filter((item) => item.type === 'backend');
const tests = backend.reduce((sum, item) => sum + (item.tests?.total ?? 0), 0);
const chatgptReady = BENCH_CASES.filter((item) =>
	(item.steps ?? [item]).every((frame) => resolveBenchImage('chatgpt', frame.stem)),
).length;

export const benchmarks: Benchmark[] = [
	{
		slug: 'code-bench', kind: 'benchmark', pinned: true, date: codeDate,
		title: '前端 × 后端编程评测', source: codeSource,
		description: `${frontend.length} 道前端题看桌面与移动端表现，${backend.length} 道后端题用 ${tests} 组隐藏测试检验实现。`,
		tags: ['HTML', 'Python', '前端', '后端'], cover: 'images/lab/code.webp',
		count: CODE_CASES.length, article: 'frontend-backend-coding-benchmark',
		cases: CODE_CASES.map((c) => [c.id, c.title, ...c.tags].join(' ')),
	},
	{
		slug: 'image-bench', kind: 'benchmark', pinned: true, date: '2026-12-14',
		title: 'AI 生图能力评测', source: `Gemini × ChatGPT${chatgptReady < BENCH_CASES.length ? '（对照待补）' : ''}`,
		description: `从玻璃折射到汉字排版，逐题核对 ${BENCH_DIMENSIONS.length} 个维度。连续改图 6 次，观察人脸和背景的变化。`,
		tags: ['生图', '多模态', '连续编辑'], cover: 'images/lab/image.webp',
		count: BENCH_CASES.length, article: 'gemini-vs-chatgpt-image-benchmark',
		cases: BENCH_CASES.map((c) => `${c.id} ${c.title} ${c.source}`),
	},
	{
		slug: '3d-bench', kind: 'benchmark', pinned: true, date: '2026-12-16',
		title: 'Blender 3D 建模评测', source: THREE_D_MODELS.map((model) => model.label).join(' × '),
		description: '用 Pi Agent 调用 Blender 建模，在同一灯光下看四个视角，下载 GLB 或查看生成脚本。',
		tags: ['Blender', 'Pi Agent', '3D'], cover: 'images/lab/3d.webp',
		count: THREE_D_CASES.length, article: 'blender-3d-astra-vs-hy4',
		cases: THREE_D_CASES.map((c) => `${c.id} ${c.title} ${c.sourcePid} ${c.category}`),
	},
];

// 简短的操作提示。题目、标签、模型、产物和检查结果依旧由原题库维护。
const hints: Record<string, string> = {
	F01: '用快捷键唤起命令面板，搜索命令，再用方向键选择。',
	F02: '输入一行文字，切换动效，让字形跟着指针变化。',
	F03: '在网格上画出障碍，观察 A* 如何从起点找到终点。',
	F04: '逛一逛山雾烘焙，比较两种品牌插画和产品展示方式。',
	F05: '组合筛选条件，查看财富产品列表如何随条件变化。',
	F06: '写下一句心愿，看看纸飞机如何把信送进邮筒。',
	F07: '切换时间范围，在图表与明细中查看订阅收入。',
	F08: '从选择露营装备到核对订单，试试优惠和表单校验。',
};
const demos: Playable[] = frontend.map((item) => ({
	slug: item.slug, kind: 'demo', date: codeDate, caseId: item.id,
	title: item.title, description: hints[item.id] ?? item.prompt.split('\n')[0],
	source: codeSource, tags: item.tags, cover: `images/lab/${item.id}.webp`,
	method: '同题单文件 HTML。两个模型版本参与编程评测，另附离线参考实现，供体验交互差异。',
	versions: [
		...CODE_BENCH_MODELS.map((model) => ({
			label: model.label,
			file: CODE_BENCH_RESULTS[item.id][model.id].demo!,
			// 唯一引用 Google Fonts 的原始交付物。沙箱使用去掉字体请求的本地副本。
			preview: item.id === 'F04' && model.id === 'hy4.1-flash' ? `lab/${item.slug}/offline.html` : undefined,
		})),
		{ label: '参考实现', file: item.demo! },
	],
}));

export const playables: Playable[] = [
	...works.map((work) => ({ ...work, versions: [{ label: work.source, file: `demos/${work.slug}/` }] })),
	...demos,
];
export const labItems: LabItem[] = [...benchmarks, ...playables];
export const pinned = labItems.filter((item) => item.pinned);
export const caseCount = benchmarks.reduce((sum, item) => sum + item.count, 0);
export const demoCount = playables.filter((item) => item.kind === 'demo').reduce((sum, item) => sum + item.versions.length, 0);
export function labPath(item: LabItem) {
	return url(item.kind === 'benchmark' ? `${item.slug}/` : `lab/${item.slug}/`);
}

const slugs = new Set<string>();
for (const item of labItems) {
	if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug) || slugs.has(item.slug)) {
		throw new Error(`Lab slug 无效或重复：${item.slug}`);
	}
	slugs.add(item.slug);
	if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date) || new Date(item.date).toISOString().slice(0, 10) !== item.date) {
		throw new Error(`Lab 日期无效：${item.slug}`);
	}
}
