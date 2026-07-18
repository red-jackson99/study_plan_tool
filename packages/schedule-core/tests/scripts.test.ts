/**
 * 话术生成单测（S/M/X 系列）
 *
 * 铁律 5：话术做逐字精确比对（字符串完全相等，不用 contains）。
 *
 * 覆盖规则：
 *   S1/S2/S3/S4  各类型的课前/课后/督学情况/督学话术库
 *   M1/M2/M3/M4  直播课特殊模式（J1 执行顺序 M2→M3→M1→M4）
 *   X1–X6        跨类型覆盖（J4 优先级：X2>X1、X4>X3）
 *   J8           replay 无课后话术（script 为 replay 定制，status 固定）
 *   J9           live S3"课后30分钟**后**发送"与其他行不同
 *   J11          精讲/专项/理论不参与 T2 顶层，只用于 M 系列
 */

import { describe, it, expect } from "vitest";
import { generateScripts } from "../src/scripts.js";
import {
  matchMSeries,
  matchXSeries,
  S1_TEMPLATES,
  S2_TEMPLATES,
  S3_TEMPLATES,
} from "../src/config.js";

// ================================================================
// 话术模板逐字字符串常量（唯一来源，同步决策表原文）
// ================================================================

// S1 课前话术原文
const S1 = {
  video:
    "你好XX同学，您的课程今日是视频课程，请您及时到中公网校APP进行学习",
  practice:
    "你好xx同学，您今天的任务主要刷题，请及时在中公网校APP中进行刷题或者刷纸质的习题，做完题之后可以分享下刷题记录哦~",
  practice_test:
    "你好xx同学，您今天的任务主要是刷题和模考小考，请您及时到中公网校app中进行学习",
  // replay/live 需要代入占位符，见各自测试
} as const;

// S2 课后话术原文
const S2 = {
  non_live: "你好xx同学，请汇总好今天的学习笔记发在群内哦",
  replay: "", // J8：replay 无课后话术
  // live 需代入 {课程名}
} as const;

// S3 督学情况原文
const S3 = {
  video: "课前30分钟发送-(视频课话术)、课后30分钟发送",
  practice: "课前30分钟发送-(刷题话术)、课后30分钟发送",
  practice_test: "课前30分钟发送-(刷题+小考话术)、课后30分钟发送",
  replay: "课前30分钟发送-(督学话术)、课后30分钟发送",
  live: "课前30分钟发送、课后30分钟后发送", // J9：注意"后发送"
} as const;

// ================================================================
// video 类型
// ================================================================

describe("video 类型话术（S4 恒空，S3 固定）", () => {
  it("S4 督学话术库恒为空字符串", () => {
    const { script } = generateScripts("video", "行测言语精讲", "张三", "9:00-11:30");
    expect(script).toBe("");
  });

  it("S3 督学情况逐字比对（含'视频课话术'、'课后30分钟发送'无'后'）", () => {
    const { status } = generateScripts("video", "行测言语精讲", "张三", "9:00-11:30");
    expect(status).toBe(S3.video);
  });

  // J9：video 的 S3 不含"课后30分钟后发送"（无"后"字），与 live 不同
  it("J9：video S3 是'课后30分钟发送'而非'课后30分钟后发送'", () => {
    const { status } = generateScripts("video", "行测言语精讲", "张三", "9:00-11:30");
    expect(status).not.toContain("课后30分钟后发送");
    expect(status).toContain("课后30分钟发送");
  });
});

// ================================================================
// practice 类型
// ================================================================

describe("practice 类型话术（无 X 覆盖时 S4 空）", () => {
  it("S4 督学话术库为空字符串（无 X 覆盖）", () => {
    const { script } = generateScripts("practice", "5000题申论刷题", "张三", "9:00-11:30");
    expect(script).toBe("");
  });

  it("S3 督学情况逐字比对（含'刷题话术'）", () => {
    const { status } = generateScripts("practice", "5000题申论刷题", "张三", "9:00-11:30");
    expect(status).toBe(S3.practice);
  });
});

// ================================================================
// practice_test 类型
// ================================================================

