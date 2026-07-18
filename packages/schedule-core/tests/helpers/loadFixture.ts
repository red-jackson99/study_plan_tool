/**
 * 测试辅助：加载 Excel fixture 文件
 *
 * 封装 fs.readFileSync + ArrayBuffer 转换，供单测直接调用。
 * 基线样例路径固定指向 docs/ 下的真实业务文件（QA 测试策略 S-05）。
 *
 * 注意：此 helper 使用 Node.js fs，仅在 Vitest（Node 环境）下运行，
 *       不可在浏览器端代码中 import。
 */

import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/** 仓库根目录（从 tests/helpers/ 向上两级到 packages/schedule-core，再向上两级到根） */
const REPO_ROOT = resolve(__dirname, "..", "..", "..", "..");

/**
 * 加载 Excel fixture 文件为 ArrayBuffer
 *
 * @param relPath 相对于仓库根目录的路径，如 "docs/v1/横版.xlsx"
 * @returns ArrayBuffer
 */
export function loadFixture(relPath: string): ArrayBuffer {
  const absPath = resolve(REPO_ROOT, relPath);
  const buffer = readFileSync(absPath);
  // Node Buffer → ArrayBuffer（兼容 SheetJS XLSX.read type:"array"）
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength
  ) as ArrayBuffer;
}

/** 旧格式基线样例（docs/v1/横版.xlsx） */
export const FIXTURE_V1 = "docs/v1/横版.xlsx";

/** 新格式基线样例（docs/v2/横版v2.xlsx，新旧混存） */
export const FIXTURE_V2 = "docs/v2/横版v2.xlsx";
