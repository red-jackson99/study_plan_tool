/**
 * 课程类型识别（T 系列）
 *
 * 规则依据：docs/v2/课表工具-规则决策表.md 一、课程类型识别
 *
 * 判定基于 cleanName（V2 剥离新格式标记后的净课程名）的**第一行**（\n 之前）。
 *
 * 执行流程：
 *   T1 显式前缀（长前缀优先，全/半角冒号均可）→ 命中即定型，不做冲突检测
 *   T2.1 含"直播回放" → replay
 *   T2.2 统计三组关键词命中
 *   T2.3 命中 ≥ 2 类 → ambiguous
 *   T2.4 恰好 1 类 → 该类
 *   T2.5 命中 0 → video（默认）
 *
 * J6：「考」仅匹配带全角书名号原样，不匹配普通"考"字。
 * J11：KW_LIVE 仅含"直播"；精讲/专项/理论不参与 T2 顶层分类。
 * J13/J14：只看第一行（\n 之前）。
 */

import type { CourseType } from "./types.js";
import { KW_LIVE, KW_PT, KW_PR } from "./config.js";

// ----------------------------------------------------------------
// T1 显式前缀表（按长前缀优先顺序排列）
// 全角冒号（：）和半角冒号（:）均可（T1.1–T1.5）
// ----------------------------------------------------------------

const T1_PREFIXES: ReadonlyArray<{ prefix: string; type: CourseType }> = [
  // T1.1（最长：直播回放）
  { prefix: "直播回放：", type: "replay" },
  { prefix: "直播回放:", type: "replay" },
  // T1.2
  { prefix: "刷题+小考：", type: "practice_test" },
  { prefix: "刷题+小考:", type: "practice_test" },
  // T1.3
  { prefix: "直播：", type: "live" },
  { prefix: "直播:", type: "live" },
  // T1.4
  { prefix: "视频课：", type: "video" },
  { prefix: "视频课:", type: "video" },
  // T1.5
  { prefix: "刷题：", type: "practice" },
  { prefix: "刷题:", type: "practice" },
] as const;

// ----------------------------------------------------------------
// 公开 API
// ----------------------------------------------------------------

/**
 * 识别课程类型
 *
 * @param cleanName 剥离新格式标记后的课程名称（V2），可含 \n 换行
 * @returns CourseType
 */
export function classify(cleanName: string): CourseType {
  // 只看第一行（J13/J14）
  const firstLine = cleanName.split("\n")[0] ?? "";

  // T1 显式前缀（命中即定型，不做冲突检测，J3 前缀不剥离）
  for (const { prefix, type } of T1_PREFIXES) {
    if (firstLine.startsWith(prefix)) {
      return type;
    }
  }

  // T2.1：含"直播回放"
  if (firstLine.includes("直播回放")) {
    return "replay";
  }

  // T2.2：统计三组关键词命中情况
  const hitsLive = matchesAny(firstLine, KW_LIVE);
  const hitsPt = matchesPt(firstLine);
  const hitsPr = matchesAny(firstLine, KW_PR);

  // 命中类型计数
  const hitCount = (hitsLive ? 1 : 0) + (hitsPt ? 1 : 0) + (hitsPr ? 1 : 0);

  // T2.3：命中 ≥ 2 类 → ambiguous
  if (hitCount >= 2) {
    return "ambiguous";
  }

  // T2.4：恰好命中 1 类
  if (hitsLive) return "live";
  if (hitsPt) return "practice_test";
  if (hitsPr) return "practice";

  // T2.5：命中 0 → video（默认）
  return "video";
}

// ----------------------------------------------------------------
// 内部辅助
// ----------------------------------------------------------------

/**
 * 判断文本是否命中关键词列表中的任意一项（普通 includes 匹配）
 */
function matchesAny(text: string, keywords: readonly string[]): boolean {
  return keywords.some((kw) => text.includes(kw));
}

/**
 * KW_PT 匹配（T2.2）
 * 特殊处理：「考」（J6）需精确匹配带全角书名号的原样字符串
 * 其他关键词（模考/小考/强度检测）用 includes
 */
function matchesPt(text: string): boolean {
  for (const kw of KW_PT) {
    if (kw === "「考」") {
      // J6：「考」仅匹配带全角书名号原样，不匹配普通"考"字
      if (text.includes("「考」")) return true;
    } else {
      if (text.includes(kw)) return true;
    }
  }
  return false;
}