describe("practice_test 类型话术（无 X 覆盖时 S4 空）", () => {
  it("S4 督学话术库为空字符串（无 X 覆盖）", () => {
    const { script } = generateScripts(
      "practice_test",
      "综合模考复习",
      "张三",
      "9:00-11:30"
    );
    expect(script).toBe("");
  });

  it("S3 督学情况逐字比对（含'刷题+小考话术'）", () => {
    const { status } = generateScripts(
      "practice_test",
      "综合模考复习",
      "张三",
      "9:00-11:30"
    );
    expect(status).toBe(S3.practice_test);
  });
});

// ================================================================
// replay 类型（J8：无课后话术；S4 = 定制课前话术）
// ================================================================

describe("replay 类型话术（J8：无课后话术）", () => {
  const studentName = "袁之格";
  const courseName = "直播回放：精讲回顾第3讲";

  it("S4 督学话术库 = S1 replay 模板代入学员名+课程名（逐字比对）", () => {
    const { script } = generateScripts("replay", courseName, studentName, "9:00-11:30");
    const expected = `你好${studentName}同学，您今天的任务主要是：${courseName}，请及时到中公网校APP进行学习`;
    expect(script).toBe(expected);
  });

  it("S3 督学情况逐字比对（含'督学话术'）", () => {
    const { status } = generateScripts("replay", courseName, studentName, "9:00-11:30");
    expect(status).toBe(S3.replay);
  });

  // J8：replay 课后话术为空（generateScripts 不返回课后话术字段，但 script 不含课后内容）
  it("J8：replay script 不包含课后话术内容（S2 replay 为空）", () => {
    const { script } = generateScripts("replay", courseName, studentName, "9:00-11:30");
    // script 只含课前话术，不含课后"请汇总好今天的学习笔记"
    expect(script).not.toContain("请汇总好今天的学习笔记");
  });

  // S4 逐字：注意 replay 用"APP"（大写，与 live 用 app 不同）
  it("replay S4 用'APP'（大写，与 live 的 app 大小写不同）", () => {
    const { script } = generateScripts("replay", courseName, studentName, "9:00-11:30");
    expect(script).toContain("中公网校APP");
  });
});

// ================================================================
// live 类型 — 无特殊模式
// ================================================================

describe("live 类型话术 — 无特殊模式", () => {
  it("S4 督学话术库为空字符串（无 M 模式）", () => {
    const { script } = generateScripts("live", "申论综合能力提升课", "张三", "9:00-11:30");
    expect(script).toBe("");
  });

  it("S3 督学情况逐字比对（J9：'课后30分钟后发送'，有'后'字）", () => {
    const { status } = generateScripts("live", "申论综合能力提升课", "张三", "9:00-11:30");
    expect(status).toBe(S3.live);
  });

  it("J9：live S3 精确包含'课后30分钟后发送'（有'后'字）", () => {
    const { status } = generateScripts("live", "申论综合能力提升课", "张三", "9:00-11:30");
    expect(status).toContain("课后30分钟后发送");
  });
});

// ================================================================
// ambiguous 类型 — 不生成话术
// ================================================================

describe("ambiguous 类型 — 不生成话术", () => {
  it("script 和 status 均为空字符串", () => {
    const { script, status } = generateScripts(
      "ambiguous",
      "直播精讲+刷题",
      "张三",
      "9:00-11:30"
    );
    expect(script).toBe("");
    expect(status).toBe("");
  });
});

// ================================================================
// M 系列：直播课特殊模式（J1 顺序：M2→M3→M1→M4）
// ================================================================

