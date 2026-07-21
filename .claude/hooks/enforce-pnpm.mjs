// 强制 pnpm：PreToolUse(Bash) —— 拦截 npm/yarn 装包命令，避免破坏 pnpm 同盘 store。
import { readPayload, bashCommand } from "./_payload.mjs";

const cmd = bashCommand(await readPayload());
// 命中 npm i/install/add/ci 或 yarn(add/install/裸跑) 且不是 pnpm 时拦下
const bad = /(^|\s|&&|\|\|)\s*(npm\s+(i|ci|install|add)|yarn(\s+(add|install))?)(\s|$)/;
if (bad.test(cmd) && !/pnpm/.test(cmd)) {
  console.error("[pnpm 门禁] 检测到 npm/yarn 装包命令，本项目统一用 pnpm。");
  console.error("  改用：pnpm install / pnpm add <pkg>");
  process.exit(2); // PreToolUse 非零 → 阻断该工具调用
}
process.exit(0);
