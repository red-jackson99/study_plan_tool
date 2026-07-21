/**
 * V6/V7 科目识别与归一化单测
 *
 * 规则依据：docs/v2/需求优化/反馈3-科目识别方案.md
 * 测试范围：
 *   - inferSubjectFromKeywords（V6）：命中/未命中/子串冲突/危险词不误伤/裸"资料"不落
 *   - normalizeSubject（V7）：字面在白名单/字面归一化（带后缀）/字面无法归一化
 *   - SUBJECT_KEYWORD_MAP 排序：最长优先、"行测"在 2 字组最末
 *
 * 注意：inferSubjectFromKeywords / normalizeSubject 是 parser.ts 内部函数，
 * 不对外 export。纯函数逻辑通过 SUBJECT_KEYWORD_MAP 导出值直接验证映射表约定，
 * 并在此文件内联同等实现做单元测试。
 */

import { describe, it, expect } from "vitest";
import { SUBJECT_KEYWORD_MAP, STANDARD_SUBJECTS } from "../src/config.js";

// ----------------------------------------------------------------
// 映射表自身约束验证
// ----------------------------------------------------------------

describe("SUBJECT_KEYWORD_MAP -- 映射表约定", () => {
  it("共 45 条", () => {
    expect(SUBJECT_KEYWORD_MAP.length).toBe(45);
  });

  it("按 keyword 长度降序排列（最长优先）", () => {
    for (let i = 1; i < SUBJECT_KEYWORD_MAP.length; i++) {
      expect(SUBJECT_KEYWORD_MAP[i].keyword.length).toBeLessThanOrEqual(
        SUBJECT_KEYWORD_MAP[i - 1].keyword.length
      );
    }
  });

  it("行测 是最后一个 2 字关键词（粗兜底必须在 2 字组最末）", () => {
    const twoCharItems = SUBJECT_KEYWORD_MAP.filter(
      (item) => item.keyword.length === 2
    );
    const lastTwoChar = twoCharItems[twoCharItems.length - 1];
    expect(lastTwoChar.keyword).toBe("行测");
  });

  it("所有 subject 值均在 STANDARD_SUBJECTS 白名单内", () => {
    for (const { keyword, subject } of SUBJECT_KEYWORD_MAP) {
      expect(STANDARD_SUBJECTS, `keyword=${keyword}`).toContain(subject);
    }
  });

  it("最长的关键词是【管理学基本原理】（长度 7）", () => {
    expect(SUBJECT_KEYWORD_MAP[0].keyword).toBe("管理学基本原理");
  });
});

// ----------------------------------------------------------------
// 内联 V6/V7 函数实现（与 parser.ts 完全一致，供单测直接调用）
// ----------------------------------------------------------------

function normalizeForMatch(text: string): string {
  return text
    .trim()
    .replace(/[！-～]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
    )
    .toLowerCase();
}

function inferSubjectFromKeywords(cleanName: string): string {
  const t = normalizeForMatch(cleanName);
  for (const { keyword, subject } of SUBJECT_KEYWORD_MAP) {
    if (t.includes(normalizeForMatch(keyword))) return subject;
  }
  return "";
}

function normalizeSubject(raw: string): { value: string; normalized: boolean } {
  if (STANDARD_SUBJECTS.includes(raw)) {
    return { value: raw, normalized: true };
  }
  const hit = inferSubjectFromKeywords(raw);
  if (hit) {
    return { value: hit, normalized: true };
  }
  return { value: raw, normalized: false };
}

// ----------------------------------------------------------------
// inferSubjectFromKeywords -- V6 关键词命中测试
// ----------------------------------------------------------------