describe("M 系列：matchMSeries 规则判定（J1 顺序）", () => {
  // M2：(精讲 或 专项) 且 (刷题 或 练习)
  it("M2：精讲+刷题 → status 逐字比对", () => {
    const match = matchMSeries("精讲+刷题专项课");
    expect(match.mode).toBe("M2");
    expect(match.status).toBe("课前30分钟发送、课后30分钟后发送-(刷题话术)");
    expect(match.scriptType).toBe("pre_post");
  });

  it("M2：专项+练习 → mode = M2", () => {
    const match = matchMSeries("专项练习课");
    expect(match.mode).toBe("M2");
  });

  // M3：视频（在 M2 之后检测）
  it("M3：含'视频' → status 逐字比对", () => {
    const match = matchMSeries("视频精讲专项");
    // 注意：视频精讲专项 中含"精讲"+"视频"但没有"刷题/练习"→ 不触发 M2，触发 M3
    expect(match.mode).toBe("M3");
    expect(match.status).toBe("课前30分钟发送、课后30分钟后发送-(视频课话术)");
    expect(match.scriptType).toBe("pre_post");
  });

  // M1：精讲 或 专项 或 理论（在 M3 之后）
  it("M1：精讲（无刷题/练习、无视频）→ status 逐字比对", () => {
    const match = matchMSeries("精讲课-行测言语");
    expect(match.mode).toBe("M1");
    expect(match.status).toBe("课前30分钟发送-(视频课话术)、课后30分钟后发送");
    expect(match.scriptType).toBe("pre_only");
  });

  it("M1：专项 → mode = M1", () => {
    const match = matchMSeries("行测专项突破");
    expect(match.mode).toBe("M1");
  });

  it("M1：理论 → mode = M1", () => {
    const match = matchMSeries("申论理论讲解");
    expect(match.mode).toBe("M1");
  });

  // M4：练习 或 刷题（在 M1 之后）
  it("M4：练习（无精讲/专项/视频）→ status 逐字比对", () => {
    const match = matchMSeries("行测练习题");
    expect(match.mode).toBe("M4");
    expect(match.status).toBe("课前30分钟发送-(刷题话术)、课后30分钟后发送");
    expect(match.scriptType).toBe("pre_only");
  });

  it("M4：刷题（无精讲/专项/视频）→ mode = M4", () => {
    const match = matchMSeries("今日刷题任务");
    expect(match.mode).toBe("M4");
  });

  // 无特殊模式
  it("无跨类型关键词 → mode = null，status = live 默认", () => {
    const match = matchMSeries("申论综合能力课");
    expect(match.mode).toBe(null);
    expect(match.status).toBe(S3.live);
    expect(match.scriptType).toBe("none");
  });

  // J1 顺序验证：M2 在 M3/M1 之前
  it("J1：精讲+刷题 同时满足 M2 和 M1，应命中 M2（M2 优先于 M1）", () => {
    const match = matchMSeries("精讲+刷题专项");
    expect(match.mode).toBe("M2");
  });

  it("J1：视频精讲专项 同时满足 M3 和 M1，应命中 M3（M3 优先于 M1）", () => {
    const match = matchMSeries("视频精讲专项");
    expect(match.mode).toBe("M3");
  });
});

describe("M 系列：generateScripts live 特殊模式端到端", () => {
  const timeslot = "9:00-11:30";
  const studentName = "张三";

  // M2（pre_post）→ script = 课前话术 + \n + 课后话术
  it("M2 端到端：script 含课前+课后，status 逐字比对", () => {
    const cleanName = "直播：精讲+刷题专项课";
    const { script, status } = generateScripts("live", cleanName, studentName, timeslot);

    // status 逐字
    expect(status).toBe("课前30分钟发送、课后30分钟后发送-(刷题话术)");

    // script = S1_live(代入) + \n + S2_live(代入)
    const expectedPre = `你好xx同学，您的${cleanName}将于今天的${timeslot}开始，请您及时到中公网校app中进行学习`;
    const expectedPost = `你好xx同学，${cleanName}已经上完，请汇总好今天的课程笔记发在群内`;
    expect(script).toBe(`${expectedPre}\n${expectedPost}`);
  });

  // M3（pre_post）→ script = 课前+课后
  it("M3 端到端：script 含课前+课后，status 逐字比对", () => {
    const cleanName = "直播：视频精讲专项";
    const { script, status } = generateScripts("live", cleanName, studentName, timeslot);

    expect(status).toBe("课前30分钟发送、课后30分钟后发送-(视频课话术)");

    const expectedPre = `你好xx同学，您的${cleanName}将于今天的${timeslot}开始，请您及时到中公网校app中进行学习`;
    const expectedPost = `你好xx同学，${cleanName}已经上完，请汇总好今天的课程笔记发在群内`;
    expect(script).toBe(`${expectedPre}\n${expectedPost}`);
  });

  // M1（pre_only）→ script = 仅课前话术
  it("M1 端到端：script 仅含课前，status 逐字比对", () => {
    const cleanName = "直播：精讲课-行测言语";
    const { script, status } = generateScripts("live", cleanName, studentName, timeslot);

    expect(status).toBe("课前30分钟发送-(视频课话术)、课后30分钟后发送");

    const expectedPre = `你好xx同学，您的${cleanName}将于今天的${timeslot}开始，请您及时到中公网校app中进行学习`;
    expect(script).toBe(expectedPre);
    // 不含课后内容
    expect(script).not.toContain("已经上完");
  });

  // M4（pre_only）→ script = 仅课前话术
  it("M4 端到端：script 仅含课前，status 逐字比对", () => {
    const cleanName = "直播：行测练习题";
    const { script, status } = generateScripts("live", cleanName, studentName, timeslot);

    expect(status).toBe("课前30分钟发送-(刷题话术)、课后30分钟后发送");

    const expectedPre = `你好xx同学，您的${cleanName}将于今天的${timeslot}开始，请您及时到中公网校app中进行学习`;
    expect(script).toBe(expectedPre);
    expect(script).not.toContain("已经上完");
  });

  // live 无特殊模式
  it("无特殊模式：script 为空，status = live 默认逐字比对", () => {
    const { script, status } = generateScripts(
      "live",
      "申论综合能力课",
      studentName,
      timeslot
    );
    expect(script).toBe("");
    expect(status).toBe(S3.live);
  });
});

