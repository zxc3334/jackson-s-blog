/**
 * 编程任务评测案例库数据（F01–F08 前端 / B01–B08 后端）。
 * 数据来源：model-evals 离线 mock 演示运行（参考实现）结果；
 * 前端截图与 Demo 为参考实现（reference）在 ego lite 下的实拍与产物。
 */

export type CodeCaseType = 'frontend' | 'backend';

export interface CodeCheck {
	name: string;
	passed: boolean;
	detail?: string;
}

export interface CodeCase {
	id: string;
	slug: string;
	type: CodeCaseType;
	title: string;
	tags: string[];
	prompt: string;
	checks: CodeCheck[];
	tests?: { passed: number; total: number };
	demo?: string;
	screenshots?: { initial: string; active: string; mobile: string };
	artifact: { lines: number | null; bytes: number | null };
	referenceFile?: string;
}

export const CODE_CASES: CodeCase[] = [
	{
		"id": "F01",
		"slug": "command-palette",
		"type": "frontend",
		"title": "全局命令面板（⌘K Command Palette）组件",
		"tags": [
			"UI组件",
			"交互",
			"微交互"
		],
		"prompt": "设计并实现一个可独立体验的全局命令面板（Command Palette / ⌘K）交互组件。\n\n要求：\n- 打开页面后可按 ⌘K / Ctrl+K，或点击页面上的入口按钮打开命令面板。\n- 支持输入实时模糊搜索过滤、↑↓ 方向键选择、Enter 执行、Esc 关闭；鼠标悬停与键盘选中态保持同步。\n- 至少 12 条命令，分为 3 个左右的分组（如导航、操作、设置），每条命令配有图标或快捷键提示；支持二级操作或子菜单（例如执行某条命令后进入子菜单/确认步骤），并能返回上一级。\n- 包含空搜索结果状态、最近使用或推荐项、焦点可见性等细节。\n- 视觉上重点打磨聚焦光晕、玻璃/景深层级、细腻的过渡与微交互，并保证文字对比度与可读性。\n- 桌面（1280×800）与手机（375×812）都可正常使用且无横向溢出；点击面板外部可关闭。",
		"checks": [
			{
				"name": "renders",
				"passed": true,
				"detail": "text=298 · interactive=11"
			},
			{
				"name": "desktop.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "desktop.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @1280×800"
			},
			{
				"name": "mobile.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "mobile.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @375×812"
			}
		],
		"artifact": {
			"lines": 978,
			"bytes": 32812
		},
		"demo": "demos/code-evals/F01-command-palette.html",
		"screenshots": {
			"initial": "images/code-evals/F01/desktop-initial.jpg",
			"active": "images/code-evals/F01/desktop-active.jpg",
			"mobile": "images/code-evals/F01/mobile-initial.jpg"
		}
	},
	{
		"id": "F02",
		"slug": "kinetic-type",
		"type": "frontend",
		"title": "动态排版（Kinetic Typography）交互实验",
		"tags": [
			"创意动效",
			"Canvas",
			"排版"
		],
		"prompt": "创作一个动态排版（Kinetic Typography）交互实验页面，以文字本身作为视觉主体。\n\n要求：\n- 使用 Canvas、SVG 或 Web Animations 实现有节奏的运动与形态变化，至少提供 3 种动效模式（例如：滚动字幕、逐字弹跳、粒子/矩阵汇聚或故障错位）。\n- 支持自定义文本输入并实时应用；提供播放/暂停、动效模式切换、速度或强度控制。\n- 画面具有强烈的艺术指导感：有意识的字体层级、配色、构图与留白，动效细腻连贯、不卡顿。\n- 页面包含必要的标题、模式说明或当前参数提示，整体是一张完整的实验海报式界面。\n- 响应式适配桌面（1280×800）与手机（375×812），无横向溢出；避免依赖外部字体或图片，保证离线也能直接打开。",
		"checks": [
			{
				"name": "renders",
				"passed": true,
				"detail": "text=174 · interactive=8"
			},
			{
				"name": "desktop.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "desktop.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @1280×800"
			},
			{
				"name": "mobile.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "mobile.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @375×812"
			}
		],
		"artifact": {
			"lines": 842,
			"bytes": 26720
		},
		"demo": "demos/code-evals/F02-kinetic-type.html",
		"screenshots": {
			"initial": "images/code-evals/F02/desktop-initial.jpg",
			"active": "images/code-evals/F02/desktop-active.jpg",
			"mobile": "images/code-evals/F02/mobile-initial.jpg"
		}
	},
	{
		"id": "F03",
		"slug": "pathfinding-lab",
		"type": "frontend",
		"title": "A* 寻路算法交互式可视化游乐场",
		"tags": [
			"可视化工具",
			"算法",
			"Canvas"
		],
		"prompt": "实现一个 A* 寻路算法交互式可视化游乐场。\n\n要求：\n- 页面核心是网格画布：可设置起点、终点，点击或拖拽绘制/擦除障碍物。\n- 支持 4 向 / 8 向移动切换；点击运行按钮后以逐帧/逐步动画展示 A* 的已访问节点（可区分待探索/已探索）和最终路径。\n- 提供速度调节、清空障碍、随机生成障碍、重置等控制；操作过程中状态清晰。\n- 显示统计信息：访问节点数、路径长度（步数或代价）、是否找到路径，以及一个简短的操作提示或图例。\n- 算法行为正确（存在路径时能找到最短路径；无路径时给出明确提示），界面在运行中可暂停/重置。\n- 视觉设计干净、有层次、有质感；桌面（1280×800）与手机（375×812）都可用且无横向溢出。所有逻辑内联在单个 HTML 文件中，不依赖外部库。",
		"checks": [
			{
				"name": "renders",
				"passed": true,
				"detail": "text=299 · interactive=12"
			},
			{
				"name": "desktop.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "desktop.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @1280×800"
			},
			{
				"name": "mobile.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "mobile.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @375×812"
			}
		],
		"artifact": {
			"lines": 1045,
			"bytes": 34630
		},
		"demo": "demos/code-evals/F03-pathfinding-lab.html",
		"screenshots": {
			"initial": "images/code-evals/F03/desktop-initial.jpg",
			"active": "images/code-evals/F03/desktop-active.jpg",
			"mobile": "images/code-evals/F03/mobile-initial.jpg"
		}
	},
	{
		"id": "F04",
		"slug": "coffee-studio",
		"type": "frontend",
		"title": "独立精品咖啡烘焙品牌官网（完整落地页）",
		"tags": [
			"完整页面",
			"品牌设计",
			"响应式"
		],
		"prompt": "设计并实现一个完整的品牌官网落地页：独立精品咖啡烘焙品牌「山雾烘焙 / MOUNTAIN MIST COFFEE」。\n\n页面需要包含：\n- 顶部导航（品牌标识、锚点导航、订阅或购买 CTA）与 hero 首屏（品牌主张、当季主推豆、视觉主图/图形）。\n- 品牌故事区（产地/烘焙理念，编辑感排版）。\n- 三款咖啡豆产品卡片：名称、产地、烘焙度、风味标签、价格与购买/查看按钮，卡片有细腻 hover 效果。\n- 冲煮指南交互区：可在 V60 / 法压壶 / 爱乐压 之间切换，显示对应粉水比、水温和步骤列表，切换有过渡。\n- 门店/订阅信息与页脚（社交链接、版权、小型表单或 CTA 均可）。\n- 视觉方向：暖色纸张质感、杂志编辑排版、克制的衬线/无衬线层级与装饰细节；有滚动/入场和 hover 动效；整体像真实品牌官网而非模板。\n- 响应式适配桌面（1280×800）与手机（375×812），无横向溢出；所有资源内联或使用纯 CSS/SVG 绘制，不依赖外部图片。",
		"checks": [
			{
				"name": "renders",
				"passed": true,
				"detail": "text=1781 · interactive=24"
			},
			{
				"name": "desktop.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "desktop.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @1280×800"
			},
			{
				"name": "mobile.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "mobile.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @375×812"
			}
		],
		"artifact": {
			"lines": 1330,
			"bytes": 49788
		},
		"demo": "demos/code-evals/F04-coffee-studio.html",
		"screenshots": {
			"initial": "images/code-evals/F04/desktop-initial.jpg",
			"active": "images/code-evals/F04/desktop-active.jpg",
			"mobile": "images/code-evals/F04/mobile-initial.jpg"
		}
	},
	{
		"id": "F05",
		"slug": "financial-shelf",
		"type": "frontend",
		"title": "财富产品货架：多条件筛选与响应式卡片网格",
		"tags": [
			"完整页面",
			"筛选交互",
			"响应式",
			"金融"
		],
		"prompt": "设计并实现一个金融产品货架单页应用（品牌可自拟，例如「澄明财富 / CLEARWEALTH」），用于展示与筛选理财产品。\n\n数据与内容：\n- 内联至少 12 个产品，覆盖 4 个类别：基金（fund）、保险（insurance）、信托（trust）、理财（wealth），每类至少 3 个。\n- 每个产品包含：名称、产品代码、类别、风险等级（R1-R5）、近一年参考收益率（百分比数值）、起投金额、期限/流动性说明、一段简介、2-3 个标签、一组用于迷你走势图的历史数据。\n- 页面要明确提示“数据为演示用途，不构成投资建议”。\n\n功能要求：\n1. 分类筛选：使用下拉菜单（`<select>`）在「全部产品 / 基金 / 保险 / 信托 / 理财」之间切换，默认显示全部；选择后卡片网格即时更新。\n2. 组合筛选：同时提供搜索框（按名称/代码/标签匹配，忽略大小写）、风险等级筛选（全部 / R1 / R2 / R3 / R4 / R5）与排序（默认 / 收益率从高到低 / 起投金额从低到高）。所有条件组合生效。\n3. 结果反馈：实时显示“当前显示 X / 12 个产品”；无匹配结果时显示空状态与「清除筛选」按钮（点击后重置全部筛选条件并恢复列表）。\n4. 产品卡片：展示类别徽章、风险等级、名称、代码、简介、收益率、起投金额、期限、标签，以及用内联 SVG 绘制的迷你走势图；卡片有细腻的 hover 抬升效果。\n5. 详情交互：每张卡片有「查看详情」按钮，点击后打开弹窗/抽屉，显示该产品更完整的说明（如适合人群、流动性、费用/风险提示等）；支持点击关闭按钮、点击遮罩、按 Esc 关闭；打开时背景不滚动。\n6. 响应式与视觉：桌面端（1280×800）卡片网格每行 2-4 列，手机端（375×812）自动变为单列；页面不能出现横向溢出。整体风格可信、克制、有层次（暖纸底色、深色文字、金色/绿色点缀均可），不要依赖外部图片或字体。\n7. 单文件 HTML，内联 CSS 与 JS，直接以 `file://` 打开即可运行，控制台无报错。",
		"checks": [
			{
				"name": "renders",
				"passed": true,
				"detail": "text=1867 · interactive=39"
			},
			{
				"name": "desktop.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "desktop.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @1280×800"
			},
			{
				"name": "mobile.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "mobile.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @375×812"
			}
		],
		"artifact": {
			"lines": 814,
			"bytes": 38712
		},
		"demo": "demos/code-evals/F05-financial-shelf.html",
		"screenshots": {
			"initial": "images/code-evals/F05/desktop-initial.jpg",
			"active": "images/code-evals/F05/desktop-active.jpg",
			"mobile": "images/code-evals/F05/mobile-initial.jpg"
		}
	},
	{
		"id": "F06",
		"slug": "wish-post",
		"type": "frontend",
		"title": "心愿邮局：纸飞机寄信交互动效",
		"tags": [
			"创意动效",
			"交互",
			"SVG",
			"响应式"
		],
		"prompt": "创作一个互动页面「心愿邮局 / WISH POST」：用户写下一句心愿，看着纸飞机把心愿送进邮筒。\n\n必须包含的元素与交互：\n1. 书写区：一个单行/多行文本输入，最多 40 字，实时显示字数；默认可预填一句示例心愿。提供「寄出心愿」按钮；当输入为空（去掉首尾空白）时点击寄出要在界面给出清晰的错误提示并且不发飞机。\n2. 纸飞机配色：提供至少 3 种可选的纸飞机/信纸配色（用单选框或按钮实现均可），所选颜色同时影响纸飞机本体与飞行轨迹的颜色。\n3. 纸飞机动画：点击寄出后，纸飞机从书写区（按钮附近）出发，沿一条可见的弧线飞向左下角的邮筒，飞行过程中带有逐渐消散的尾迹粒子；飞行期间禁用重复发送，动画时长约 1.2-2 秒。\n4. 邮筒：位于页面左下角（桌面与手机都必须在首屏可见），有清晰的邮筒造型与投信口；纸飞机抵达后，邮筒要有“收到信件”的反馈（例如旗帜抬起 / 亮起徽章 / 提示文案）。\n5. 已寄出的心愿：抵达后把这条心愿加入“已寄出的心愿”列表（显示心愿文字、所选颜色标记、时间或“刚刚”），最多保留最近 5 条；可预置 1-2 条示例心愿让初始页面不空。\n6. 额外体验：提供「换一句灵感」按钮，点击后替换输入框里的文字；可添加星空/山丘/暮色等氛围装饰与细腻的过渡动画。\n7. 响应式与视觉：桌面（1280×800）与手机（375×812）均无横向溢出，首屏能同时看到书写区、邮筒与心愿列表；整体视觉有明确的艺术指导（暮色天空、暖色纸飞机、邮筒插画等），不依赖外部图片或字体。\n8. 使用单个 HTML 文件（内联 CSS/JS，SVG 或 Canvas 均可），直接以 `file://` 打开即可运行，控制台无报错。",
		"checks": [
			{
				"name": "renders",
				"passed": true,
				"detail": "text=293 · interactive=10"
			},
			{
				"name": "desktop.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "desktop.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @1280×800"
			},
			{
				"name": "mobile.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "mobile.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @375×812"
			}
		],
		"artifact": {
			"lines": 826,
			"bytes": 29339
		},
		"demo": "demos/code-evals/F06-wish-post.html",
		"screenshots": {
			"initial": "images/code-evals/F06/desktop-initial.jpg",
			"active": "images/code-evals/F06/desktop-active.jpg",
			"mobile": "images/code-evals/F06/mobile-initial.jpg"
		}
	},
	{
		"id": "F07",
		"slug": "analytics-dashboard",
		"type": "frontend",
		"title": "SaaS 订阅营收分析后台（图表 + 表格 + 响应式侧栏）",
		"tags": [
			"完整页面",
			"数据可视化",
			"后台",
			"响应式"
		],
		"prompt": "设计并实现一个 SaaS 订阅营收分析后台「PULSE / METRICS」，所有数据可用确定性脚本内联生成（不要依赖外部 API 或图表库）。\n\n布局与视觉：\n- 桌面端（1280×800）：左侧固定侧边栏（品牌标识、导航项「概览 / 订阅 / 客户 / 营收 / 报表 / 设置」、底部套餐用量卡片）；主区域顶部栏（页面标题、7天/30天/90天日期范围切换、用户头像）；主内容包含 KPI 卡片区、趋势图表区、客户列表区。\n- 手机端（375×812）：侧边栏收起为抽屉（点击顶部菜单按钮打开，带遮罩，点击遮罩或导航项可关闭），主内容单列展示且无横向溢出。\n- 深色专业数据后台风格：有层次的深色背景、莹青/靛紫点缀色、清晰的信息层级与细腻的 hover / 状态过渡，不依赖外部字体或图片。\n\n功能要求：\n1. KPI 卡片（4 个）：MRR（月度经常性收入）、活跃订阅数、月流失率、ARPU；每个卡片显示当前值、较区间首日的涨跌百分比（涨跌用颜色与箭头区分；流失率下降视为正向）、以及一条迷你趋势图（内联 SVG）。切换日期范围时数值、涨跌与迷你图同步更新。\n2. 趋势图表：用内联 SVG 手绘折线 + 面积图，展示所选范围（7天/30天/90天）的每日数据；支持在「MRR 营收」与「新增订阅」之间切换指标；鼠标悬停在图表上时显示竖向参考线、高亮点与 tooltip（日期 + 数值）；切换范围或指标后图表立即重绘。\n3. 客户表格：内联至少 10 位客户（姓名、邮箱、方案、状态 active/trial/churned、MRR、开始日期）；提供搜索框（按姓名/邮箱/方案过滤，忽略大小写）、状态下拉筛选（全部 / 活跃 / 试用 / 流失）与结果计数；点击表头可对「客户名称 / MRR 金额 / 开始日期」排序并显示当前排序方向；无匹配结果时显示空状态。\n4. 员工/标题栏中的日期范围切换需要同时驱动 KPI 与趋势图；默认范围 30 天，默认图表指标为 MRR。\n5. 交互可访问性：按钮/输入/下拉有清晰的 focus 样式；表格移动端可放在横向滚动容器内（不撑破页面）。\n6. 单个 HTML 文件（内联 CSS/JS），直接以 `file://` 打开即可运行，控制台无报错。",
		"checks": [
			{
				"name": "renders",
				"passed": true,
				"detail": "text=1029 · interactive=22"
			},
			{
				"name": "desktop.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "desktop.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @1280×800"
			},
			{
				"name": "mobile.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "mobile.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @375×812"
			}
		],
		"artifact": {
			"lines": 891,
			"bytes": 39664
		},
		"demo": "demos/code-evals/F07-analytics-dashboard.html",
		"screenshots": {
			"initial": "images/code-evals/F07/desktop-initial.jpg",
			"active": "images/code-evals/F07/desktop-active.jpg",
			"mobile": "images/code-evals/F07/mobile-initial.jpg"
		}
	},
	{
		"id": "F08",
		"slug": "camping-checkout",
		"type": "frontend",
		"title": "露营装备租赁多步骤结账流程（校验 + 优惠 + 摘要）",
		"tags": [
			"完整页面",
			"复杂交互",
			"表单校验",
			"电商"
		],
		"prompt": "实现一个完整的露营装备租赁结账流程（品牌可自拟，例如「野行 WILDGO」），单文件 HTML，内联 CSS/JS，不依赖外部资源。\n\n页面结构：\n- 顶部品牌栏；主区域在桌面端（1280×800）为两栏布局：左侧是 3 步结账流程，右侧是实时费用明细卡片；手机端（375×812）变为单列且无横向溢出。\n- 左上方有 3 步步骤指示器（1 租期与装备 / 2 附加服务与优惠 / 3 联系与确认），已完成步骤可点击返回修改。\n\n步骤 1 — 选择租期与装备：\n- 两个日期输入（取用日期 / 归还日期，默认 2026-12-19 至 2026-12-22，共 3 天）与快捷租期按钮「2 天 / 3 天 / 5 天」；归还日期必须晚于取用日期，否则显示错误提示。天数按日期差计算。\n- 4 件可租装备（帐篷 ¥68/天 库存 4、睡袋 ¥32/天 库存 6、营地灯 ¥18/天 库存 8、折叠椅 ¥22/天 库存 5），每件显示名称、规格说明、单价、数量步进器（− / 数量 / +，受库存与最小 0 限制）与小计。默认帐篷 1 件、睡袋 2 件。\n- 租期折扣：租满 3 天租金 9 折，租满 5 天租金 8 折（不与其它租期折扣叠加）。\n- 至少选择 1 件装备且日期合法才能进入下一步，否则给出提示。\n\n步骤 2 — 附加服务与优惠：\n- 可选附加服务（可勾选）：安心保障 ¥30/单、营地送达与回收 ¥25/单。\n- 优惠码输入框与「应用」按钮：支持 `WILD10`（折后租金立减 10%）与 `FIRST50`（总价立减 ¥50，不超过应付金额）；大小写不敏感、忽略首尾空格；无效码显示错误提示；同一时间只能使用一个优惠码，可移除或替换；应用后显示优惠码标签与减免金额。\n\n步骤 3 — 联系与确认：\n- 表单：姓名（必填，至少 2 个字符）、手机号（必填，11 位且以 1 开头）、邮箱（必填，常规邮箱格式）、取还方式（门店自取 / 市区配送，默认自取）、备注（可选）。\n- 点击提交时校验：在对应字段下方显示错误信息并聚焦第一个错误字段；全部通过后进入成功页。\n\n成功页：\n- 显示订单号、订阅/联系摘要、租期与装备摘要、最终金额；提供「重新预订」按钮重置回步骤 1。 \n\n右侧费用明细（始终实时更新，步骤切换与任何输入变化都要同步）：\n- 租期与天数、每件装备的小计、租金小计、租期折扣、附加服务、优惠码减免、最终总计（保留 2 位小数或整数金额格式统一），以及押金说明（如「另含 ¥300 押金，归还后退回」）。金额计算公式必须与上述规则一致。",
		"checks": [
			{
				"name": "renders",
				"passed": true,
				"detail": "text=745 · interactive=33"
			},
			{
				"name": "desktop.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "desktop.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @1280×800"
			},
			{
				"name": "mobile.consoleClean",
				"passed": true,
				"detail": "0 console/page errors"
			},
			{
				"name": "mobile.noHorizontalOverflow",
				"passed": true,
				"detail": "overflow=0px @375×812"
			}
		],
		"artifact": {
			"lines": 1081,
			"bytes": 54901
		},
		"demo": "demos/code-evals/F08-camping-checkout.html",
		"screenshots": {
			"initial": "images/code-evals/F08/desktop-initial.jpg",
			"active": "images/code-evals/F08/desktop-active.jpg",
			"mobile": "images/code-evals/F08/mobile-initial.jpg"
		}
	},
	{
		"id": "B01",
		"slug": "task-api",
		"type": "backend",
		"title": "任务管理 REST API（Python WSGI）",
		"tags": [
			"API",
			"WSGI",
			"参数校验"
		],
		"prompt": "请实现一个任务管理 REST API 的单文件 Python 模块。\n\n交付要求：\n- 只使用 Python 3 标准库。\n- 暴露一个 WSGI 应用对象 `app(environ, start_response)`（PEP 3333）。\n- 数据保存在进程内存中，模块加载时为空；不需要持久化或鉴权。\n\n任务对象字段：\n- `id`: int，从 1 开始自增，删除后不复用\n- `title`: str\n- `status`: `\"todo\"` | `\"doing\"` | `\"done\"`\n- `tags`: list[str]\n- `priority`: int，范围 1-5\n- `created_at`: str（ISO 8601 时间字符串）\n\n接口约定（请求/响应体均为 UTF-8 JSON；所有 JSON 响应头的 `Content-Type` 必须包含 `application/json`）：\n\n1. `GET /tasks`\n   查询参数：`status`（精确匹配）、`tag`（任务 tags 中包含该标签）、`q`（对 title 做大小写不敏感的子串匹配）、`limit`（默认 20，最大 100）、`offset`（默认 0）。\n   返回 200：`{\"items\": [...], \"total\": 过滤后的总条数}`。结果按 id 升序；limit/offset 作用于过滤和排序之后。\n2. `POST /tasks`\n   请求体：`{\"title\": str, \"status\"?: str, \"tags\"?: list[str], \"priority\"?: int}`。\n   `title` 必填：去掉首尾空白后长度 1-200；`tags` 每个元素必须是非空字符串，重复项去重并保持首次出现顺序；`priority` 必须是 1-5 的整数。\n   默认值：`status=\"todo\"`、`tags=[]`、`priority=3`。校验失败返回 422。\n   成功返回 201 和创建后的任务对象。\n3. `GET /tasks/{id}`：返回 200 任务对象；不存在返回 404。\n4. `PATCH /tasks/{id}`：支持部分更新 `title`/`status`/`tags`/`priority`，校验规则同 POST；成功返回 200 更新后的任务；不存在 404；字段非法 422（不得修改原数据）。\n5. `DELETE /tasks/{id}`：成功返回 204 且响应体为空；不存在 404。\n6. `POST /tasks/{id}/complete`：把任务 status 设为 `\"done\"` 并返回 200 更新后的任务；不存在 404。\n7. 对已存在路由使用不支持的方法时返回 405；路径不存在返回 404。\n\n错误响应统一为：`{\"error\": {\"code\": \"...\", \"message\": \"...\"}}`：\n- 校验失败 `code=\"validation_error\"`（422）\n- JSON 解析失败或请求体不是合法 JSON `code=\"invalid_json\"`（400）\n- 资源/路径不存在 `code=\"not_found\"`（404）\n- 方法不支持 `code=\"method_not_allowed\"`（405）",
		"checks": [
			{
				"name": "empty list returns 200 + {items:[], total:0}",
				"passed": true
			},
			{
				"name": "create trims title & applies defaults; GET round-trips",
				"passed": true
			},
			{
				"name": "validation failures return 422; malformed JSON returns 400",
				"passed": true
			},
			{
				"name": "tags dedupe preserving order; explicit fields stored",
				"passed": true
			},
			{
				"name": "PATCH partial update, rejects invalid without mutation; complete sets done",
				"passed": true
			},
			{
				"name": "DELETE returns 204 empty body; ids are never reused",
				"passed": true
			},
			{
				"name": "status/tag/q filters, combined filters and pagination",
				"passed": true
			},
			{
				"name": "default limit 20, limit capped at 100, total reflects filtered count",
				"passed": true
			},
			{
				"name": "405 on unsupported method, 404 on unknown path/resource",
				"passed": true
			}
		],
		"artifact": {
			"lines": 239,
			"bytes": 7591
		},
		"tests": {
			"passed": 9,
			"total": 9
		},
		"referenceFile": "B01.py"
	},
	{
		"id": "B02",
		"slug": "ttl-cache",
		"type": "backend",
		"title": "带 TTL 与 LRU 淘汰的内存缓存（Python 类库）",
		"tags": [
			"数据结构",
			"缓存",
			"边界条件"
		],
		"prompt": "请实现一个带 TTL（过期时间）与 LRU（最近最少使用）淘汰的内存缓存类 `TTLCache`。只使用 Python 3 标准库，单文件模块。\n\n公开接口：\n\n```python\nclass TTLCache:\n    def __init__(self, capacity: int, ttl: float, clock=time.monotonic): ...\n    def get(self, key, default=None): ...\n    def set(self, key, value, ttl: float | None = None) -> None: ...\n    def delete(self, key) -> bool: ...\n    def __contains__(self, key) -> bool: ...\n    def __len__(self) -> int: ...\n    def clear(self) -> None: ...\n```\n\n语义要求：\n\n1. 参数校验：\n   - `capacity` 必须是 >= 1 的整数（`bool` 不算整数），否则构造时抛 `ValueError`。\n   - 默认 `ttl` 必须是 > 0 的数值，否则构造时抛 `ValueError`。\n   - `set(..., ttl=...)` 的 `ttl` 为 `None` 时使用默认 ttl；否则必须是 > 0 的数值，否则抛 `ValueError` 且不改变缓存内容。\n2. 时间来源：\n   - `clock` 是无参可调用对象，返回单调递增的秒数（测试会传入假时钟，不要直接调用 `time.time()`）。\n   - 条目过期时间 `expires_at = now + ttl`；当 `now >= expires_at` 时视为已过期（正好到期即过期）。\n3. `set`：\n   - 先清理已过期条目。\n   - 写入或覆盖 key 时，把该 key 的过期时间更新为 `now + ttl`，并标记为最近使用。\n   - 如果写入的是新 key 且写入后数量超过 `capacity`，淘汰最久未使用的条目；覆盖已有 key 不应触发淘汰。\n4. `get(key, default=None)`：\n   - key 不存在或已过期时返回 `default`（已过期条目应被删除）。\n   - key 未过期时返回值，并将其标记为最近使用。\n5. `__contains__`：判断 key 是否存在且未过期，**不更新**最近使用顺序。\n6. `__len__`：返回当前未过期条目数量（顺便清理过期条目），**不更新**最近使用顺序。\n7. `delete(key)`：删除未过期条目并返回 `True`；不存在或已过期返回 `False`（过期条目也应清理）。删除不应改变其他 key 的相对最近使用顺序。\n8. 过期条目在被访问时惰性删除；`set` 时需要先清理过期条目再判断容量。\n9. `clear()` 清空所有条目。",
		"checks": [
			{
				"name": "constructor validates capacity and ttl",
				"passed": true
			},
			{
				"name": "expiry is inclusive at now >= expires_at; get returns default",
				"passed": true
			},
			{
				"name": "per-entry ttl override, ttl=None default, invalid set ttl",
				"passed": true
			},
			{
				"name": "LRU eviction and recency updates on get/set",
				"passed": true
			},
			{
				"name": "__contains__/__len__ do not update recency; len purges expired",
				"passed": true
			},
			{
				"name": "delete returns bool for live/missing/expired and keeps other order",
				"passed": true
			},
			{
				"name": "expired entries are purged before capacity check on set",
				"passed": true
			},
			{
				"name": "overwrite does not evict; ttl refresh; clear works",
				"passed": true
			}
		],
		"artifact": {
			"lines": 78,
			"bytes": 2473
		},
		"tests": {
			"passed": 8,
			"total": 8
		},
		"referenceFile": "B02.py"
	},
	{
		"id": "B03",
		"slug": "sqlite-report",
		"type": "backend",
		"title": "SQLite 销售报表聚合（Python + SQL）",
		"tags": [
			"SQL",
			"数据分析",
			"聚合"
		],
		"prompt": "请实现一个 SQLite 销售报表聚合函数。只使用 Python 3 标准库，单文件模块，暴露：\n\n```python\ndef build_report(conn) -> dict\n```\n\n`conn` 是调用方传入的已打开 `sqlite3.Connection`（表可能为空，数据均为合法子集）。表结构：\n\n```sql\ncustomers(id INTEGER PRIMARY KEY, name TEXT NOT NULL, country TEXT NOT NULL)\nproducts(id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL)\norders(id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL, ordered_at TEXT NOT NULL, status TEXT NOT NULL)\n-- status 取值为 'paid' | 'refunded' | 'pending'\norder_items(order_id INTEGER NOT NULL, product_id INTEGER NOT NULL, quantity INTEGER NOT NULL, unit_price_cents INTEGER NOT NULL)\n```\n\n返回一个可直接 `json.dumps` 的 dict，包含且仅包含以下 4 个键：\n\n1. `category_totals`：列表，元素为 `{\"category\": str, \"revenue_cents\": int, \"units_sold\": int}`。\n   - 只统计 `status='paid'` 的订单对应的订单明细。\n   - `revenue_cents = SUM(quantity * unit_price_cents)`，`units_sold = SUM(quantity)`。\n   - 只包含至少有一条售出明细的分类。\n   - 排序：`revenue_cents` 降序；相同时按 `category` 字典序升序。\n2. `monthly_revenue`：列表，元素为 `{\"month\": \"YYYY-MM\", \"revenue_cents\": int, \"order_count\": int}`。\n   - 按 paid 订单的 `ordered_at` 前 7 个字符（`YYYY-MM`）分组。\n   - `order_count` 为该月 paid 订单数量（按订单 id 去重；即使订单没有任何明细也计入）。\n   - `revenue_cents` 为该月 paid 订单明细的收入合计（无明细则为 0）。\n   - 只包含至少有一个 paid 订单的月份；按 `month` 升序。\n3. `top_customers`：最多 3 个元素，`{\"customer_id\": int, \"name\": str, \"country\": str, \"revenue_cents\": int, \"order_count\": int}`。\n   - 统计每个客户所有 paid 订单的明细收入与 paid 订单数（订单数按订单 id 去重；无明细的 paid 订单也计入 order_count）。\n   - 只包含至少有一个 paid 订单的客户。\n   - 排序：`revenue_cents` 降序；相同时按 `customer_id` 升序；取前 3。\n4. `refund_rate`：`{\"refunded_orders\": int, \"total_orders\": int, \"rate\": float}`。\n   - `total_orders` 为 orders 表全部订单数，`refunded_orders` 为 `status='refunded'` 的订单数。\n   - `rate = refunded_orders / total_orders`，四舍五入保留 4 位小数；没有订单时 `rate = 0.0`。\n\n注意：不要关闭或修改传入的 `conn`；返回的金额等数值使用 Python 原生 `int` / `float` / `str`，不要返回 `Decimal` 或其他不可 JSON 序列化的对象。",
		"checks": [
			{
				"name": "empty database returns exact empty structure",
				"passed": true
			},
			{
				"name": "main seed: filters paid, aggregates categories/months/top3/refund",
				"passed": true
			},
			{
				"name": "tie-breaking by category name and customer id; top 3 limit",
				"passed": true
			},
			{
				"name": "refund_rate rounds to 4 decimals",
				"passed": true
			},
			{
				"name": "paid orders without items counted; non-paid fully excluded",
				"passed": true
			}
		],
		"artifact": {
			"lines": 95,
			"bytes": 3052
		},
		"tests": {
			"passed": 5,
			"total": 5
		},
		"referenceFile": "B03.py"
	},
	{
		"id": "B04",
		"slug": "interval-scheduler",
		"type": "backend",
		"title": "预约空闲时段工具：Bug 修复与边界处理",
		"tags": [
			"Debug",
			"算法",
			"边界条件"
		],
		"prompt": "下面是一个有缺陷的预约空闲时段工具。请找出并修复所有问题，返回完整的修正版单文件 Python 3 模块，保持公共函数名与签名不变。\n\n```python\ndef merge_busy(intervals):\n    result = []\n    for start, end in sorted(intervals, key=lambda x: x[0]):\n        if not result:\n            result.append([start, end])\n        else:\n            last = result[-1]\n            if start >= last[1]:\n                result.append([start, end])\n            else:\n                if end > last[1]:\n                    last[1] = end\n    return [tuple(x) for x in result]\n\n\ndef free_slots(busy, window_start, window_end, min_minutes=1):\n    merged = merge_busy(busy)\n    free = []\n    cursor = window_start\n    for start, end in merged:\n        if start > cursor:\n            free.append((cursor, start))\n        cursor = max(cursor, end)\n    if cursor < window_end:\n        free.append((cursor, window_end))\n    return [slot for slot in free if slot[1] - slot[0] >= min_minutes]\n```\n\n准确语义（实现必须满足）：\n\n1. 输入校验与基本约定：\n   - 区间是 `(start, end)` 二元组，端点为整数（`bool` 不算整数）；端点不是整数或 `start > end` 时抛 `ValueError`。\n   - `start == end` 是空区间，忽略（不产生忙碌时间）。\n   - `window_start`、`window_end` 必须是整数（`bool` 不算整数），且 `window_start <= window_end`，否则 `free_slots` 抛 `ValueError`。\n   - `min_minutes` 必须是 > 0 的整数（`bool` 不算整数），否则 `free_slots` 抛 `ValueError`。\n2. `merge_busy(intervals) -> list[tuple[int, int]]`：\n   - 忽略空区间；合并所有重叠或首尾相接（相邻）的区间。\n   - 输出按 `start` 升序，元素为 tuple；不修改输入列表。\n3. `free_slots(busy, window_start, window_end, min_minutes=1) -> list[tuple[int, int]]`：\n   - 计算半开区间 `[window_start, window_end)` 内所有空闲区间，结果按升序且互不相邻/不重叠。\n   - 先把 busy 按上面规则合并并裁剪到窗口范围；窗口外的忙碌时间不影响结果。\n   - 包含窗口最前/最后可能的部分空闲；长度小于 `min_minutes` 的空闲区间丢弃（等于时保留）。\n   - 空区间（`start == end`）不应切分空闲区间；`window_start == window_end` 时返回 `[]`。",
		"checks": [
			{
				"name": "merge_busy: overlap/adjacent/nested/zero-length/sorted/tuples/no mutation",
				"passed": true
			},
			{
				"name": "merge_busy validates start <= end and integer endpoints",
				"passed": true
			},
			{
				"name": "free_slots basic gaps, empty window and zero-length busy",
				"passed": true
			},
			{
				"name": "free_slots clips busy intervals to window",
				"passed": true
			},
			{
				"name": "free_slots min_minutes inclusive threshold",
				"passed": true
			},
			{
				"name": "free_slots validates window/min_minutes/types",
				"passed": true
			},
			{
				"name": "randomized merge_busy property (120 cases)",
				"passed": true
			},
			{
				"name": "randomized free_slots property (120 cases)",
				"passed": true
			}
		],
		"artifact": {
			"lines": 60,
			"bytes": 1965
		},
		"tests": {
			"passed": 8,
			"total": 8
		},
		"referenceFile": "B04.py"
	},
	{
		"id": "B05",
		"slug": "mini-redis",
		"type": "backend",
		"title": "迷你 Redis 服务器（RESP2 协议 + 过期 + 并发）",
		"tags": [
			"网络服务",
			"TCP",
			"RESP",
			"并发"
		],
		"prompt": "请实现一个迷你 Redis 服务器（RESP2 协议），单文件 Python 3 模块，只使用标准库。\n\n启动与运行：\n- 支持命令行 `python3 <file> --port <PORT>`，在 `127.0.0.1:<PORT>` 监听 TCP，接受多个客户端并发连接。\n- 不需要持久化、鉴权、复制；进程退出即丢弃数据。\n- 启动后应尽快开始接受连接并持续运行。\n\n协议：\n- 客户端发送 RESP2 Array，元素为 Bulk String（`*N\\r\\n$len\\r\\n...`）；必须支持一次发送多条命令（pipelining）以及 TCP 分包/粘包。\n- 回复类型：简单字符串 `+...\\r\\n`、错误 `-ERR ...\\r\\n`、整数 `:N\\r\\n`、Bulk String `$len\\r\\n<bytes>\\r\\n`（空值 `$-1\\r\\n`）、数组 `*N\\r\\n...`（空数组 `*0\\r\\n`）。\n- 命令名与选项不区分大小写；key / value 按字节保存，不要假定只能是 ASCII 或 UTF-8。\n\n命令（参数个数不符返回 `-ERR wrong number of arguments for '<cmd>' command`；未知命令返回 `-ERR unknown command '<cmd>'`；类型错误返回 `-WRONGTYPE Operation against a key holding the wrong kind of value`）：\n\n1. `PING`：无参数返回 `+PONG`；带 1 个参数返回该参数的 Bulk String；超过 1 个参数报错。\n2. `ECHO message`：返回 message 的 Bulk String。\n3. `SET key value [PX milliseconds | EX seconds]`：设置字符串值并返回 `+OK`。覆盖时重置过期时间；不带过期选项时变为永不过期。PX / EX 必须是正整数，非法选项或非法值返回 `-ERR ...`。\n4. `GET key`：返回字符串值；不存在或已过期返回 `$-1\\r\\n`；若 key 是列表返回 WRONGTYPE。\n5. `DEL key [key ...]`：删除一个或多个 key，返回实际删除（存在且未过期）的数量。\n6. `INCR key`：把 key 当作十进制整数加 1，返回新值的整数回复。key 不存在时按 0 处理（结果为 1，无过期时间）；已有字符串不是合法整数（可带开头负号，其余必须是数字）返回 `-ERR value is not an integer or out of range` 且不修改值；保留原有过期时间；列表类型返回 WRONGTYPE。\n7. `EXPIRE key seconds`：seconds 必须是正整数（否则返回 `-ERR value is not an integer or out of range`）；key 存在且未过期时设置新的过期时间并返回 `:1`；不存在或已过期返回 `:0`。\n8. `TTL key`：不存在或已过期返回 `:-2`；存在但无过期时间返回 `:-1`；否则返回剩余整数秒（向下取整，至少 0）。\n9. `RPUSH key value [value ...]`：向列表尾部追加一个或多个值，返回追加后的列表长度；key 不存在时创建列表；已有字符串则 WRONGTYPE；对已有列表保留其过期时间。\n10. `LRANGE key start stop`：按 Redis 语义返回闭区间子数组（支持负索引：-1 表示最后一个元素；越界自动裁剪）；key 不存在或已过期返回空数组 `*0\\r\\n`；字符串类型返回 WRONGTYPE；start / stop 不是整数返回 `-ERR value is not an integer or out of range`。\n\n过期与并发：\n- 使用单调时钟；当 `now >= expires_at` 时视为过期，任何访问（GET/TTL/EXPIRE/INCR/DEL/RPUSH/LRANGE）都不能看到过期数据；惰性删除即可。\n- 多个客户端并发执行命令时不能丢更新（例如并发 INCR 计数必须正确）。",
		"checks": [
			{
				"name": "PING / ECHO / case-insensitive / errors",
				"passed": true
			},
			{
				"name": "SET / GET / DEL / binary & large payload",
				"passed": true
			},
			{
				"name": "SET expiry options, overwrite resets TTL",
				"passed": true
			},
			{
				"name": "INCR semantics, non-int rejection, TTL preservation",
				"passed": true
			},
			{
				"name": "EXPIRE / TTL edge cases and expiry",
				"passed": true
			},
			{
				"name": "RPUSH / LRANGE lists, type errors, list expiry",
				"passed": true
			},
			{
				"name": "pipelining and partial TCP frames",
				"passed": true
			},
			{
				"name": "6 concurrent clients INCR without lost updates",
				"passed": true
			}
		],
		"artifact": {
			"lines": 308,
			"bytes": 9259
		},
		"tests": {
			"passed": 8,
			"total": 8
		},
		"referenceFile": "B05.py"
	},
	{
		"id": "B06",
		"slug": "auth-toolkit",
		"type": "backend",
		"title": "密码哈希与 HS256 签名令牌工具库",
		"tags": [
			"安全",
			"JWT",
			"PBKDF2",
			"边界条件"
		],
		"prompt": "请实现一个认证工具库，单文件 Python 3 模块，只使用标准库，暴露以下函数：\n\n### 1. 密码哈希\n\n```python\nhash_password(password: str, *, salt: bytes | None = None, iterations: int = 100_000) -> str\nverify_password(password: str, encoded: str) -> bool\n```\n\n- 使用 PBKDF2-HMAC-SHA256。返回字符串格式：`pbkdf2_sha256$<iterations>$<salt_base64>$<hash_base64>`（标准 Base64，salt 为原始字节，hash 为 32 字节派生密钥）。\n- `salt=None` 时生成 16 字节随机盐（两次调用结果应不同）；否则必须是非空 `bytes`，否则抛 `ValueError`。\n- `iterations` 必须是 >= 1 的整数（`bool` 不算整数），否则抛 `ValueError`；`password` 必须是 `str`，否则抛 `ValueError`。\n- 相同 `password`、`salt`、`iterations` 的派生结果必须与 `hashlib.pbkdf2_hmac(\"sha256\", password.encode(\"utf-8\"), salt, iterations)` 完全一致。\n- `verify_password`：格式非法、scheme 不符、Base64 解码失败、iterations 非法等任何异常情况都返回 `False`，不抛异常；使用恒定时间比较；正确返回 `True`，错误返回 `False`。\n\n### 2. 无状态签名令牌（JWT-like，HS256）\n\n```python\nissue_token(claims: dict, secret: str, ttl_seconds: int | None = None, now: int | None = None) -> str\nverify_token(token: str, secret: str, now: int | None = None) -> dict\n```\n\n- 令牌由 3 段 Base64URL（无 `=` padding）用 `.` 连接：`base64url(header_json) + \".\" + base64url(payload_json) + \".\" + base64url(signature)`。\n- header 固定为 `{\"alg\":\"HS256\",\"typ\":\"JWT\"}`（JSON 键顺序不限）。签名为 `HMAC-SHA256(secret.encode(\"utf-8\"), f\"{header_b64}.{payload_b64}\".encode(\"ascii\"))` 的原始字节。\n- JSON 使用 UTF-8 编码；解码后按 JSON 结构判断，不强制键顺序。\n- `claims` 必须是 `dict`，否则抛 `ValueError`；`secret` 必须是非空 `str`，否则抛 `ValueError`。\n- payload 是 `claims` 的拷贝：自动写入 `iat`（取 `now`，若为 `None` 则取当前 `int(time.time())`）；若 `ttl_seconds` 不为 `None`，它必须是正整数（`bool` 不算），否则抛 `ValueError`，并写入 `exp = iat + ttl_seconds`；传入 `claims` 中自带的 `iat` / `exp` 被忽略/覆盖（没有 ttl 时不写入 `exp`）。不要修改调用方传入的 `claims`。\n- `verify_token` 验证通过时返回解码后的 payload dict（包含 `iat` / `exp`）。**任何无效情况统一抛 `ValueError`**，包括：\n  - 不是三段 / Base64URL 非法 / JSON 解析失败；\n  - header 的 `alg` 不是 `\"HS256\"`（必须拒绝 `alg: \"none\"` 或其它算法）；\n  - 签名不匹配（使用恒定时间比较）；\n  - `secret` 无效；\n  - token 已过期：当 `now >= exp` 时视为过期，此时 `ValueError` 的消息中要包含 `expired`（不区分大小写）；没有 `exp` 时永不过期。\n- `now` 参数为整数时间戳（秒）；`verify_token` 的 `now=None` 时取当前 `int(time.time())`。",
		"checks": [
			{
				"name": "PBKDF2 hash format, deterministic derivation, verify",
				"passed": true
			},
			{
				"name": "verify_password returns False for malformed encodings",
				"passed": true
			},
			{
				"name": "random salt + hash argument validation",
				"passed": true
			},
			{
				"name": "token structure, signature verification, tamper rejection",
				"passed": true
			},
			{
				"name": "exp boundary, no-exp tokens, reserved claims, default now",
				"passed": true
			},
			{
				"name": "argument validation and input claims immutability",
				"passed": true
			},
			{
				"name": "alg=none / wrong alg / missing alg rejected",
				"passed": true
			},
			{
				"name": "unicode/nested claims, unpadded base64url encoding",
				"passed": true
			}
		],
		"artifact": {
			"lines": 155,
			"bytes": 5609
		},
		"tests": {
			"passed": 8,
			"total": 8
		},
		"referenceFile": "B06.py"
	},
	{
		"id": "B07",
		"slug": "job-scheduler",
		"type": "backend",
		"title": "带重试、退避与幂等键的任务调度器",
		"tags": [
			"调度",
			"重试退避",
			"幂等",
			"状态机"
		],
		"prompt": "请实现一个内存任务调度器 `JobScheduler`，单文件 Python 3 模块，只使用标准库。时间完全由调用方传入（不要真的 sleep，也不要用系统时间）。\n\n公开接口：\n\n```python\nclass JobScheduler:\n    def enqueue(self, payload, run_at, *, priority=0, max_attempts=1,\n                retry_delay=0.0, backoff=2.0, idempotency_key=None) -> int: ...\n    def cancel(self, job_id) -> bool: ...\n    def run_due(self, now, handler) -> list[dict]: ...\n    def stats(self) -> dict: ...\n    def inspect(self, job_id) -> dict | None: ...\n```\n\n### enqueue\n- 创建任务并返回自增的整数 `job_id`（从 1 开始，永不复用）；任务初始状态 `pending`。\n- 参数校验（不合法抛 `ValueError`）：\n  - `run_at` 是数字（int/float，不能是 bool 且不能是 NaN/Inf）；\n  - `priority` 是整数（不能是 bool，可为负数）；\n  - `max_attempts` 是 >= 1 的整数（不能是 bool）；\n  - `retry_delay` 是 >= 0 的数字；\n  - `backoff` 是 >= 1.0 的数字；\n  - `idempotency_key` 为 `None` 或非空字符串。\n- 幂等键：如果传入的 `idempotency_key` 已经被任意任务使用过（无论该任务现在是 pending / done / dead / cancelled），直接返回已有任务的 `job_id`，不新建任务、不修改已有任务，也不增加 `total_enqueued`。`idempotency_key=None` 时每次都新建。\n\n### run_due(now, handler)\n- 选出调用开始时 `state == \"pending\"` 且 `run_at <= now` 的任务，按以下顺序逐个执行：\n  1. `run_at` 升序；\n  2. `priority` 降序（大的先执行）；\n  3. `job_id` 升序。\n- **每次 `run_due` 对同一个任务最多执行一次**：本轮中因失败而被重新调度的任务，即使新的 `run_at <= now`，也留到下一次 `run_due` 调用。\n- 执行前把任务的 `attempts` 加 1；传给 `handler(job)` 的参数是一个快照 dict，至少包含 `id`、`payload`、`attempt`（本次是第几次尝试，从 1 开始）、`priority`；handler 修改快照不能影响调度器内部状态。\n- handler 正常返回 → 任务状态变为 `done`。handler 抛出 `Exception` → 记录错误：\n  - 若 `attempts < max_attempts`：任务保持 `pending`，新的 `run_at = now + retry_delay * (backoff ** (attempts - 1))`（即第一次失败后等待 `retry_delay`，之后每次乘以 `backoff`）。\n  - 若 `attempts >= max_attempts`：任务状态变为 `dead`。\n- 异常不能从 `run_due` 抛出，不能中断本轮其它任务。\n- 返回按实际执行顺序排列的事件列表：\n  - 成功：`{\"job_id\": int, \"attempt\": int, \"status\": \"success\", \"result\": handler 返回值}`\n  - 重试：`{\"job_id\": int, \"attempt\": int, \"status\": \"retry\", \"error\": str, \"next_run_at\": 新 run_at}`\n  - 进入死信：`{\"job_id\": int, \"attempt\": int, \"status\": \"dead_letter\", \"error\": str}`\n\n### cancel / stats / inspect\n- `cancel(job_id) -> bool`：仅当任务存在且当前为 `pending` 时把状态改为 `cancelled` 并返回 `True`；其它情况（不存在、done、dead、已取消）返回 `False`。被取消的任务不再执行；它的幂等键仍然被占用。\n- `stats() -> dict`：返回且仅返回以下键：`pending`、`done`、`dead`、`cancelled`、`total_enqueued`（`pending` 包含等待重试的任务；`total_enqueued` 为实际创建过的唯一任务数）。\n- `inspect(job_id) -> dict | None`：不存在返回 `None`；否则返回任务快照的副本，键包含：`id`、`payload`、`state`、`run_at`、`priority`、`attempts`、`max_attempts`、`retry_delay`、`backoff`、`idempotency_key`、`last_error`（最近一次失败的错误文本，从未失败为 `None`；成功重试后保留最近一次失败信息）。修改返回的 dict 不能影响调度器内部状态。",
		"checks": [
			{
				"name": "enqueue argument validation",
				"passed": true
			},
			{
				"name": "run_due due selection and (run_at, priority, id) ordering",
				"passed": true
			},
			{
				"name": "handler snapshot isolation, failure isolation, inspect copy",
				"passed": true
			},
			{
				"name": "retry delay / exponential backoff / eventual success",
				"passed": true
			},
			{
				"name": "zero retry delay executes at most once per run_due call",
				"passed": true
			},
			{
				"name": "idempotency key dedupe and cancel semantics",
				"passed": true
			},
			{
				"name": "cancel a job waiting for retry",
				"passed": true
			},
			{
				"name": "float timestamps, negative priority order, None result",
				"passed": true
			}
		],
		"artifact": {
			"lines": 147,
			"bytes": 5307
		},
		"tests": {
			"passed": 8,
			"total": 8
		},
		"referenceFile": "B07.py"
	},
	{
		"id": "B08",
		"slug": "json-patch",
		"type": "backend",
		"title": "JSON Patch（RFC 6902）与 JSON Pointer 引擎",
		"tags": [
			"RFC",
			"数据结构",
			"算法",
			"边界条件"
		],
		"prompt": "请实现 JSON Patch（RFC 6902）与 JSON Pointer（RFC 6901）引擎，单文件 Python 3 模块，只使用标准库，暴露：\n\n```python\ndef apply_patch(document, patch) -> new_document\n```\n\n- `document` 是 JSON 兼容值（dict / list / str / int / float / bool / None）。\n- `patch` 必须是 list，否则抛 `ValueError`。\n- **不要修改传入的 `document` 或 `patch`**；返回应用补丁后的新文档（深拷贝，不与输入共享可变对象）。\n- 原子性：按顺序应用操作；任何一步失败立即抛出 `ValueError`（自定义异常类必须是 `ValueError` 的子类或直接使用 `ValueError`），调用方看不到部分修改。\n\n### 操作对象\n\n每个操作必须是 dict，包含 `op` 与 `path`（`path` 必须是 str）。未知 `op`、缺少必需字段、类型不对都抛 `ValueError`：\n\n- `add`：必须包含 `value` 键（值可以是 `None`，但不能缺少该键）。\n- `replace` / `test`：必须包含 `value` 键。\n- `move` / `copy`：必须包含 `from` 键（str）。\n- 允许忽略操作对象里的额外字段。\n\n支持的 `op` 及语义：\n\n- `add`：path 为空字符串时用 `value` 替换整个文档；父级是对象时新增或覆盖该键；父级是数组时在下标处插入（插入后后续元素右移），下标必须在 `0..len` 之间，也允许 `-` 表示追加到末尾。\n- `remove`：删除对象成员或数组元素（后续元素左移）；目标必须存在；`path == \"\"` 时抛 `ValueError`。\n- `replace`：替换必须已存在的目标；`path == \"\"` 时替换整个文档。\n- `move`：把 `from` 处的值移动到 `path`（先按 remove 取出，再按 add 插入，因此数组移动的下标语义是“先删除后插入”）；`from` 必须存在；`from == path` 时视为无变化但必须存在；禁止把节点移动到它自己的子节点（`path` 是 `from` 的后代路径）→ `ValueError`。\n- `copy`：把 `from` 处的值深拷贝后按 `add` 语义插入 `path`；`from` 必须存在；修改拷贝不影响原位置。\n- `test`：判断 `path` 处的值是否与 `value` 相等；不相等或目标不存在 → `ValueError`。相等采用严格 JSON 语义：`bool` 只与 `bool` 相等（`True` 与 `1` 不相等）；数字 `1` 与 `1.0` 视为相等；字符串按值比较；数组按下标递归比较；对象按相同键集合与对应值递归比较。\n\n### JSON Pointer 规则\n\n- `\"\"` 指向整个文档（根）。\n- 非空指针必须以 `/` 开头，并按 `/` 拆分为 token（允许空 token，例如 `\"/\"` 指向键 `\"\"`，`\"//\"` 指向键 `\"\"` 下的键 `\"\"`）。\n- token 中的转义：`~1` 解码为 `/`，`~0` 解码为 `~`；非法的 `~` 转义（`~` 后面不是 `0` 或 `1`、或以孤立 `~` 结尾）→ `ValueError`。\n- 对象成员：除了 `add` 允许新增键外，访问/删除/替换/移动/复制/test 的目标或来源都必须已存在；中间路径不存在或穿过标量（str/int/float/bool/None）→ `ValueError`。\n- 数组下标 token：必须是 `\"0\"` 或 `[1-9][0-9]*`（不允许前导零、负数、空串或其它字符）；`add` 额外允许 `\"-\"` 表示末尾追加；remove / replace / move / copy 的已有目标解析不允许 `\"-\"`。下标越界 → `ValueError`。",
		"checks": [
			{
				"name": "object add/replace/remove and pointer escaping",
				"passed": true
			},
			{
				"name": "array insertion/removal, index validation, root operations",
				"passed": true
			},
			{
				"name": "move/copy semantics and invalid moves",
				"passed": true
			},
			{
				"name": "test strict JSON equality and atomic failure",
				"passed": true
			},
			{
				"name": "input immutability and deep copy isolation",
				"passed": true
			},
			{
				"name": "operation/patch structural validation",
				"passed": true
			},
			{
				"name": "JSON Pointer edge cases (empty tokens, escapes, unicode)",
				"passed": true
			},
			{
				"name": "copy deep isolation across sequential operations",
				"passed": true
			}
		],
		"artifact": {
			"lines": 200,
			"bytes": 6935
		},
		"tests": {
			"passed": 8,
			"total": 8
		},
		"referenceFile": "B08.py"
	}
];
