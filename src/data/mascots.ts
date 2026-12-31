export type MascotId = 'midnight' | 'v1' | 'v2' | 'v3' | 'v4';

export interface MascotVariant {
	id: MascotId;
	code: string;
	name: string;
	subtitle: string;
	style: string;
	recommended?: boolean;
	summary: string;
	strengths: string[];
	tradeoffs: string;
	icon: string;
	favicon?: string;
	palette: string[];
	bubble: string;
}

export const DEFAULT_MASCOT: MascotId = 'midnight';

export const MASCOT_STORAGE_KEY = 'site-cat';

export const MASCOTS: MascotVariant[] = [
	{
		id: 'midnight',
		code: 'B · 默认',
		name: '深夜程序员猫',
		subtitle: 'Midnight Hacker',
		style: '像素夜景',
		recommended: true,
		summary: '夜班车经过窗前，屏幕的光映在猫脸上。试着在首页终端打几个字，小猫也会跟着敲键盘。',
		strengths: ['沿用初版的紫黑毛色、右望的眼睛和白爪子', '橘色领巾呼应《摸鱼.exe》', '导航头像和 16px 标签页图标分别按整数像素绘制'],
		tradeoffs: '夜景更浓，想要留白多一点可以切回初版。',
		icon: 'brand/cat-midnight.svg',
		favicon: 'favicon.svg',
		palette: ['#211f32', '#7355b6', '#b495ff', '#ff9572'],
		bubble: '>_',
	},
	{
		id: 'v1',
		code: 'V1 · 初版',
		name: '像素终端猫',
		subtitle: 'Pixel Desk',
		style: '1px 复古像素风',
		summary: '保留手写像素画基因，复古独立黑客味最浓，与《摸鱼.exe》《今天不加班》像素猫宇宙一脉相承。',
		strengths: ['独立开发者辨识度最高，第一眼就有记忆点', '与《摸鱼.exe》落霞湖、《今天不加班》翼装猫天然统一', '桌面细节丰富：盆栽、咖啡热气、</> 气泡齐备'],
		tradeoffs: '16px Favicon 尺寸下阶梯描边偏细，但复古辨识度依然最强。',
		icon: 'brand/cat-v1.svg',
		palette: ['#211f32', '#6242d9', '#c199f3', '#ffbd58'],
		bubble: '</>',
	},
	{
		id: 'v2',
		code: 'V2 · 备选几何版',
		name: '紫曜几何徽章猫',
		subtitle: 'Obsidian Prism',
		style: '现代矢量几何徽章',
		summary: '用干净的几何轮廓和紫曜石微光重构小猫，兼顾 Linear / shadcn 级别的现代利落感与个人 IP 记忆点。',
		strengths: ['16px / 34px / 首页大图全尺度都锐利清晰', '亮暗双主题下紫色轮廓光都很立体', '与 shadcn Command / Popover 视觉语言高度统一'],
		tradeoffs: '复古像素感减弱，偏向现代 AI 工程产品气质。',
		icon: 'brand/cat-v2.svg',
		palette: ['#1e1933', '#7c5cf6', '#c8b8ff', '#ffe28a'],
		bubble: '>_',
	},
	{
		id: 'v3',
		code: 'V3 · 备选插画版',
		name: '暖光工作室猫',
		subtitle: 'Studio Companion',
		style: '编辑插画吉祥物',
		summary: '把小猫做成更有情绪与故事感的角色：圆润耳廓、暖金大眼、橘红小领巾呼应《摸鱼.exe》，像陪你写代码的搭档。',
		strengths: ['亲和力和人格魅力强，风格温暖', '橘红领巾把首页门户和《摸鱼.exe》打通成同一角色', '悬停与眨眼微动效更有生命力'],
		tradeoffs: '插画元素较丰富，比像素原版更偏卡通感。',
		icon: 'brand/cat-v3.svg',
		palette: ['#261f42', '#8a68ff', '#ff7354', '#ffdf85'],
		bubble: 'hi!',
	},
	{
		id: 'v4',
		code: 'V4 · 备选符印版',
		name: '终端符印猫',
		subtitle: 'Terminal Glyph',
		style: '极简双色线稿',
		summary: '以严格几何网格和 2px 等宽线稿提炼出的开发者符号，克制、理性、像一款高口碑 CLI 工具的官方标志。',
		strengths: ['极其克制耐看，永不过时的工程师审美', '单色 / 双色延展能力最强，适配各种文档与徽章', '和等宽字体、命令行交互融为一体'],
		tradeoffs: '情感表达最收敛，趣味性与小游戏系列的松弛感相对弱一些。',
		icon: 'brand/cat-v4.svg',
		palette: ['#1b182a', '#6242d9', '#c3b1ff', '#ede8ff'],
		bubble: '~$',
	},
];

export const defaultCat = MASCOTS.find(cat => cat.id === DEFAULT_MASCOT)!;
