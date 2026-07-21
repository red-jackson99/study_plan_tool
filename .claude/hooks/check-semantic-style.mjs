// 设计系统门禁：PostToolUse(Write|Edit|MultiEdit) —— 扫 src/**.tsx 里的非语义样式，
// 提醒改用设计系统 token 类（bg-primary / text-muted-foreground 等），不写裸 hex。
import { readFileSync, existsSync } from "node:fs";
import { readPayload, filePath, isSrcTsx } from "./_payload.mjs";

const fp = filePath(await readPayload());
if (!fp || !isSrcTsx(fp) || !existsSync(fp)) process.exit(0);

const src = readFileSync(fp, "utf8");
const hits = [];

const hex = src.match(/#[0-9a-fA-F]{3,8}\b/g);
if (hex) {
  const uniq = [...new Set(hex)].slice(0, 5).join(", ");
  hits.push(`裸 hex 颜色（${uniq}）→ 改用语义 token 类`);
}
if (/style=\{\{[^}]*(color|background|border)[^}]*\}\}/.test(src)) {
  hits.push("内联 style 写死颜色 → 用语义类名");
}
if (/(?:bg|text|border|ring|fill|stroke)-\[#[0-9a-fA-F]{3,8}\]/.test(src)) {
  hits.push("Tailwind 任意值硬编码颜色（如 bg-[#fff]）→ 用 token 类");
}

if (hits.length) {
  console.error(`[设计系统] ${fp} 发现非语义样式：`);
  for (const h of hits) console.error(" - " + h);
  process.exit(2); // 提醒性质，回传给 Claude 让它改
}
process.exit(0);
