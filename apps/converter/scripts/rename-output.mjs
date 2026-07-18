/**
 * build 后置脚本：将 dist/index.html 重命名为 dist/横竖转换.html
 *
 * 用法（在 package.json scripts 中调用）：
 *   node scripts/rename-output.mjs
 */

import { existsSync, renameSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(__dirname, "../dist");

const src = resolve(distDir, "index.html");
const dest = resolve(distDir, "横竖转换.html");

if (!existsSync(src)) {
  console.error("[rename] dist/index.html 不存在，构建可能未完成");
  process.exit(1);
}

// 若目标已存在先删除（重复构建场景）
if (existsSync(dest)) {
  renameSync(dest, dest + ".bak");
}

renameSync(src, dest);

// 计算文件大小
import { statSync } from "node:fs";
const size = statSync(dest).size;
const sizeKB = (size / 1024).toFixed(1);
const sizeMB = (size / 1024 / 1024).toFixed(2);

console.log(`[rename] dist/横竖转换.html (${sizeKB} KB / ${sizeMB} MB)`);

if (size > 3 * 1024 * 1024) {
  console.error(`[rename] 警告：体积 ${sizeMB} MB 超过 3MB 预算！`);
  process.exit(1);
}
