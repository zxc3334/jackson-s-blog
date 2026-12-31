# Jackson 的博客与 Vibe Lab

[evalmyvibe.cn](https://evalmyvibe.cn/) 是 Jackson 记录后端、基础设施和 AI 工程的个人站。Astro 7 在构建时生成静态 HTML，使用系统字体、原生 CSS 和少量浏览器脚本。站点无需数据库或常驻应用服务。

## 本地使用

使用 Node.js 22.12+ 和 pnpm。在仓库根目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev       # 开发预览 http://localhost:4321/，可见草稿
pnpm build     # 生成 dist/，过滤草稿
pnpm check     # 审计上一次构建的 dist/，改动后需要先 build
pnpm preview   # 本地查看生产版本，访问终端显示的地址
```

## 站点地图

| 入口 | 内容与来源 |
| --- | --- |
| `/` | 个人介绍、像素终端、站点统计、置顶 Lab、Demo、文章和笔记 |
| `/lab/` | 模型评测与 Vibe Coding 作品。置顶区后按月倒序展示，类型、标签和搜索可叠加，筛选条件保存在 URL 中 |
| `/lab/cat-keyboard/` | G05 原创机制小游戏《猫主子别踩回车！》。激光笔引诱像素猫拍机械键盘写代码并防止它踩回车删库，附完整 Prompt，可[单独运行](public/demos/cat-keyboard/index.html) |
| `/lab/no-overtime/` | G04 原创 3D 小游戏《今天不加班》。WebGL 黄昏城市滑翔、躲避老板消息、精准降落阳台与 Prompt 展示，可[单独运行](public/demos/no-overtime/index.html) |
| `/lab/moyu/` | 第一款原创小游戏《摸鱼.exe》。落霞湖五竿挑战、16 格图鉴和成绩卡，可[单独运行](public/demos/moyu/index.html) |
| `/lab/<slug>/` | 独立的沙箱预览。编程题可切换两个模型与参考实现，原文件保留在 `public/demos/` |
| `/code-bench/` | F01–F08 和 B01–B08 的双模型对照、三帧截图、隐藏测试、代码与说明 |
| `/image-bench/` | I01–I12 生图对照、原图和连续编辑。ChatGPT 图片按 `public/images/image-bench/chatgpt/README.md` 补入 |
| `/3d-bench/` | Blender 四视角、场景指标、GLB 下载与 Python 脚本 |
| `/posts/`、`/posts/<id>/` | 全部文章及笔记的归档与正文，原有地址继续有效 |
| `/notes/` | 笔记子集。`interactive` 可指向 `public/notes/` 中的独立交互版 |
| `/tags/`、`/tags/<tag>/`、`/rss.xml` | Markdown 标签归档和订阅，包含笔记 |
| `/search/`、`/about/`、`/404.html` | 文章、笔记与 Lab 的静态检索（支持按类型筛选与条件标签），个人介绍和错误页 |
| `/studio/cat/` | 深夜程序员猫与 V1–V4 对比页。切换亮暗舞台，预览首页场景、34px 导航头像和 16px 标签页图标。试用选择保存在本机 `site-cat` 中 |

首页终端支持 `help`、`ls`、`ls blog`、`ls notes`、`ls lab`、`cat`、`whoami` 和 `clear`。按上下方向键回顾本页命令，按 Esc 回到插画。点击终端里的紫色小猫或在任意页面按 `⌘K` / `/` 可呼出基于 shadcn/ui（Command / Dialog）构建的按需加载快速搜索面板；Lab 标签筛选采用 shadcn Combobox（Popover + Command）与可单独撤销的条件标签。

首页「文章」和「笔记」分开计数，`/posts/` 保留合并归档。「评测题」跨三组题库按题目计数。「Demo」统计 Demo 类型的可运行文件数，Lab 目录按题目归组。参考实现单独标注，不参与模型对照。新作品接入请看[添加 Vibe Coding 作品](docs/ADDING-LAB-ITEMS.md)。

## 目录与设计系统

- 默认门户为 `midnight`（方案 B，深夜程序员猫）。`src/components/brand/MidnightCat.astro` 绘制角色、电脑和桌面，`NightWindow.astro` 在构建期生成窗外楼群。场景用 SVG 和分帧 CSS 动画，不加载外部素材。终端输入联动敲键、屏幕回显；暂停键和 `prefers-reduced-motion` 均可关闭动画。
- `src/data/mascots.ts` 注册头像和可选的独立标签页图标。B 版使用 `public/brand/cat-midnight.svg`（34 格）和 `public/favicon.svg`（16 格）。通过终端输入 `cat` 或页脚「小猫形象对比」可切回 V1–V4；显式选择优先于默认值。

- `src/lib/site.ts` 管理站点资料、主导航和 `url()`。部署站点在 `astro.config.mjs` 配置，新增站内地址统一使用 `url()`。
- `src/layouts/BaseLayout.astro` 负责统一页头、页脚、跳到正文、主题和导航选中状态。头部内联脚本优先读取 `localStorage.theme`，首次打开或存储不可用时跟随系统。
- `src/styles/global.css` 定义两套语义色、字号、间距、圆角、阴影和动效。正文最大宽度 `48rem`，评测和作品区最大宽度 `70rem`。`56rem` 以下对照改为上下排布，`48rem` 以下导航分行，`38rem` 以下作品单列。统一使用 `:focus-visible` 和 `prefers-reduced-motion`。
- `PageHeader`、`PostList`、`LabCard`、`Icon` 复用面包屑、标题、列表与图标。通用样式有 `.panel`、`.tag`、`.button`、`.field`、`.choice`。选择按钮使用 `aria-pressed` 传达状态。
- `BenchLayout.astro` 引入 `bench.css` 和 `scripts/bench-ui.ts`，管理统计、题号导航、筛选、复制和原生 `dialog` 灯箱。各评测页只加载自己的专属 CSS。模型标记始终配有名称，状态有文字或符号。
- `src/data/lab.ts` 负责目录、归类和来源。题目、模型和数值仍来自 `codeEvals.ts`、`codeBenchModels.ts`、`imageBench.ts`、`3dEvals.ts`。`public/images/lab/` 放轻量封面，评测详情保留原始图片。

## Markdown 写作

文章放在 `content/`，笔记推荐放在 `content/notes/`。`src/content.config.ts` 用 Zod 校验 front matter。`title`、`date`、`tags` 和 `draft` 必填。

```markdown
---
title: 文章标题
date: 2026-01-01
tags: [标签]
draft: false
description: 可选摘要，用于列表、搜索与 RSS
---
```

`notes/` 下或带 `Notes` 标签的文章会进入笔记列表。交互版可增加 `interactive: notes/<slug>/`。`src/lib/posts.ts` 统一过滤草稿。生产构建排除 `draft: true` 的 Markdown、目录链接、搜索和 RSS 条目。`public/` 会原样发布，不要在里面放草稿素材、隐私数据或凭证。

## 验证和发布

`pnpm check` 检查必需页面、站内文件、Lab 预览与沙箱、原始版本覆盖、RSS、搜索索引、草稿隔离和主题脚本。还应在本地预览中用键盘和窄屏检查交互，尤其是新增 Demo 的沙箱行为。

发布仍由 `.github/workflows/deploy.yml` 在 `main` 收到推送后自动构建并发布到 GitHub Pages。发布操作和 CI 改动需先审批。本地只做构建验证，不手工部署，不提交 `dist/` 或凭证。
