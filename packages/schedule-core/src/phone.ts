/**
 * 手机号提取 + 格式校验（V3 / D10）
 *
 * 规则：
 * - 来源：学员群名称
 * - 正则：(?<!\d)1[3-9]\d{9}(?!\d)（中国大陆 11 位手机号，带数字词边界）
 *   J10：加数字边界防止从 12+ 位连续数字串中截出误匹配
 *   （如 `182216628160` 不得截出 `18221662816`）
 * - 多匹配取最后一个（样例中手机号在群名末尾）
 * - 提取失败：phone 为空字符串，success = false，UI 高亮提示
 * - isValidPhone：锚定全串的格式校验，用于手动输入验证（非空非法 → 阻止导出）
 */

import type { PhoneExtractResult } from "./types.js";

/**
 * 中国大陆手机号正则（V3 / J10）
 * (?<!\d) — 前向否定：前一位不能是数字
 * (?!\d)  — 后向否定：后一位不能是数字
 * 确保 11 位手机号不从 12+ 位连续数字串中误截
 */
const PHONE_REGEX = /(?<!\d)1[3-9]\d{9}(?!\d)/g;

/**
 * 校验手机号格式（整串锚定）
 *
 * 规则决策表 V3 扩展：手动输入的手机号格式校验
 *   - 合法：中国大陆 11 位手机号，1[3-9] 开头，后接 9 位数字
 *   - 空字符串返回 false（调用方按"空串不进此校验"处理警告级逻辑）
 *   - 首尾空格自动 trim 后再匹配
 *
 * @param value 待校验的手机号字符串
 * @returns boolean — true 表示合法
 */
export function isValidPhone(value: string): boolean {
  return /^1[3-9]\d{9}$/.test(value.trim());
}

/**
 * 从学员群名称提取手机号（V3 / D10）
 *
 * @param groupName 学员群名称
 * @returns PhoneExtractResult
 */
export function extractPhone(groupName: string): PhoneExtractResult {
  if (!groupName || groupName.trim() === "") {
    return {
      phone: "",
      note: "学员群名称为空，无法提取手机号",
      success: false,
    };
  }

  const matches = groupName.match(PHONE_REGEX);

  if (!matches || matches.length === 0) {
    return {
      phone: "",
      note: `未在学员群名称"${groupName}"中找到手机号，请手动填写`,
      success: false,
    };
  }

  // 多匹配取最后一个（D10）
  const phone = matches[matches.length - 1];

  if (matches.length > 1) {
    return {
      phone,
      note: `群名中发现 ${matches.length} 个手机号（${matches.join("、")}），已取最后一个，请确认`,
      success: true,
    };
  }

  return {
    phone,
    note: "",
    success: true,
  };
}