describe("inferSubjectFromKeywords -- V6 关键词命中", () => {
  it("含 [言语理解] -> 行测文-言语", () => {
    expect(inferSubjectFromKeywords("行测言语理解精讲")).toBe("行测文-言语");
  });

  it("含 [判断推理] -> 行测文-判断", () => {
    expect(inferSubjectFromKeywords("判断推理强化训练")).toBe("行测文-判断");
  });

  it("含 [数量关系] -> 行测理-数量", () => {
    expect(inferSubjectFromKeywords("数量关系速算技巧")).toBe("行测理-数量");
  });

  it("含 [资料分析] -> 行测理-资料", () => {
    expect(inferSubjectFromKeywords("资料分析精讲课")).toBe("行测理-资料");
  });

  it("含 [申论] -> 申论", () => {
    expect(inferSubjectFromKeywords("申论热点精讲")).toBe("申论");
  });

  it("含 [公文写作] -> 公文写作(写作)", () => {
    expect(inferSubjectFromKeywords("公文写作格式指导")).toBe("公文写作(写作)");
  });

  it("含 [教育基础] -> 教基", () => {
    expect(inferSubjectFromKeywords("教育基础系统讲解")).toBe("教基");
  });

  it("含 [教育综合] -> 教综", () => {
    expect(inferSubjectFromKeywords("教育综合全程特训")).toBe("教综");
  });

  it("含 [人力资源管理] -> 人力资源管理", () => {
    expect(inferSubjectFromKeywords("人力资源管理专项精讲")).toBe("人力资源管理");
  });

  it("含 [市场营销] -> 市场营销", () => {
    expect(inferSubjectFromKeywords("市场营销核心考点")).toBe("市场营销");
  });

  it("含 [行政管理] -> 行政管理", () => {
    expect(inferSubjectFromKeywords("行政管理学精讲")).toBe("行政管理");
  });

  it("含 [政治理论] -> 政治理论", () => {
    expect(inferSubjectFromKeywords("政治理论基础强化")).toBe("政治理论");
  });

  it("含 [铁路常识] -> 铁路常识", () => {
    expect(inferSubjectFromKeywords("铁路常识基础讲解")).toBe("铁路常识");
  });

  it("含 [管理学基本原理] -> 管理学基本原理", () => {
    expect(inferSubjectFromKeywords("管理学基本原理精讲")).toBe("管理学基本原理");
  });

  it("含 [财会] -> 财会", () => {
    expect(inferSubjectFromKeywords("财会核算专项训练")).toBe("财会");
  });

  it("含 [英语] -> 英语", () => {
    expect(inferSubjectFromKeywords("英语四六级备考")).toBe("英语");
  });

  it("含 [金融] -> 金融", () => {
    expect(inferSubjectFromKeywords("金融基础理论")).toBe("金融");
  });

  it("含 [会计] -> 会计", () => {
    expect(inferSubjectFromKeywords("会计基础知识精讲")).toBe("会计");
  });

  it("含 [机械] -> 机械", () => {
    expect(inferSubjectFromKeywords("机械工程原理")).toBe("机械");
  });

  it("含 [计算机] -> 计算机类", () => {
    expect(inferSubjectFromKeywords("计算机基础原理")).toBe("计算机类");
  });

  it("含 [计算机类]（长 keyword）-> 计算机类", () => {
    expect(inferSubjectFromKeywords("计算机类专项训练")).toBe("计算机类");
  });

  it("未命中返回空字符串", () => {
    expect(inferSubjectFromKeywords("数学分析积分微积分")).toBe("");
  });

  it("完全无关内容未命中 -> 空字符串", () => {
    expect(inferSubjectFromKeywords("课程安排总览")).toBe("");
  });
});

// ----------------------------------------------------------------
// 子串冲突测试（最长优先验证，J24）
// ----------------------------------------------------------------

describe("inferSubjectFromKeywords -- 子串冲突（最长优先，J24）", () => {
  it("行测文-言语1（带后缀）-> 命中[行测文-言语]而非[行测]", () => {
    // "行测文-言语"（长度 6）先于"行测"（长度 2），命中即止
    const result = inferSubjectFromKeywords("行测文-言语1");
    expect(result).toBe("行测文-言语");
  });

  it("行测文-判断2（带后缀）-> 命中[行测文-判断]而非[行测]", () => {
    const result = inferSubjectFromKeywords("行测文-判断2");
    expect(result).toBe("行测文-判断");
  });

  it("行测理-数量精讲 -> 命中[行测理-数量]而非[行测]", () => {
    const result = inferSubjectFromKeywords("行测理-数量精讲");
    expect(result).toBe("行测理-数量");
  });

  it("人力资源管理 -> 命中[人力资源管理]（长 6）而非[人力资源]（长 4）", () => {
    const result = inferSubjectFromKeywords("人力资源管理高频题");
    expect(result).toBe("人力资源管理");
  });

  it("管理学基本原理（长 7）-> 不落[管理学]（长 3）", () => {
    const result = inferSubjectFromKeywords("管理学基本原理导论");
    expect(result).toBe("管理学基本原理");
  });

  it("铁路常识精讲 -> 命中[铁路常识]（长 4）而非[铁路]（长 2）", () => {
    const result = inferSubjectFromKeywords("铁路常识精讲");
    expect(result).toBe("铁路常识");
  });

  it("含[常识]但不含铁路 -> 公基-常识（铁路常识之后的裸常识条目）", () => {
    // "铁路常识"（长度 4）先于"常识"（长度 2）；
    // 此课程名不含"铁路常识"，故落到裸"常识"-> 公基-常识
    const result = inferSubjectFromKeywords("常识精讲课");
    expect(result).toBe("公基-常识");
  });

  it("行测粗兜底：课程名只含[行测]（无细分子串）-> 行测", () => {
    // "行测综合讲解"不含"行测文-言语"等细分词，最终落到粗兜底"行测"
    const result = inferSubjectFromKeywords("行测综合讲解");
    expect(result).toBe("行测");
  });

  it("财会优先于会计：含[财会]的课程名 -> 财会", () => {
    // "财会"（序 39）先于"会计"（序 43）登记，稳定排序后仍在前
    const result = inferSubjectFromKeywords("财会核算精讲");
    expect(result).toBe("财会");
  });
});

