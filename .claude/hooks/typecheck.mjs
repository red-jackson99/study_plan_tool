// 类型检查门禁：Stop —— 一轮对话收尾时对 monorepo 两个 TS 包各跑一次类型检查，
// 有类型错就阻断收尾、把错误回传给 Claude 让它修完再结束。tsc 较慢，故只挂 Stop
// 不挂每次编辑。用本项目 build 实际使用的 `tsc -b`，避免命令与 tsconfig 配置不匹配。
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readPayload } from "./_payload.mjs";

const p = await readPayload();
if (p.stop_hook_active) process.exit(0); // 已因本 hook 阻断过一轮，避免死循环
if (!existsSync("pnpm-workspace.yaml")) process.exit(0); // 非本 monorepo，放行

// 本仓库两个 TS 包：schedule-core（composite 库）与 converter（tsc -b + noEmit）
const targets = ["schedule-core", "converter"];
for (const pkg of targets) {
  try {
    execSync(`pnpm --filter ${pkg} exec tsc -b`, { stdio: "pipe" });
  } catch (e) {
    const out = (String(e.stdout || "") + String(e.stderr || "")).trim();
    // tsc / 依赖未装等环境问题：放行，不误报
    if (/could not determine|not found|no such file|is not recognized|command not found|no projects matched/i.test(out)) {
      continue;
    }
    console.error(`[类型检查] ${pkg}: tsc -b 未通过：`);
    console.error(out.slice(0, 3000));
    process.exit(2); // Stop 阻断 → Claude 修完类型再结束
  }
}
process.exit(0);
