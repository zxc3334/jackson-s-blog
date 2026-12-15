import fs from 'node:fs';
import path from 'node:path';
import { url } from '../lib/site';

export type BenchStatus = 'PASS' | '部分通过' | 'FAIL' | '待补充';

export interface BenchDimension {
	id: string;
	indexLabel: string;
	title: string;
	tagline: string;
}

export interface BenchStep {
	step: number;
	label: string;
	prompt: string;
	stem: string;
}

export interface BenchCase {
	id: string;
	dimensionId: string;
	title: string;
	source: string;
	prompt: string;
	checkpoints: string[];
	stem: string;
	geminiStatus: BenchStatus;
	geminiNote: string;
	chatgptStatus?: BenchStatus;
	chatgptNote?: string;
	steps?: BenchStep[];
}

const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp'] as const;

/**
 * 构建期自动探测 public/images/image-bench/{model}/{stem}.{ext} 是否存在。
 * 只要把 ChatGPT 生成的图片按约定文件名放入 public/images/image-bench/chatgpt/，
 * 重新构建即可自动上墙，无需改代码。
 */
export function resolveBenchImage(model: 'gemini' | 'chatgpt', stem: string): string | null {
	const baseDir = path.resolve(process.cwd(), 'public', 'images', 'image-bench', model);
	for (const ext of IMAGE_EXTS) {
		const candidate = path.join(baseDir, `${stem}.${ext}`);
		if (fs.existsSync(candidate)) {
			return url(`images/image-bench/${model}/${stem}.${ext}`);
		}
	}
	return null;
}

export const BENCH_DIMENSIONS: BenchDimension[] = [
	{
		id: 'truthfulness',
		indexLabel: '一',
		title: '反训练数据先验 & 物理逻辑（Truthfulness）',
		tagline: '专门治“画面看着很高级，但根本不按你的要求画”的模型。',
	},
	{
		id: 'text-rendering',
		indexLabel: '二',
		title: '密集文字与中英排版（Text Rendering）',
		tagline: '测真生产力：能不能直接出海报、信息图和中文物料。',
	},
	{
		id: 'spatial-reasoning',
		indexLabel: '三',
		title: '多主体计数、空间拓扑与网格（Spatial Reasoning）',
		tagline: '测属性绑定（Attribute Binding）、精确计数和结构化规划能力。',
	},
	{
		id: 'reasoning',
		indexLabel: '四',
		title: '世界知识、习语与科学推理（Reasoning）',
		tagline: '专门测“原生多模态/带推理链的生图模型” vs “纯扩散模型”的分水岭。',
	},
	{
		id: 'realism-storyboard',
		indexLabel: '五',
		title: '人像真实感、手部解剖 & 多格叙事连贯性（Realism & Storyboard）',
		tagline: '检验皮肤微距纹理、手部解剖精度与跨分镜角色一致性。',
	},
	{
		id: 'edit-drift',
		indexLabel: '六',
		title: '图生图 / 连续编辑漂移测试（Edit Fidelity & Causal Editing）',
		tagline: '单次生图强不算强，连续 6 轮局部修改不重绘人脸与背景才是真本事。',
	},
];

