/**
 * 课程类型识别单测（T 系列）
 *
 * 覆盖规则：
 *   T1.1–T1.5  显式前缀（全/半角冒号）
 *   T2.1       含"直播回放"
 *   T2.2       三组关键词统计（KW_LIVE/KW_PT/KW_PR）
 *   T2.3       多类型命中 → ambiguous
 *   T2.4       单类型命中 → 该类型
 *   T2.5       无命中 → video（默认）
 *   J6         「考」带书名号精确匹配，不匹配普通"考"字
 *   J11        KW_LIVE 仅含"直播"；精讲/专项/理论不参与 T2 顶层分类
 *   J13        旧格式【直播课程】含"直播"→ live（正确业务行为，不排除）
 *   J14        多行课程名只看第一行
 */

import { describe, it, expect } from "vitest";
import { classify } from "../src/classifier.js";

// ================================================================
// T1 显式前缀
// ================================================================

describe("T1 显式前缀（命中即定型，长前缀优先）", () => {
  // T1.1
  it("T1.1 全角冒号：直播回放：→ replay", () => {
    expect(classify("直播回放：精讲回顾第3讲")).toBe("replay");
  });

  it("T1.1 半角冒号：直播回放:→ replay", () => {
    expect(classify("直播回放:精讲回顾第3讲")).toBe("replay");
  });

  // T1.2
  it("T1.2 全角冒号：刷题+小考：→ practice_test", () => {
    expect(classify("刷题+小考：综合模考")).toBe("practice_test");
  });

  it("T1.2 半角冒号：刷题+小考:→ practice_test", () => {
    expect(classify("刷题+小考:综合模考")).toBe("practice_test");
  });

  // T1.3
  it("T1.3 全角冒号：直播：→ live（短于直播回放，不被 T1.1 拦截）", () => {
    expect(classify("直播：精讲课行测言语")).toBe("live");
  });

  it("T1.3 半角冒号：直播:→ live", () => {
    expect(classify("直播:精讲课行测言语")).toBe("live");
  });

  // T1.4
  it("T1.4 全角冒号：视频课：→ video", () => {
    expect(classify("视频课：行测语言精讲")).toBe("video");
  });

  it("T1.4 半角冒号：视频课:→ video", () => {
    expect(classify("视频课:行测语言精讲")).toBe("video");
  });

  // T1.5
  it("T1.5 全角冒号：刷题：→ practice", () => {
    expect(classify("刷题：5000题申论")).toBe("practice");
  });

  it("T1.5 半角冒号：刷题:→ practice", () => {
    expect(classify("刷题:5000题申论")).toBe("practice");
  });

  // 长前缀优先（直播回放 > 直播）
  it("T1 长前缀优先：直播回放：不被 直播：覆盖", () => {
    expect(classify("直播回放：小考讲解")).toBe("replay");
  });

  // 前缀不剥离（J3）：前缀本身不影响类型判断，课程名保留原样
  it("J3：显式前缀不从课程名称列剥离（classify 不负责剥离）", () => {
    // classify 只返回类型，不修改输入
    const type = classify("直播：精讲课");
    expect(type).toBe("live");
  });
});

// ================================================================
// T2.1 直播回放（无显式前缀）
// ================================================================

describe("T2.1 含'直播回放'（无显式前缀）→ replay", () => {
  it("中部含直播回放", () => {
    expect(classify("今日安排直播回放精讲")).toBe("replay");
  });

  it("开头含直播回放（非前缀格式）", () => {
    expect(classify("直播回放精讲第一讲")).toBe("replay");
  });
});

// ================================================================
// T2.2–T2.5 关键词自动分类
// ================================================================

describe("T2.4 单类型命中 → 该类型", () => {
  // KW_LIVE 命中 → live
  it("含'直播' → live（J11：KW_LIVE 仅含直播）", () => {
    expect(classify("行测直播课精讲")).toBe("live");
  });

  // KW_PT 命中 → practice_test
  it("含'模考' → practice_test", () => {
    expect(classify("申论模考题讲解")).toBe("practice_test");
  });

  it("含'小考' → practice_test", () => {
    expect(classify("行测小考专项")).toBe("practice_test");
  });

  it("含'强度检测' → practice_test", () => {
    expect(classify("周末强度检测")).toBe("practice_test");
  });

  it("J6：含「考」（带全角书名号）→ practice_test", () => {
    expect(classify("「考」专项训练")).toBe("practice_test");
  });

  // KW_PR 命中 → practice
  it("含'习题' → practice", () => {
    expect(classify("行测习题精练")).toBe("practice");
  });

  it("含'刷题' → practice", () => {
    expect(classify("今天任务刷题")).toBe("practice");
  });

  it("含'题】' → practice（题库中的题】）", () => {
    expect(classify("真题】精选复习")).toBe("practice");
  });

  it("含'题/天' → practice", () => {
    expect(classify("每天100题/天计划")).toBe("practice");
  });

  it("含'5000题' → practice", () => {
    expect(classify("中公5000题行测")).toBe("practice");
  });

  it("含'题库' → practice", () => {
    expect(classify("题库系统刷题")).toBe("practice");
  });
});