// ================================================================
// X 系列：跨类型覆盖（matchXSeries 规则 + generateScripts 端到端）
// ================================================================

describe("X 系列：matchXSeries 规则判定（J4 优先级）", () => {
  // X1：video + KW_PR
  it("X1：video + '刷题' → scriptAs = practice", () => {
    const match = matchXSeries("video", "视频课：5000题刷题计划");
    expect(match.rule).toBe("X1");
    expect(match.scriptAs).toBe("practice");
  });

  // X2：video + 模考（优先于 X1）
  it("X2：video + '模考'+'刷题' → scriptAs = practice_test（X2 > X1）", () => {
    const match = matchXSeries("video", "视频课：模考专项+刷题");
    expect(match.rule).toBe("X2");
    expect(match.scriptAs).toBe("practice_test");
  });

  // X3：practice + 视频/精讲
  it("X3：practice + '精讲' → scriptAs = video", () => {
    const match = matchXSeries("practice", "刷题：视频精讲讲解");
    expect(match.rule).toBe("X3");
    expect(match.scriptAs).toBe("video");
  });

  // X4：practice + 模考（优先于 X3）
  it("X4：practice + '精讲'+'小考' → scriptAs = practice_test（X4 > X3）", () => {
    const match = matchXSeries("practice", "刷题：精讲+小考");
    expect(match.rule).toBe("X4");
    expect(match.scriptAs).toBe("practice_test");
  });

  // X5：practice_test + 视频/精讲
  it("X5：practice_test + '视频精讲' → scriptAs = video", () => {
    const match = matchXSeries("practice_test", "刷题+小考：视频精讲");
    expect(match.rule).toBe("X5");
    expect(match.scriptAs).toBe("video");
  });

  // X6：practice_test + 刷题
  it("X6：practice_test + '刷题' → scriptAs = practice", () => {
    const match = matchXSeries("practice_test", "刷题+小考：刷题专项");
    expect(match.rule).toBe("X6");
    expect(match.scriptAs).toBe("practice");
  });

  // 无覆盖
  it("无 X 覆盖：rule = null，scriptAs = null", () => {
    const match = matchXSeries("video", "视频课：行测言语精讲");
    expect(match.rule).toBe(null);
    expect(match.scriptAs).toBe(null);
  });
});