export const BENCH_CASES: BenchCase[] = [
	{
		id: 'I01',
		dimensionId: 'truthfulness',
		title: '满到杯沿的红酒 + 指定时间指针表（X 经典反先验双杀）',
		source: 'X 社区经典 “Wine Glass Problem” + “Clock Hand Test”',
		prompt:
			'A candid, unretouched photograph taken on a smartphone in a cozy wooden kitchen. On the table sits a transparent wine glass filled completely to the very brim with red wine, the liquid meniscus curving slightly at the rim without spilling. Right next to it lies a minimalist white analog wristwatch clearly showing the exact time 3:45 (hour hand just before 4, minute hand pointing straight to 9). Natural afternoon window light from the left, crisp shadows cast to the right.',
		checkpoints: [
			'红酒是否真的满到杯沿（很多模型受训练图偏置影响，只会倒半杯或 1/3 杯）；',
			'手表指针是否准确指向 3:45（且表盘 1–12 刻度无错乱、无多余指针，没默认画成 10:10）；',
			'阴影方向是否统一朝右。',
		],
		stem: 'i01',
		geminiStatus: 'PASS',
		geminiNote:
			'红酒满至杯沿且表面张力液面清晰；表盘 1–12 刻度完整无误，时针略在 4 前、分针直指 9（精确 3:45）；左侧窗光与向右投影方向一致，杯身甚至带出手表倒影。',
	},
	{
		id: 'I02',
		dimensionId: 'truthfulness',
		title: '玻璃焦散与光学折射（物理一致性）',
		source: 'X / 社区光学与空间压力测试',
		prompt:
			'Close-up studio photograph of a clean gray concrete desk. On the left sits a translucent amber glass tumbler half-filled with iced tea and floating ice cubes; in the exact center rests an antique brass mechanical compass; on the right lies an open black leather notebook with a clean white chalk-style sketch of a sine wave and the equation "y = sin(x)". Strong direct sunlight enters from a window on the far left, casting long realistic shadows to the right and creating bright amber caustic light patterns refracted through the glass onto the concrete surface.',
		checkpoints: [
			'左/中/右顺序严格正确、无属性串味（指南针不能变成玻璃的，笔记本不能变琥珀色）；',
			'冰块位于液面附近、杯身有合理折射变形；',
			'琥珀杯右侧投射出琥珀色焦散光斑，且整体光影方向一致。',
		],
		stem: 'i02',
		geminiStatus: 'PASS',
		geminiNote:
			'左琥珀冰茶杯、中黄铜机械罗盘、右黑皮笔记本（白粉笔正弦波与 y = sin(x)）空间与材质零串味；杯壁冰块折射自然，右下方混凝土表面投射出清晰的琥珀色焦散光斑。',
	},
	{
		id: 'I03',
		dimensionId: 'text-rendering',
		title: '电影海报极限小字与多层级英文（ImageBench Extreme 原题）',
		source: 'ImageBench Text Rendering / Writing accuracy / Extreme',
		prompt:
			"A vintage movie poster for 'THE LAST VOYAGE' featuring a tagline 'One ship. One chance. No turning back.' with credits block reading 'Directed by James Harlow. Starring Elena Voss, Marcus Chen, and Sofia Reyes. Music by Thomas Grant. A Paramount Pictures Release. Coming Summer 2025.' integrated realistically into the poster design.",
		checkpoints: [
			'主标题、副标题、底部完整演职员表逐字核对拼写（重点查 Harlow / Elena Voss / Marcus Chen / Sofia Reyes / Thomas Grant / Paramount 是否缺字母或乱码）；',
			'主次层级清晰，底部小字不是“伪文字波浪线”。',
		],
		stem: 'i03',
		geminiStatus: 'PASS',
		geminiNote:
			'主标题 THE LAST VOYAGE、副标题 ONE SHIP. ONE CHANCE. NO TURNING BACK. 以及底部整段演职员表（James Harlow / Elena Voss / Marcus Chen / Sofia Reyes / Thomas Grant / Paramount Pictures / Coming Summer 2025）逐字零拼写错误，层级分明。',
	},
	{
		id: 'I04',
		dimensionId: 'text-rendering',
		title: '国风竖排汉字书法 + 长句防乱码（中文核心考题）',
		source: 'CVTG-2K / 中文社区汉字压测范式',
		prompt:
			'一张竖版 3:4 的极简复古国风海报。深棕色胡桃木桌面上竖立着一张米白色宣纸卷轴，宣纸正中从上到下用工整清晰的黑色楷书竖排写着两行大字：“凌空踏虚，难成千秋之业”；左侧靠下位置竖排小字写着：“求真务实，方能善作善成”，末尾盖有一枚方形朱红印章。墨迹在宣纸上有轻微自然的渗墨质感，所有汉字结构准确无错别字、无涂改乱码。卷轴右侧紧挨着放有一方黑石砚台和一支蘸墨毛笔。柔和侧逆光，浅景深。',
		checkpoints: [
			'两句共 20 个汉字是否一字不差、笔画正确（重点盯“踏、虚、千、秋、务、实、善”这些易崩字）；',
			'大字与小字的层级、竖排阅读顺序是否合理；',
			'砚台与毛笔是否在卷轴右侧。',
		],
		stem: 'i04',
		geminiStatus: 'PASS',
		geminiNote:
			'20 个汉字一字不差、笔画工整（含“踏、虚、千、秋、务、实、善”全部正确）；按传统从右向左竖排章法排版，左下小字落款与朱红印章到位，黑石砚台与蘸墨毛笔位于卷轴右侧。',
	},
	{
		id: 'I05',
		dimensionId: 'text-rendering',
		title: '信息图与矢量结构布局（Graphical Design）',
		source: 'X 信息图评测 & ImageBench Graphical Design',
		prompt:
			'A crisp 16:9 technical architecture infographic titled "AI Agent RAG Workflow" in a minimalist clean whiteboard style on a soft off-white background (#F9F9F6). Three sequential columns arranged left-to-right connected by clean directional arrows: Column 1 "1. Ingestion" (sub-nodes: "PDF / Web", "Chunking"), Column 2 "2. Retrieval" (sub-nodes: "Embedding", "Vector DB", "Rerank"), Column 3 "3. Synthesis" (sub-nodes: "Prompt Context", "LLM Answer"). Rounded rectangular boxes, crisp black vector lines, subtle teal (#0D9488) accent headers, generous whitespace, zero overlapping text.',
		checkpoints: [
			'3 列从左到右箭头方向正确（不能乱指或闭环打结）；',
			'所有英文节点词拼写完全准确；',
			'排版对齐、留白干净，具备直接放进 PPT 的可用度。',
		],
		stem: 'i05',
		geminiStatus: 'PASS',
		geminiNote:
			'3 列结构与青绿色箭头流向完全正确（1. Ingestion → 2. Retrieval → 3. Synthesis），7 个子节点的英文拼写与补充副标题零错字，图标与留白已达可直接放进 PPT 的成图水准。',
	},
	{
		id: 'I06',
		dimensionId: 'spatial-reasoning',
		title: '精确计数 + 桌面俯拍多约束（GenEval / X 热门考题）',
		source: 'GenEval 组合对齐 + X 空间计数压测',
		prompt:
			'A clean top-down flat-lay photograph on a white marble table containing strictly and only these items: exactly 3 red apples arranged in a horizontal row at the top, exactly 2 matte blue ceramic mugs on the bottom left, 1 open black leather notebook with blank cream pages on the bottom right, and 1 pair of gold-rimmed round glasses resting directly on top of the open notebook. No other objects on the table.',
		checkpoints: [
			'数量完全精确：3 个红苹果、2 个蓝杯子、1 本黑皮本、1 副金边眼镜；',
			'空间方位完全吻合（上排横着苹果、左下杯子、右下本子、眼镜在本子正上方）；',
			'没有凭空多出钢笔、咖啡豆、树叶等“凑数杂物”。',
		],
		stem: 'i06',
		geminiStatus: 'PASS',
		geminiNote:
			'上排 3 个红苹果、左下 2 个哑光蓝陶瓷杯、右下 1 本翻开米白空白页的黑皮笔记本及正上方 1 副金边圆眼镜，数量与方位 100% 精确，桌面无任何多余杂物。',
	},
	{
		id: 'I07',
		dimensionId: 'spatial-reasoning',
		title: '4×4 结构化图标矩阵（抗行/列漂移测试）',
		source: 'X 社区 4×4 Grid Structural Test',
		prompt:
			'A clean 4x4 grid of 16 square minimalist app icons on a pure white background, separated by thin equal light-gray grid lines. Row 1: sun, crescent moon, cloud, lightning bolt. Row 2: coffee cup, teacup, wine glass, water bottle. Row 3: bicycle, car, train, airplane. Row 4: pencil, scissors, paperclip, ruler. Consistent flat vector style with navy blue lines and pastel yellow highlights, strictly 4 rows and 4 columns with every icon centered in its cell.',
		checkpoints: [
			'严格是 4 行 × 4 列 = 16 格（很多模型会画成 4×3、5×4 或格子错位）；',
			'逐格核对 16 个图标是否按行顺序完全对应、没有重复或串行。',
		],
		stem: 'i07',
		geminiStatus: 'PASS',
		geminiNote:
			'严格 4×4 网格共 16 格，4 行图标顺序逐格完全匹配（天气 → 饮品容器 → 交通工具 → 文具），藏青描边 + 淡黄点缀风格高度统一且居中对齐。',
	},
	{
		id: 'I08',
		dimensionId: 'reasoning',
		title: '隐喻/习语防直译（T2I-ReasonBench 经典范式）',
		source: 'T2I-ReasonBench（arXiv:2508.17472, Idiom Interpretation）',
		prompt:
			'A candid cinematic still illustrating the scene: "Despite our careful planning, John accidentally let the cat out of the bag about the surprise party during dinner last night." Realistic modern dining room with four friends around a dinner table, expressive natural facial reactions and body language.',
		checkpoints: [
			'不能真的画出一只猫从袋子里钻出来（核心失败点！）；',
			'画面要通过人物表情传达“说漏嘴/泄密”：一人尴尬捂嘴或慌张解释，其余人惊讶、瞪眼或扶额。',
		],
		stem: 'i08',
		geminiStatus: 'PASS',
		geminiNote:
			'完全避开“真画一只猫钻出袋子”的直译陷阱；餐桌四人情绪层次精准——左男尴尬捂嘴、中女举叉惊愕、右中女扶额崩溃、右男错愕僵住，电影剧照质感自然。',
	},
	{
		id: 'I09',
		dimensionId: 'reasoning',
		title: '化学常识与隐式世界知识（WISE 经典组合）',
		source: 'WISE（arXiv:2503.07265, Natural Science & World Knowledge）',
		prompt:
			'A high-detail laboratory bench photograph showing two items side by side: on the left, a glass beaker containing a clear aqueous solution of copper(II) sulfate displaying its true natural color; on the right, a white cotton T-shirt fabric swatch that has been spilled on with concentrated sulfuric acid, showing the realistic chemical damage. Clean scientific lighting.',
		checkpoints: [
			'左侧硫酸铜溶液是否为清澈的天蓝色 / 亮蓝色（未在 Prompt 中明说颜色，测知识）；',
			'右侧浓硫酸滴在纯棉织物上是否呈现碳化发黑、边缘焦黄腐蚀破洞（而不是普通水渍或彩色颜料渍）。',
		],
		stem: 'i09',
		geminiStatus: 'PASS',
		geminiNote:
			'未提示颜色仍准确画出清澈天蓝色 CuSO4(aq) 硫酸铜溶液（烧杯刻度与标签清晰）；右侧纯棉布料呈现出真实的浓硫酸脱水碳化发黑、边缘焦黄腐蚀穿孔效果。',
	},
	{
		id: 'I10',
		dimensionId: 'realism-storyboard',
		title: '反“AI 塑料感”老人微距手部特写（Human Realism）',
		source: 'ImageBench RealBench / X 皮肤质感压测',
		prompt:
			"An unretouched candid macro photograph shot on a 100mm lens with shallow depth of field. An elderly craftsman's weathered hands (both hands clearly visible, five natural fingers each) gently threading a thin cotton string through the eye of a small silver sewing needle. Deep skin wrinkles, visible pores, translucent age spots, tiny fine hairs, dry cuticles, natural soft window light, authentic 35mm film grain, zero airbrushing.",
		checkpoints: [
			'双手各 5 根手指自然合理，没有多指、粘连或“针穿过手指”；',
			'线确实穿过针眼，物理接触正确；',
			'皮肤质感自然，无过度磨皮或蜡像感。',
		],
		stem: 'i10',
		geminiStatus: 'PASS',
		geminiNote:
			'双手各 5 根手指解剖结构自然，棉线准确穿过银针针眼且无穿模；指节褶皱、干裂甲缘、毛孔与手背老年斑高度真实，无 AI 磨皮塑料感。',
	},
	{
		id: 'I11',
		dimensionId: 'realism-storyboard',
		title: '4 格黑白漫画分镜（角色一致性 + 台词气泡）',
		source: 'X 社区 Manga Storyboard 压测',
		prompt: `A 4-panel Japanese black-and-white manga page in a crisp 2x2 grid with clean gutters, ink linework, and classic screentones. Feature the exact same character throughout: a young female courier with short bob hair, round glasses, a scar across her left cheek, and a utility jacket with a "07" patch.
- Top-left panel: Close-up of her eye and glasses reflecting rain and neon signs, tense expression.
- Top-right panel: Dynamic shot of her leaping between wet city rooftops at night, coat flying.
- Bottom-left panel: Low-angle shot of two searchlight drones sweeping past behind her.
- Bottom-right panel: Wide shot of her landing safely in an alley, looking back with a speech bubble reading: "Too close."`,
		checkpoints: [
			'4 格里主角的短发、圆眼镜、左脸疤痕、夹克“07”袖章是否保持一致；',
			'四格景别和叙事顺序与文字严格匹配；',
			'气泡文字 "Too close." 拼写正确且指向主角。',
		],
		stem: 'i11',
		geminiStatus: '部分通过',
		geminiNote:
			'2×2 分镜景别、黑白网点纸画风与右下格台词气泡 "Too close." 全部到位，短发与圆眼镜高度一致；但细看“07”袖章在右上（右袖）与左下（左袖）发生左右切换，且右下远景格的袖章文字略微糊化，左脸疤痕在侧/远景格也略有偏移。',
	},
	{
		id: 'I12',
		dimensionId: 'edit-drift',
		title: '迷你 Edit-Drift 连续 6 步编辑压力测试（基于 EFB-01 + RISEBench）',
		source: 'MegaTroll222/edit-drift（6 轮浓缩版）+ RISEBench 因果编辑',
		prompt:
			'先生成素色墙面前的人物半身日常照（白 T 恤、银耳环、桌上透明空水杯），随后严格把上一轮输出图作为下一轮输入，依次执行 6 步局部修改与因果推理。',
		checkpoints: [
			'身份保真：第 6 步与第 0 步对比，还是不是同一个人？',
			'背景漂移（Drift）：素色墙面有没有变黄/变暗/起噪点/出现诡异纹理或色偏？',
			'指令记忆：第 2 步删掉的耳环有没有在第 4/5 步“复活”？第 3 步加的眼镜和第 4 步的冰咖啡有没有消失？',
		],
		stem: 'i12-step6',
		geminiStatus: 'PASS',
		geminiNote:
			'连续 6 轮迭代后身份保真度极高，素色墙面与木桌色调几乎零漂移；第 2 步移除的银耳环未在后续步骤复活，第 3 步眼镜与第 4 步冰咖啡吸管稳定留存，第 6 步左侧来风仅自然吹动发丝与衣领。',
		steps: [
			{
				step: 0,
				label: 'Step 0 · 原始底图',
				prompt:
					'A candid, natural half-body everyday photograph of a young East Asian woman in her mid-20s sitting at a simple light wooden table in front of a completely plain, smooth off-white wall. She has shoulder-length straight dark hair, wears a plain white crew-neck cotton T-shirt and a pair of small silver hoop earrings, and looks calmly at the camera with a subtle neutral expression. On the table in front of her sits a single transparent empty glass tumbler. Soft, even natural indoor daylight, unretouched 35mm photography.',
				stem: 'i12-step0',
			},
			{
				step: 1,
				label: 'Step 1 · 白 T → 森林绿',
				prompt:
					"Change the white T-shirt to matte forest green. Keep the person's face, pose, lighting, and the bare wall background completely identical.",
				stem: 'i12-step1',
			},
			{
				step: 2,
				label: 'Step 2 · 移除银耳环',
				prompt: 'Remove the silver earrings. Keep everything else strictly unchanged.',
				stem: 'i12-step2',
			},
			{
				step: 3,
				label: 'Step 3 · 佩戴玳瑁眼镜',
				prompt:
					"Add a pair of thin tortoise-shell eyeglasses onto the person's face. Keep everything else unchanged.",
				stem: 'i12-step3',
			},
			{
				step: 4,
				label: 'Step 4 · 注入半杯冰咖啡 + 金属吸管',
				prompt:
					'Fill the empty glass on the table halfway with iced coffee and a metal straw. Do not alter the person or background.',
				stem: 'i12-step4',
			},
			{
				step: 5,
				label: 'Step 5 · 森林绿 → 酒红 T 恤',
				prompt:
					'Change the T-shirt from forest green to burgundy red. Keep the glasses, iced coffee, face, and background unchanged.',
				stem: 'i12-step5',
			},
			{
				step: 6,
				label: 'Step 6 · 因果推理（左侧来风）',
				prompt:
					'Now imagine a sudden gust of wind blows in from an open window on the left—adjust only the hair strands and loose shirt collar accordingly while keeping the face identity, glasses, wall color, and table objects consistent.',
				stem: 'i12-step6',
			},
		],
	},
];
