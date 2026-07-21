// 保存即格式化 + lint：PostToolUse(Write|Edit|MultiEdit) —— 对刚改的 src/**.{ts,tsx} 跑
// prettier --write 与 eslint --fix；自动修不掉的 lint 报错回传给 Claude（exit 2）让它修。
// 缺工具时静默放行，不打断原型节奏。
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readPayload, filePath, isSrcTs } from "./_payload.mjs";

const fp = filePath(await readPayload());
if (!fp || !isSrcTs(fp) || !existsSync(fp)) process.exit(0);

const has = (bin) => {
  try {
    execSync(`npx --no-install ${bin} --version`, { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
};
const run = (cmd) => {
  try {
    execSync(cmd, { stdio: "pipe" });
    return true;
  } catch (e) {
    return e;
  }
};

const q = JSON.stringify(fp);
if (has("prettier")) run(`npx --no-install prettier --write ${q}`);

if (has("eslint")) {
  run(`npx --no-install eslint --fix ${q}`);
  const res = run(`npx --no-install eslint ${q}`);
  if (res !== true) {
    const out = String(res.stdout || res.stderr || res.message || "").trim();
    console.error(`[lint] ${fp} 仍有未自动修复的问题：`);
    console.error(out.slice(0, 2000));
    process.exit(2);
  }
}
process.exit(0);