// ----------------------------------------------------------------
// 危险词不误伤测试
// ----------------------------------------------------------------

describe("inferSubjectFromKeywords -- 危险词不误伤", () => {
  it("[非法] -> 不命中（公基-非法未入映射表）", () => {
    expect(inferSubjectFromKeywords("非法行为与行政处罚")).toBe("");
  });

  it("[经济] -> 不命中（经济未入映射表）", () => {
    expect(inferSubjectFromKeywords("经济学基本原理精讲")).toBe("");
  });

  it("[统计] -> 不命中（统计未入映射表）", () => {
    expect(inferSubjectFromKeywords("统计分析方法讲解")).toBe("");
  });

  it("[审计] -> 不命中（审计未入映射表）", () => {
    expect(inferSubjectFromKeywords("审计基础实务讲解")).toBe("");
  });

  it("[学科] -> 不命中（学科未入映射表）", () => {
    expect(inferSubjectFromKeywords("学科知识专项训练")).toBe("");
  });

  it("裸[资料] -> 不命中（只收资料分析，不收裸资料，Q1）", () => {
    // 映射表收"资料分析"（长度 4），未收裸"资料"
    // 课程名不含"资料分析"，只含裸"资料" -> 未命中
    expect(inferSubjectFromKeywords("各类资料整理与归纳")).toBe("");
  });

  it("含[资料分析] -> 正确命中行测理-资料", () => {
    expect(inferSubjectFromKeywords("行测资料分析技巧课")).toBe("行测理-资料");
  });
});

// ----------------------------------------------------------------
// normalizeSubject -- V7 字面归一化测试
// ----------------------------------------------------------------

describe("normalizeSubject -- V7 字面归一化", () => {
  it("字面已在标准白名单[行测文-言语] -> normalized=true，value=原文", () => {
    const result = normalizeSubject("行测文-言语");
    expect(result.normalized).toBe(true);
    expect(result.value).toBe("行测文-言语");
  });

  it("字面已在标准白名单[申论] -> normalized=true", () => {
    const result = normalizeSubject("申论");
    expect(result.normalized).toBe(true);
    expect(result.value).toBe("申论");
  });

  it("字面带后缀[行测文-言语1] -> 归一化为[行测文-言语]，normalized=true", () => {
    const result = normalizeSubject("行测文-言语1");
    expect(result.normalized).toBe(true);
    expect(result.value).toBe("行测文-言语");
  });

  it("字面[言语理解基础] -> 归一化为[行测文-言语]（命中关键词言语理解）", () => {
    const result = normalizeSubject("言语理解基础");
    expect(result.normalized).toBe(true);
    expect(result.value).toBe("行测文-言语");
  });

  it("字面无法归一化的奇怪科目 -> normalized=false，value=原文（保留）", () => {
    const result = normalizeSubject("数学分析与积分");
    expect(result.normalized).toBe(false);
    expect(result.value).toBe("数学分析与积分");
  });

  it("字面为空字符串 -> 不在白名单且映射未命中 -> normalized=false，value=空", () => {
    // V7 实际不处理空字面（空时走 V6 路径），此为边界测试
    const result = normalizeSubject("");
    expect(result.normalized).toBe(false);
    expect(result.value).toBe("");
  });

  it("字面[公文写作] -> 命中关键词[公文写作] -> 归一化为[公文写作(写作)]", () => {
    const result = normalizeSubject("公文写作");
    expect(result.normalized).toBe(true);
    expect(result.value).toBe("公文写作(写作)");
  });

  it("字面[管理学] -> 命中关键词[管理学] -> 归一化为[管理学基本原理]", () => {
    const result = normalizeSubject("管理学");
    expect(result.normalized).toBe(true);
    expect(result.value).toBe("管理学基本原理");
  });
});