describe("X 系列：generateScripts 端到端（S4 = 覆盖后的课前话术，类型不变）", () => {
  const studentName = "张三";
  const timeslot = "9:00-11:30";

  // X1：video 课程名含 KW_PR → S4 = practice 课前话术，S3 = video 固定
  it("X1 端到端：video + 5000题刷题 → script = practice S1 原文，status = video S3 原文", () => {
    const { script, status } = generateScripts(
      "video",
      "视频课：5000题刷题计划",
      studentName,
      timeslot
    );
    expect(script).toBe(S1.practice);
    expect(status).toBe(S3.video);
  });

  // X2：video + 模考 → S4 = practice_test 课前话术
  it("X2 端到端：video + 模考+刷题 → script = practice_test S1 原文", () => {
    const { script, status } = generateScripts(
      "video",
      "视频课：模考专项+刷题",
      studentName,
      timeslot
    );
    expect(script).toBe(S1.practice_test);
    expect(status).toBe(S3.video);
  });

  // X3：practice + 精讲 → S4 = video 课前话术
  it("X3 端到端：practice + 视频精讲 → script = video S1 原文", () => {
    const { script, status } = generateScripts(
      "practice",
      "刷题：视频精讲讲解",
      studentName,
      timeslot
    );
    expect(script).toBe(S1.video);
    expect(status).toBe(S3.practice);
  });

  // X4：practice + 小考 → S4 = practice_test 课前话术
  it("X4 端到端：practice + 精讲+小考 → script = practice_test S1 原文（X4 > X3）", () => {
    const { script, status } = generateScripts(
      "practice",
      "刷题：精讲+小考",
      studentName,
      timeslot
    );
    expect(script).toBe(S1.practice_test);
    expect(status).toBe(S3.practice);
  });

  // X5：practice_test + 视频精讲 → S4 = video 课前话术
  it("X5 端到端：practice_test + 视频精讲 → script = video S1 原文", () => {
    const { script, status } = generateScripts(
      "practice_test",
      "刷题+小考：视频精讲",
      studentName,
      timeslot
    );
    expect(script).toBe(S1.video);
    expect(status).toBe(S3.practice_test);
  });

  // X6：practice_test + 刷题 → S4 = practice 课前话术
  it("X6 端到端：practice_test + 刷题专项 → script = practice S1 原文", () => {
    const { script, status } = generateScripts(
      "practice_test",
      "刷题+小考：刷题专项",
      studentName,
      timeslot
    );
    expect(script).toBe(S1.practice);
    expect(status).toBe(S3.practice_test);
  });
});

// ================================================================
// 话术逐字精确比对：关键大小写/标点/「哦~」
// ================================================================

describe("话术逐字比对：关键细节（大小写/标点/哦~/APP vs app）", () => {
  it("video S1：'XX'大写、'APP'大写", () => {
    const { script } = generateScripts("video", "行测言语精讲", "张三", "9:00-11:30");
    // video 无 X 覆盖时 script 为空，改用 S1_TEMPLATES 直接验证模板
    // 此测试通过 X3（practice + 精讲）覆盖 → video 话术
    const { script: s } = generateScripts("practice", "刷题：视频精讲", "张三", "9:00-11:30");
    expect(s).toContain("XX同学");
    expect(s).toContain("APP");
  });

  it("practice S1：'xx'小写、'APP'大写、含'哦~'", () => {
    // 通过 X1 覆盖触发 practice 话术
    const { script } = generateScripts("video", "视频课：5000题", "张三", "9:00-11:30");
    expect(script).toContain("xx同学");
    expect(script).toContain("中公网校APP");
    expect(script).toContain("哦~");
  });

  it("practice_test S1：'xx'小写、'app'小写（与 practice 不同）", () => {
    // 通过 X2 覆盖触发 practice_test 话术
    const { script } = generateScripts("video", "视频课：模考专项", "张三", "9:00-11:30");
    expect(script).toContain("xx同学");
    expect(script).toContain("中公网校app");
    expect(script).not.toContain("中公网校APP");
  });

  it("live S1：'xx'小写、'app'小写、含'{课程名}'和'{时间段}'已替换", () => {
    const cleanName = "直播：行测精讲";
    const timeslot = "14:00-16:30";
    const { script } = generateScripts("live", cleanName, "李四", timeslot);
    // live 无 M 模式时 script 为空；用 M1 触发（含精讲，无刷题/视频）
    const { script: s } = generateScripts("live", "直播：精讲课", "李四", timeslot);
    // M1 pre_only → script = S1_live 代入
    expect(s).toContain("xx同学");
    expect(s).toContain("中公网校app");
    expect(s).toContain("精讲课");
    expect(s).toContain(timeslot);
    expect(s).not.toContain("{课程名}");
    expect(s).not.toContain("{时间段}");
  });

  it("replay S1：'{学员名}'替换为实际学员名", () => {
    const { script } = generateScripts(
      "replay",
      "直播回放：精讲回顾",
      "王五",
      "9:00-11:30"
    );
    expect(script).toContain("王五");
    expect(script).not.toContain("{学员名}");
    expect(script).not.toContain("{课程名}");
  });

  it("J9 逐字验证：live S3 精确文本（'课后30分钟后发送'）", () => {
    const { status } = generateScripts("live", "普通直播课", "张三", "9:00-11:30");
    // 含"直播"但无精讲/专项/理论/刷题/视频，无 M 模式
    expect(status).toBe("课前30分钟发送、课后30分钟后发送");
  });

  it("S1 video 完整逐字（通过 X3 practice+精讲 触发）", () => {
    const { script } = generateScripts("practice", "刷题：视频精讲讲解", "张三", "9:00-11:30");
    expect(script).toBe(
      "你好XX同学，您的课程今日是视频课程，请您及时到中公网校APP进行学习"
    );
  });

  it("S1 practice 完整逐字（通过 X1 video+5000题 触发）", () => {
    const { script } = generateScripts("video", "视频课：5000题刷题计划", "张三", "9:00-11:30");
    expect(script).toBe(
      "你好xx同学，您今天的任务主要刷题，请及时在中公网校APP中进行刷题或者刷纸质的习题，做完题之后可以分享下刷题记录哦~"
    );
  });

  it("S1 practice_test 完整逐字（通过 X2 video+模考 触发）", () => {
    const { script } = generateScripts("video", "视频课：模考专项+刷题", "张三", "9:00-11:30");
    expect(script).toBe(
      "你好xx同学，您今天的任务主要是刷题和模考小考，请您及时到中公网校app中进行学习"
    );
  });
});