describe("T2.5 命中 0 → video（默认）", () => {
  it("纯内容，无任何分类关键词 → video", () => {
    expect(classify("行测言语理解精讲")).toBe("video");
  });

  it("空字符串 → video", () => {
    expect(classify("")).toBe("video");
  });

  it("【直播课程】【题型精析】（旧格式课程名，无类型关键词后）→ video", () => {
    // cleanName 是剥离新格式标记后的内容；旧格式 cleanName = rawName
    // 【直播课程】含"直播"，触发 KW_LIVE → live（J13 验证）
    expect(classify("【直播课程】【题型精析】")).toBe("live");
  });
});

// ================================================================
// T2.3 多类型命中 → ambiguous
// ================================================================

describe("T2.3 多类型命中 → ambiguous（对应 synthetic-04 fixture）", () => {
  it("KW_LIVE(直播) + KW_PR(刷题) → ambiguous", () => {
    expect(classify("直播精讲+刷题专项")).toBe("ambiguous");
  });

  it("KW_PT(小考/模拟) + KW_PR(习题/刷题) → ambiguous", () => {
    expect(classify("小考模拟+习题刷题")).toBe("ambiguous");
  });

  it("KW_PT(强度检测) + KW_PR(习题) → ambiguous", () => {
    expect(classify("强度检测习题精练")).toBe("ambiguous");
  });

  it("J6：KW_PT(「考」带括号) + KW_PR(刷题) → ambiguous", () => {
    expect(classify("「考」刷题合集")).toBe("ambiguous");
  });

  it("KW_LIVE(直播) + KW_PT(小考) → ambiguous", () => {
    expect(classify("直播小考讲解")).toBe("ambiguous");
  });

  it("KW_LIVE + KW_PT + KW_PR 三组同中 → ambiguous", () => {
    expect(classify("直播小考刷题")).toBe("ambiguous");
  });
});

// ================================================================
// J6：「考」精确匹配（不匹配普通"考"字）
// ================================================================

describe("J6：「考」仅匹配带全角书名号原样", () => {
  it("普通'考'字不触发 KW_PT", () => {
    // "考研"不含「考」，不应触发 practice_test
    expect(classify("考研真题复习")).toBe("video");
  });

  it("'模考'包含'考'但靠 KW_PT 中的'模考'触发，不是「考」规则", () => {
    expect(classify("模考备考")).toBe("practice_test");
  });

  it("「考」带全角书名号精确匹配 → practice_test", () => {
    expect(classify("「考」题精析")).toBe("practice_test");
  });
});

// ================================================================
// J11：精讲/专项/理论不参与 T2 顶层分类
// ================================================================

describe("J11：精讲/专项/理论只用于 M 系列子判定，不参与 T2 顶层分类", () => {
  it("含'精讲'但无 KW_LIVE/KW_PT/KW_PR → video（默认）", () => {
    expect(classify("行测言语精讲")).toBe("video");
  });

  it("含'专项'但无 KW_LIVE/KW_PT/KW_PR → video（默认）", () => {
    expect(classify("申论专项训练")).toBe("video");
  });

  it("含'理论'但无 KW_LIVE/KW_PT/KW_PR → video（默认）", () => {
    expect(classify("行测数量关系理论讲解")).toBe("video");
  });

  it("含'精讲'+'直播' → live（直播进入 KW_LIVE，精讲不进入顶层分类）", () => {
    expect(classify("直播精讲行测")).toBe("live");
  });
});

// ================================================================
// J13：旧格式【直播课程】含"直播"→ live（正确业务行为）
// ================================================================

