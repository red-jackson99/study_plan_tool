// 大文件保护：PreToolUse(Write|Edit|MultiEdit) —— 禁止直接编辑导出/合并后的单文件产物。
// 约定：AI 只改源码（src/），单文件靠 build 机械生成，不手动编辑。
import { readPayload, filePath } from "./_payload.mjs";

const fp = filePath(await readPayload());
const blocked =
  /(^|\/)dist\//.test(fp) || /-share\.html$/.test(fp) || /\.singlefile\.html$/.test(fp);

if (blocked) {
  console.error(`[大文件保护] 不要直接改导出/合并产物：${fp}`);
  console.error("  请改源码（src/）后重新 build:share 导出，别手动编辑单文件。");
  process.exit(2);
}
process.exit(0);
