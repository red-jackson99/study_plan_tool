// 单文件兼容-前移：PostToolUse(Write|Edit|MultiEdit) —— 在源码层就拦住会让单文件
// file:// 打不开的写法，不必等到 build 后的导出自检才发现。
import { readFileSync, existsSync } from "node:fs";
import { readPayload, filePath, isSrcTs } from "./_payload.mjs";

const fp = filePath(await readPayload());
if (!fp || !isSrcTs(fp) || !existsSync(fp)) process.exit(0);

const src = readFileSync(fp, "utf8");
const hits = [];

if (/\bBrowserRouter\b/.test(src)) {
  hits.push("用了 BrowserRouter，单文件 file:// 下会白屏 → 改 HashRouter");
}
// storage 适配层自身允许用，其余文件直接用 storage 要拦
if (/\b(localStorage|sessionStorage)\b/.test(src) && !/storage|adapter/i.test(fp)) {
  hits.push("直接用了 storage → 走 storage 适配层（单文件退化纯内存）");
}
if (/\bimport\s*\(/.test(src)) {
  hits.push("出现动态 import()，会触发代码分割 → 单文件需禁用");
}

if (hits.length) {
  console.error(`[单文件兼容] ${fp}:`);
  for (const h of hits) console.error(" - " + h);
  process.exit(2);
}
process.exit(0);