// ================================================================
// S3 督学情况各类型完整逐字比对
// ================================================================

describe("S3 督学情况各类型完整逐字比对", () => {
  it("video S3 完整文本", () => {
    const { status } = generateScripts("video", "行测精讲", "张三", "9:00-11:30");
    expect(status).toBe("课前30分钟发送-(视频课话术)、课后30分钟发送");
  });

  it("practice S3 完整文本", () => {
    const { status } = generateScripts("practice", "5000题刷题", "张三", "9:00-11:30");
    expect(status).toBe("课前30分钟发送-(刷题话术)、课后30分钟发送");
  });

  it("practice_test S3 完整文本", () => {
    const { status } = generateScripts("practice_test", "综合模考", "张三", "9:00-11:30");
    expect(status).toBe("课前30分钟发送-(刷题+小考话术)、课后30分钟发送");
  });

  it("replay S3 完整文本", () => {
    const { status } = generateScripts("replay", "直播回放精讲", "张三", "9:00-11:30");
    expect(status).toBe("课前30分钟发送-(督学话术)、课后30分钟发送");
  });

  it("live 无 M 模式 S3 完整文本（J9：'后发送'）", () => {
    const { status } = generateScripts("live", "普通申论课", "张三", "9:00-11:30");
    expect(status).toBe("课前30分钟发送、课后30分钟后发送");
  });

  it("live M1 S3 完整文本（'课前发送-(视频课话术)、课后30分钟后发送'）", () => {
    const { status } = generateScripts("live", "直播：精讲课-行测", "张三", "9:00-11:30");
    expect(status).toBe("课前30分钟发送-(视频课话术)、课后30分钟后发送");
  });

  it("live M2 S3 完整文本（'课前发送、课后30分钟后发送-(刷题话术)'）", () => {
    const { status } = generateScripts("live", "直播：精讲+刷题专项课", "张三", "9:00-11:30");
    expect(status).toBe("课前30分钟发送、课后30分钟后发送-(刷题话术)");
  });

  it("live M3 S3 完整文本（'课前发送、课后30分钟后发送-(视频课话术)'）", () => {
    const { status } = generateScripts("live", "直播：视频精讲专项", "张三", "9:00-11:30");
    expect(status).toBe("课前30分钟发送、课后30分钟后发送-(视频课话术)");
  });

  it("live M4 S3 完整文本（'课前发送-(刷题话术)、课后30分钟后发送'）", () => {
    const { status } = generateScripts("live", "直播：行测练习题", "张三", "9:00-11:30");
    expect(status).toBe("课前30分钟发送-(刷题话术)、课后30分钟后发送");
  });
});

// ================================================================
// GAP-2 + GAP-5：话术模板常量直接断言（防止改模板时测试静默通过）
// 铁律 5：话术逐字照抄 v1 原文，含标点/全半角/APP 与 app/XX 与 xx/「哦~」
// ================================================================

