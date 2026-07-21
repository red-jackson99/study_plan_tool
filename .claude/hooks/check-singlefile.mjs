// 导出自检：仅在 build 类命令之后，扫 apps/converter/dist/ 单文件，揪出会让 file://
// 打不开的写法（外链未内联、BrowserRouter）。
// 说明（本项目适配）：
//  - 只在命令含 "build" 时才检查，不对每次 Bash 都扫 dist，避免日常命令被干扰。
//  - 不在 dist 层查 storage：业务代码用 storage 已由源码层 check-source-router 精准拦截；
//    单文件里的 storage 引用多来自第三方库（带降级），dist 层查会误报。
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { readPayload, bashCommand } from "./_payload.mjs";

const cmd = bashCommand(await readPayload());
if (!/build/.test(cmd)) process.exit(0); // 非构建命令，不是导出动作，放行

const DIST = "apps/converter/dist"; // 本项目单文件产物目录（monorepo）

let files = [];
try {
  files = readdirSync(DIST).filter((f) => f.endsWith(".html"));
} catch {
  process.exit(0); // 没有 dist，放行
}
if (files.length === 0) process.exit(0);

// 取最新改动的 html
const target = files
  .map((f) => ({ f, t: statSync(join(DIST, f)).mtimeMs }))
  .sort((a, b) => b.t - a.t)[0].f;
const html = readFileSync(join(DIST, target), "utf8");

const rules = [
  [/BrowserRouter/, "用了 BrowserRouter，file:// 下会白屏 → 改 HashRouter"],
  [/<script[^>]+src=["']\.?\//, "存在外链脚本未内联，分享会缺资源"],
  [/<link[^>]+href=["']\.?\/[^"']+\.css/, "存在外链 CSS 未内联"],
];

const hits = rules.filter(([re]) => re.test(html)).map(([, msg]) => msg);
if (hits.length) {
  console.error(`[导出自检] ${target} 发现问题：`);
  for (const h of hits) console.error(" - " + h);
  process.exit(2); // 非 0 + stderr，Claude 会看到并修
}
console.error(`[导出自检] ${target} 通过 ✅`);
