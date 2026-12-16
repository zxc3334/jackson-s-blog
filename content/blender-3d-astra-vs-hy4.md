---
title: GPT-6.3 Astra vs Hy4 Flash：真实调用 Blender 的 3D 建模对照
date: 2026-12-16
tags: [AI, 3D建模, Blender, 模型评测]
draft: false
description: 用 Pi Agent 让 GPT-6.3 Astra 与 Hy4 Flash (FREE) 真实调用 Blender 5.3.1 headless，完成 Blender AI Arena Prompt Set v1.0 的四道题；展示双模型四视角渲染、GLB 与原始脚本对照。
---

之前的 3D 案例（咖啡杯、小屋等）过于普通，删掉重做。这次采用 **Blender AI Arena Prompt Set v1.0（CC BY 4.0）** 中四道更具区分度的真实基准题，并让两个模型通过 **Pi Agent 真正调用 Blender 5.3.1 headless** 建模，而不是只输出一段"看起来合理"的代码。

👉 **[进入 GPT-6.3 Astra vs Hy4 Flash 3D 建模对照页](../../3d-bench/)**

> 说明：文中两个模型的结果均为真实运行产物；模型自己在 agent 中写 `solution.py`、执行 `blender --background`、渲染预览、查看图片并迭代。题目来自 Blender AI Arena 官方标准 Prompt Set，本页是双模型对照，不代表官方榜单结果。

## 为什么要重做

第一版用「咖啡杯 / 小屋 / 分子」等自建题，模型只需搭几个基本体就能通过几何检查，无法拉开差距。X / GitHub / 各基准的共同趋势是：用**固定 prompt、统一导出 GLB、统一灯光渲染、盲评或 rubric 评分**来测真实的 3D 创作能力。所以我改成：

- **题目**：直接用 [Blender AI Arena Prompt Set v1.0](https://blenderai.org/prompts) 的 P03 骑士、P05 石塔、P07 皮卡、P11 螺旋楼梯，Prompt 逐字使用，不手工改写。
- **调用方式**：模型在 `pi` agent 中获得 `read/bash/edit/write` 工具，用 `blender --background --factory-startup --python solution.py` 真正执行 Blender，自己看渲染图迭代。
- **对照口径**：统一校验器重新执行模型交付的 `solution.py`，移除原相机/灯光，用同一套 Cycles CPU 灯光渲染主视角、正视图、侧视图、俯视图；导出 GLB，保留原始脚本不手工修复。

## 模型配置

| 模型 | Pi 中的 Model ID | 调用方式 | Reasoning |
| --- | --- | --- | --- |
| GPT-6.3 Astra | `magpie / codex/gpt-6.3-astra` | Pi Agent + Bash 调 Blender 5.3.1 headless | high |
| Hy4 Flash (FREE) | `magpie / workbuddy-ai/hy4flash-free` | Pi Agent + Bash 调 Blender 5.3.1 headless | high |

原本计划用 WorkBuddy AI 的 DeepSeek V4.1 Flash，但触发了 `insufficient_quota / 429` 频率限制，因此按约定换成 **Hy4 Flash (FREE)** 重跑对照侧。两个模型使用完全相同的 agent 指令和题目，每题一次生成。

## 四题对照结果

| 题目 | 考察点 | 结果 |
| --- | --- | --- |
| P03 低多边形骑士 | 角色拓扑、对称、风格化；头盔 / 背盾 / 武器 | Astra 有完整头盔面甲、红羽饰、金色肩甲、背盾与佩剑；Hy4 为简化 T-pose，有头盔 / 盾 / 剑但缺少面甲与盔甲细节。**Astra 明显胜出**。 |
| P05 石制瞭望塔 | 建筑体量、重复元素、材质区分 | Astra 有石砖墙、木质上层、蓝色锥顶、旗帜、木门与地面植被；Hy4 有圆塔身、锥顶、木门与箭孔，但缺少上层木构与旗帜。**Astra 明显胜出**。 |
| P07 低多边形皮卡 | 车辆比例、车轮位置、部件分离 | Astra 有完整腰线、车顶、货斗、轮胎轮毂与灯具细节；Hy4 比例正确并有货斗 / 四轮，但部件更方整、细节较少。**Astra 胜出**。 |
| P11 螺旋楼梯 | 参数化推理；精确 12 级台阶、绕柱旋转、扶手 | 两者都做出了 12 级踏板与扶手；Astra 踏板节奏和双扶手更规整，Hy4 踏板形状略不规则、中心柱更粗。**Astra 略胜**。 |

## 怎么看展示页

每个案例并排展示两个模型：

- **四视角渲染**：统一 Cycles 灯光下的主视角 / 正视图 / 侧视图 / 俯视图，可点击放大；
- **场景指标**：网格数、顶点 / 面数、材质数、包围盒尺寸、非流形边；
- **GLB 下载**：可直接下载模型产物，在任意 GLB 查看器中旋转检查；
- **原始脚本**：展开查看模型生成的 `solution.py`，不做手工修改。

## 参考来源

- [Blender AI Arena · Benchmark Prompt Set v1.0](https://blenderai.org/prompts)（CC BY 4.0，本页题目来源）
- [BlenderWorld（Qwen / Alibaba, 2026）](https://blenderworld.github.io/)：223 个真实 3D 任务与 2,651 条 rubric，交付可编辑 `.blend`，用 8 个自适应 Cycles 视角 + rubric + 视觉质量评分。
- [Design Arena · Blender 榜](https://www.designarena.ai/leaderboard/code/blender)：模型写 Blender Python 或生成器直接产出网格，统一导出 GLB 后盲评 Elo。
- [BlenderGym（CVPR 2025，arXiv:2504.01786）](https://arxiv.org/abs/2504.01786)：245 个场景编辑任务，用 Chamfer Distance / Photometric Loss / CLIP 评估。
- [AA-3D（Artificial Analysis）](https://artificialanalysis.ai/evaluations/aa-3d)：sandbox 中构建交互式 three.js 场景，盲评 Elo。
- [mcp-for-blender](https://github.com/ahujasid/mcp-for-blender)：社区最流行的 LLM ↔ Blender MCP 工作流。