describe("GAP-2/GAP-5: 话术模板原始常量逐字直接断言（S1/S2/S3 全量）", () => {
  // S1 模板原始文本
  describe("S1_TEMPLATES 原始文本（J5 逐字照抄）", () => {
    it("S1 video：XX大写、APP大写", () => {
      expect(S1_TEMPLATES.video).toBe(
        "你好XX同学，您的课程今日是视频课程，请您及时到中公网校APP进行学习"
      );
    });

    it("S1 practice：xx小写、APP大写、哦~", () => {
      expect(S1_TEMPLATES.practice).toBe(
        "你好xx同学，您今天的任务主要刷题，请及时在中公网校APP中进行刷题或者刷纸质的习题，做完题之后可以分享下刷题记录哦~"
      );
    });

    it("S1 practice_test：xx小写、app小写（与 practice 不同）", () => {
      expect(S1_TEMPLATES.practice_test).toBe(
        "你好xx同学，您今天的任务主要是刷题和模考小考，请您及时到中公网校app中进行学习"
      );
    });

    // GAP-2 核心：S1 replay 模板直接断言（防止改模板后测试静默通过）
    it("GAP-2: S1 replay 模板原始文本逐字精确（APP大写、全角冒号、{学员名}/{课程名}占位）", () => {
      expect(S1_TEMPLATES.replay).toBe(
        "你好{学员名}同学，您今天的任务主要是：{课程名}，请及时到中公网校APP进行学习"
      );
    });

    it("S1 live：xx小写、app小写、{课程名}/{时间段}占位", () => {
      expect(S1_TEMPLATES.live).toBe(
        "你好xx同学，您的{课程名}将于今天的{时间段}开始，请您及时到中公网校app中进行学习"
      );
    });
  });

  // S2 模板原始文本
  describe("S2_TEMPLATES 原始文本", () => {
    it("S2 video：xx小写（三类共用同一文本）", () => {
      expect(S2_TEMPLATES.video).toBe(
        "你好xx同学，请汇总好今天的学习笔记发在群内哦"
      );
    });

    it("S2 practice：与 video 完全相同", () => {
      expect(S2_TEMPLATES.practice).toBe(S2_TEMPLATES.video);
    });

    it("S2 practice_test：与 video 完全相同", () => {
      expect(S2_TEMPLATES.practice_test).toBe(S2_TEMPLATES.video);
    });

    it("J8: S2 replay 为空字符串（无课后话术）", () => {
      expect(S2_TEMPLATES.replay).toBe("");
    });

    it("S2 live：xx小写、{课程名}占位", () => {
      expect(S2_TEMPLATES.live).toBe(
        "你好xx同学，{课程名}已经上完，请汇总好今天的课程笔记发在群内"
      );
    });
  });

  // S3 模板原始文本
  describe("S3_TEMPLATES 原始文本（J9：live 含'后'字）", () => {
    it("S3 video：无'后'字，'课后30分钟发送'", () => {
      expect(S3_TEMPLATES.video).toBe(
        "课前30分钟发送-(视频课话术)、课后30分钟发送"
      );
    });

    it("S3 practice：无'后'字", () => {
      expect(S3_TEMPLATES.practice).toBe(
        "课前30分钟发送-(刷题话术)、课后30分钟发送"
      );
    });

    it("S3 practice_test：无'后'字", () => {
      expect(S3_TEMPLATES.practice_test).toBe(
        "课前30分钟发送-(刷题+小考话术)、课后30分钟发送"
      );
    });

    it("S3 replay：无'后'字", () => {
      expect(S3_TEMPLATES.replay).toBe(
        "课前30分钟发送-(督学话术)、课后30分钟发送"
      );
    });

    it("J9: S3 live：有'后'字（'课后30分钟后发送'），与其他类型不同", () => {
      expect(S3_TEMPLATES.live).toBe(
        "课前30分钟发送、课后30分钟后发送"
      );
      // 显式验证 live 包含"后"而其他类型不含
      expect(S3_TEMPLATES.live).toContain("课后30分钟后发送");
      expect(S3_TEMPLATES.video).not.toContain("课后30分钟后发送");
    });
  });
});
