// 公共工具：读取 Claude Code 通过 stdin 传入的 hook 负载（JSON），并抽取常用字段。
// 所有 hook 脚本共用，复制时 hooks/ 整目录一起拷，相对 import 即可用。

export async function readPayload() {
  let raw = "";
  try {
    for await (const chunk of process.stdin) raw += chunk;
  } catch {
    /* 无 stdin，忽略 */
  }
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

// Write / Edit / MultiEdit 被操作的文件路径
export function filePath(p) {
  const t = p?.tool_input || {};
  return (t.file_path || t.filePath || t.path || "").replace(/\\/g, "/");
}

// Bash 工具的命令字符串
export function bashCommand(p) {
  return p?.tool_input?.command || "";
}

// 路径判断（统一按 / 处理）
export function isSrcTs(fp) {
  return /(^|\/)src\/.*\.(ts|tsx)$/.test(fp);
}
export function isSrcTsx(fp) {
  return /(^|\/)src\/.*\.tsx$/.test(fp);
}