describe("J13：【直播课程】含'直播'子串 → live（正确业务行为，不排除）", () => {
  it("【直播课程】单独作为 cleanName → live", () => {
    expect(classify("【直播课程】")).toBe("live");
  });

  it("【直播课程】【题型精析】旧格式 cleanName → live", () => {
    expect(classify("【直播课程】【题型精析】-「学」")).toBe("live");
  });
});

// ================================================================
// J14：只看第一行（\n 之前）
// ================================================================

describe("J14：多行课程名只看第一行（\\n 之前）", () => {
  it("首行为【直播课程】，次行含'模考'→ live（次行模考不触发）", () => {
    expect(classify("【直播课程】\n-模考卷行测")).toBe("live");
  });

  it("首行无关键词，次行含'直播'→ video（只看首行）", () => {
    expect(classify("行测言语精析\n直播回放讲解")).toBe("video");
  });

  it("首行含'直播回放：'前缀（T1.1），次行含'刷题' → replay（前缀优先）", () => {
    expect(classify("直播回放：精讲回顾\n刷题任务")).toBe("replay");
  });
});

// ================================================================
// 真实 fixture 课程名验证（synthetic-04 ambiguous 样例）
// ================================================================

describe("真实课程名样本（对应 QA fixtures 中的典型值）", () => {
  // synthetic-04 期望全部 ambiguous
  const ambiguousCases = [
    "直播精讲+刷题专项",
    "小考模拟+习题刷题",
    "强度检测习题精练",
    "「考」刷题合集",
    "直播小考讲解",
  ];
  for (const name of ambiguousCases) {
    it(`ambiguous: "${name}"`, () => {
      expect(classify(name)).toBe("ambiguous");
    });
  }

  // synthetic-05 期望 live（显式前缀）
  it("T1.3 live: '直播：精讲+刷题专项课'（显式前缀定型，不再检测冲突）", () => {
    expect(classify("直播：精讲+刷题专项课")).toBe("live");
  });

  it("T1.3 live: '直播：视频精讲专项'", () => {
    expect(classify("直播：视频精讲专项")).toBe("live");
  });

  it("T1.3 live: '直播：精讲课-行测言语'", () => {
    expect(classify("直播：精讲课-行测言语")).toBe("live");
  });

  it("T1.3 live: '直播：行测练习题'", () => {
    expect(classify("直播：行测练习题")).toBe("live");
  });

  // synthetic-06 期望 video/practice/practice_test（显式前缀）
  it("T1.4 video: '视频课：5000题刷题计划'（显式前缀定型为 video，不变）", () => {
    expect(classify("视频课：5000题刷题计划")).toBe("video");
  });

  it("T1.4 video: '视频课：模考专项+刷题'（显式前缀定型为 video，不变）", () => {
    expect(classify("视频课：模考专项+刷题")).toBe("video");
  });

  it("T1.5 practice: '刷题：视频精讲讲解'（显式前缀定型为 practice，不变）", () => {
    expect(classify("刷题：视频精讲讲解")).toBe("practice");
  });

  it("T1.5 practice: '刷题：精讲+小考'（显式前缀定型为 practice，不变）", () => {
    expect(classify("刷题：精讲+小考")).toBe("practice");
  });

  it("T1.2 practice_test: '刷题+小考：视频精讲'", () => {
    expect(classify("刷题+小考：视频精讲")).toBe("practice_test");
  });

  it("T1.2 practice_test: '刷题+小考：刷题专项'", () => {
    expect(classify("刷题+小考：刷题专项")).toBe("practice_test");
  });
});

// ================================================================
// GAP-7：T2.3 两个缺失的 ambiguous 组合（来自 synthetic-10）
// ================================================================

describe("GAP-7: T2.3 补充两个 ambiguous 组合（KW_PR 子词条在多命中路径）", () => {
  it("GAP-7-1: KW_PT(模考) + KW_PR(题】) → ambiguous（验证'题】'在 T2.3 路径命中）", () => {
    // "行测模考题】精练" 含"模考"(KW_PT) 和"题】"(KW_PR)，双组命中 → ambiguous
    expect(classify("行测模考题】精练")).toBe("ambiguous");
  });

  it("GAP-7-2: KW_PT(小考) + KW_PR(题/天) → ambiguous（验证'题/天'在 T2.3 路径命中）", () => {
    // "小考100题/天训练" 含"小考"(KW_PT) 和"题/天"(KW_PR)，双组命中 → ambiguous
    expect(classify("小考100题/天训练")).toBe("ambiguous");
  });
});

// ================================================================
// GAP-6：synthetic-09/10/11/12 expected.json 数据驱动消费
// ================================================================

