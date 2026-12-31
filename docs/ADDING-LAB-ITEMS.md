# 添加 Vibe Coding 作品

一个独立游戏、单文件 HTML 或 Canvas 实验需要一个静态入口和一条目录记录。无需修改页面、路由、筛选器或搜索脚本。

## 1. 放入静态文件

选一个唯一的 `slug`，只使用小写英文字母、数字和单个连接符，例如 `my-demo`。入口放在 `public/demos/my-demo/index.html`。静态素材、CSS 和普通脚本可以放在同一目录，使用 `./sprite.webp` 等相对路径。为入口设置 UTF-8、`viewport`、标题和键盘操作说明。手机上也要有可用的操作方式。

对于单文件作品，内联 CSS 和 JS 最简单。使用本地资源和系统字体，避免依赖外部脚本、字体或运行时服务。封面可放在 `public/images/lab/my-demo.webp`，建议约 760 × 400 像素，重要画面放在中央。省略封面时会显示默认图标。

## 2. 登记一条作品元数据

在 `src/data/lab.ts` 的 `works` 数组中加入对象。下面只是格式示例，替换成真实资料后再使用。

```ts
{
  slug: 'my-demo',
  kind: 'game',
  title: '替换成作品标题',
  date: '2026-12-30',
  description: '用一句话写清楚可以做什么、怎么玩。',
  tags: ['Canvas', '键盘操作'],
  source: '填写作者、实际使用的模型或 Agent',
  method: '填写制作方式、灵感来源、素材授权与操作说明。',
  // cover: 'images/lab/my-demo.webp',
  // pinned: true,
  // wip: true,
},
```

- `kind` 支持 `game`、`experiment`、`demo`。有对应内容才会显示该类型的筛选按钮。`benchmark` 用于独立评测页。
- `date` 为 `YYYY-MM-DD`。未置顶作品按月份和日期倒序排列，置顶作品同时出现在首页和 Lab 置顶区。
- `wip: true` 会显示开发中标记。WIP 和所有 `public/` 文件都是公开的。保密或尚未获准公开的文件请留在站点目录之外。
- `cover` 相对于 `public/`，省略开头的 `/`。元数据只写纯文本，保留真实作者和模型来源。

构建会生成 `/lab/my-demo/`，同时更新 `/lab/`、站内搜索和首页终端的 `ls lab`。站点会检查 slug 冲突和日期。单独打开对应 `/demos/my-demo/`。

## 3. 验证预览和安全边界

```sh
pnpm dev
# 完成开发检查后运行
pnpm build
pnpm check
pnpm preview
```

1. 打开 `/lab/`，试用类型、标签和关键词。刷新已筛选的 URL，确认结果一致。再从 `/search/` 和首页终端进入作品。
2. 在桌面和手机宽度下用鼠标、触屏或键盘操作，确认重新运行能回到初始状态。长画布应按容器宽度缩放，动画尊重 `prefers-reduced-motion`。
3. 预览使用 `sandbox="allow-scripts"` 和 `referrerpolicy="no-referrer"`。脚本可以运行，页面使用不透明来源。存储、表单提交、弹窗、父页面访问和部分资源加载会受限。不要同时授予 `allow-same-origin`。ES 模块、`fetch`、字体或读取画布像素可能涉及跨源限制，优先使用自包含文件。
4. 「单独打开」通过 `noopener noreferrer` 在新标签页加载原始 HTML。此时原文件拥有本站来源的权限，须先审阅代码，尤其是网络请求、存储和第三方脚本。沙箱不阻断所有网络请求，也无法保护直接访问的文件。

## 游戏页与《摸鱼.exe》示例

`kind: 'game'` 自动选择 `src/components/GameStage.astro`，导航与标题在一行，游戏优先占用可用视口，说明和标签排在下方。置顶游戏在首页和 Lab 以 `GameSpotlight` 宽幅卡展示，推荐约 2:1 的封面，主要人物避免放在最左侧。普通评测和 Demo 继续使用 `LabCard`。

- 示例目录：`public/demos/moyu/`。`index.html` 和 `game.css` 负责界面，`lake.js` 绘制场景，`game.js` 管理五竿流程、渔获、音效和本地成绩卡。所有素材均在本地，场景用 Canvas 绘制。
- 操作：按住空格或主按钮蓄力，释放抛竿，看到「!」再提竿。按住收线，张力变红时松手。点击公文包或按 Esc 可暂停并切换到模拟工作界面；弹窗打开时 Esc 优先关闭弹窗。
- 沙箱不读写父页面存储。仅对 `moyu` 启用 `src/scripts/moyu-bridge.ts`，检查来源窗口和消息格式，仅接受限定数量的图鉴 ID 与整数最高分。独立模式和 Lab 使用同一来源下的 `moyu.v1` 存档，无法写入时只在本页保留。没有排行榜或网络请求。其他游戏不会继承存储权限。
- 新增鱼种或调整分值时同步检查消息桥上限。目前 16 个 ID，最高分为 5 × 500 加 4 次递增连钓奖励，共 2700 分。

## 现有编程评测的维护

F01–F08 按题目分组，每题两个真实模型版本和一个离线参考实现。模型结果与产物路径来自 `codeBenchModels.ts`，参考实现与题目元数据来自 `codeEvals.ts`。不要把参考实现计入模型结果。更新题库时同步检查 `hints` 的操作提示和 `public/images/lab/<题号>.webp` 封面。

Hy4.1 的 F04 原文件含 Google Fonts 引用。`src/pages/lab/[slug]/offline.html.ts` 在构建时为标记了 `preview` 的版本生成去掉字体链接的副本，仅在沙箱里使用。「单独打开」和编程评测的原文件链接仍保留原样。
