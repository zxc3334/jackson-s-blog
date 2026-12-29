// @ts-check
import { defineConfig } from 'astro/config';

// 自定义域名：https://evalmyvibe.cn/（GitHub Pages 或自建服务器根目录部署）
export default defineConfig({
  site: 'https://evalmyvibe.cn',
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
    },
  },
});
