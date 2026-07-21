---
name: export-single-file
description: 把原型导出为单个自包含 HTML 用于分享。当用户确认原型 OK
  并要求"导出/打包/生成单文件/分享版"时使用。仅在用户明确确认后执行。
---

把多文件原型打包成单个可双击打开的 HTML。

## 前置
- 仅在用户确认原型 OK、明确要求导出时才执行，不要提前打包。

## 步骤
1. 确认 vite.config：已启用 vite-plugin-singlefile、`base: './'`。
2. 确认无 file:// 不兼容点：路由是 HashRouter、无代码分割/动态 import、
   无对后端或 localStorage 的依赖（发现就先改好再导出）。
3. 运行 `pnpm run build`，让插件把 CSS/JS 内联进一个 HTML。
4. 产物放 dist/，命名 <feature>-share.html。
5. 资源处理：图片等尽量内联（base64），确保单文件独立可开。

## 自检（必做）
- **直接双击用 file:// 打开**导出文件（不经本地服务器），逐页点一遍，
  确认样式、跳转、交互完整无缺。
- 检查控制台无报错、外部 CDN（如有）能正常加载。
- 自检通过后再交付，并说明文件位置。
