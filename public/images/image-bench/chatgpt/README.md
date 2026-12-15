# ChatGPT 生图对照资源目录

把 ChatGPT 生成的对照图片按下列文件名放入本目录（支持 `.png` / `.jpg` / `.jpeg` / `.webp`），然后运行 `pnpm build` 或推送到 `main`，`/image-bench/` 对照页会自动识别并渲染左右对照，无需修改任何代码：

- 单轮文生图（I01–I11）：`i01.png` ～ `i11.png`
- I12 连续 6 步编辑：`i12-step0.png`、`i12-step1.png`、`i12-step2.png`、`i12-step3.png`、`i12-step4.png`、`i12-step5.png`、`i12-step6.png`

如需补充每道题的 ChatGPT 评测结论与状态（`PASS` / `部分通过` / `FAIL`），可编辑 `src/data/imageBench.ts` 中对应条目的 `chatgptStatus` 与 `chatgptNote`。