describe("GAP-6: synthetic-09 — T1 优先级完整验证（T1 命中则不进 T2）", () => {
  // 所有场景均由 synthetic-09-t1-priority.expected.json 驱动
  const cases: Array<{ rawName: string; type: string; note: string }> = [
    {
      rawName: "直播回放：行测精讲+刷题合集",
      type: "replay",
      note: "T1.1 显式前缀，虽含刷题/精讲不进 T2",
    },
    {
      rawName: "刷题+小考：直播精讲专项",
      type: "practice_test",
      note: "T1.2 显式前缀，虽含直播(KW_LIVE)不进 T2",
    },
    {
      rawName: "直播：模考小考习题刷题",
      type: "live",
      note: "T1.3 显式前缀，若走 T2 则 ambiguous，T1 阻止",
    },
    {
      rawName: "视频课：5000题刷题+模考",
      type: "video",
      note: "T1.4 显式前缀，T2 不触发",
    },
    {
      rawName: "刷题：直播精讲+模考专项",
      type: "practice",
      note: "T1.5 显式前缀，T2 不触发",
    },
  ];
  for (const c of cases) {
    it(`T1 > T2: "${c.rawName}" → ${c.type}（${c.note}）`, () => {
      expect(classify(c.rawName)).toBe(c.type);
    });
  }
});

describe("GAP-6: synthetic-10 — T2.3 ambiguous 组合完整验证", () => {
  const cases: Array<{ rawName: string; reason: string }> = [
    { rawName: "行测模考题】刷题精练", reason: "KW_PT(模考) + KW_PR(题】、刷题)" },
    { rawName: "小考前100题/天训练", reason: "KW_PT(小考) + KW_PR(题/天)" },
    { rawName: "5000题强度检测计划", reason: "KW_PT(强度检测) + KW_PR(5000题)" },
    { rawName: "直播模考刷题综合训练", reason: "三组全命中" },
    { rawName: "「考」题库专项训练", reason: "KW_PT(「考」) + KW_PR(题库)" },
    { rawName: "直播习题训练课", reason: "KW_LIVE(直播) + KW_PR(习题)" },
  ];
  for (const c of cases) {
    it(`T2.3 ambiguous: "${c.rawName}"（${c.reason}）`, () => {
      expect(classify(c.rawName)).toBe("ambiguous");
    });
  }
});

describe("GAP-6: synthetic-11 — J6「考」反例补全（备考/考试不命中）", () => {
  it("J6 反例：考研（普通考字）→ video", () => {
    expect(classify("考研专项行测基础课")).toBe("video");
  });
  it("J6 反例：备考（普通考字）→ video", () => {
    expect(classify("备考行测冲刺资料课")).toBe("video");
  });
  it("J6 反例：考试（普通考字）→ video", () => {
    expect(classify("考试技巧行测精华课")).toBe("video");
  });
  it("J6 正例：行测「考」模拟专项 → practice_test（「考」带括号命中 KW_PT）", () => {
    expect(classify("行测「考」模拟专项")).toBe("practice_test");
  });
  it("J6 正例：「考」刷题题库训练 → ambiguous（「考」KW_PT + 刷题/题库 KW_PR）", () => {
    expect(classify("「考」刷题题库训练")).toBe("ambiguous");
  });
});

describe("GAP-6: synthetic-12 — M5 弃用 + J1 顺序深度验证（通过 classify 入口）", () => {
  // M5 弃用：live 含刷题/练习 → M4 命中（classify 只负责类型，M5 弃用体现在 M 系列中）
  // 这些课程名带 T1.3 前缀，classify 结果为 live（M 系列由 scripts 处理）
  it("synthetic-12 M5弃用：'直播：刷题训练课' → live（T1.3 定型）", () => {
    expect(classify("直播：刷题训练课")).toBe("live");
  });
  it("synthetic-12 M5弃用：'直播：练习专项课' → live（T1.3 定型）", () => {
    expect(classify("直播：练习专项课")).toBe("live");
  });
  it("synthetic-12 J1顺序：'直播：专项+练习精讲课' → live（T1.3 定型，M2 > M1 体现在 scripts）", () => {
    expect(classify("直播：专项+练习精讲课")).toBe("live");
  });
  it("synthetic-12 J1顺序：'直播：精讲视频回顾课' → live（T1.3 定型，M3 > M1 体现在 scripts）", () => {
    expect(classify("直播：精讲视频回顾课")).toBe("live");
  });
});
