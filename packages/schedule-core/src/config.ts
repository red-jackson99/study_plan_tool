/**
 * 关键词表与配置常量
 *
 * 本文件是 parser 与 classifier/scripts（M2）的共同依据。
 * 规则修改必须先更新 docs/v2/课表工具-规则决策表.md，再同步此文件。
 *
 * M1 阶段：parser 需要的配置——课程标签白名单、特征关键词、跳过关键词、
 *           时间段字符串、Sheet 选择策略常量。
 * M2 阶段再补：classifier 关键词组（KW_LIVE/KW_PT/KW_PR）、话术模板、
 *               特殊模式判定（M 系列）、跨类型覆盖（X 系列）。
 */

// ----------------------------------------------------------------
// 课程类型中文名映射（T3 / 规则决策表 T3）
// 规则单一来源：UI 不内联类型字面量，统一查此表
// ----------------------------------------------------------------

import type { CourseType } from "./types.js";

/**
 * 课程类型 → 中文显示名（T3）
 * UI 层直接查此表，不硬编码字符串
 */
export const COURSE_TYPE_LABELS: Record<CourseType, string> = {
  video:          "视频课",
  live:           "直播课",
  replay:         "直播回放",
  practice:       "刷题",
  practice_test:  "刷题+小考",
  ambiguous:      "未识别",
} as const;

// ----------------------------------------------------------------
// Sheet 选择策略（P1 / D4）
// ----------------------------------------------------------------

/** Sheet 选择策略：固定取第一个 Sheet，为空时顺延 */
export const SHEET_STRATEGY = {
  /** 固定取第一个 Sheet */
  FIXED_FIRST: "fixed_first",
} as const;

// ----------------------------------------------------------------
// 时间段字符串（P2）
// 顺序决定导出行的时间段优先级，不可随意调整
// ----------------------------------------------------------------

/** 三个标准时间段（字符串原样，用于 A 列内容匹配） */
export const TIMESLOTS: readonly string[] = [
  "9:00-11:30",
  "14:00-16:30",
  "19:00-21:30",
] as const;

/** 从 A 列字符串快速判断是否为时间段行 */
export function isTimeslotCell(value: string): boolean {
  return TIMESLOTS.includes(value.trim());
}

// ----------------------------------------------------------------
// 跳过关键词（P3 / D6）
// 纯内容关键词识别，不做底色识别
// ----------------------------------------------------------------

/**
 * 单元格跳过关键词列表（P3）
 * 匹配规则：单元格文本 trim 后完全等于列表中某项，或包含某项（见 shouldSkipCell）
 */
export const SKIP_KEYWORDS: readonly string[] = [
  "休息",
  "不安排",
  "知识点巩固",
] as const;

/**
 * 判断单元格是否应跳过（P3）
 * - 空值跳过
 * - 文本等于或包含跳过关键词
 */
export function shouldSkipCell(value: string | null | undefined): boolean {
  if (value == null) return true;
  const text = value.trim();
  if (text === "") return true;
  return SKIP_KEYWORDS.some((kw) => text.includes(kw));
}

// ----------------------------------------------------------------
// 课程标签白名单（V1 / D9）
// 新格式判定第一重排除：第 1 个【】内容若命中白名单，则按旧格式处理
// ----------------------------------------------------------------

/**
 * 课程标签白名单（v1 沿用的 5 个固定标签，不可修改）
 * 规则：若第 1 个【】的内容完全等于白名单中某项，则整个单元格按旧格式处理。
 */
export const COURSE_LABEL_WHITELIST: readonly string[] = [
  "直播回放",
  "直播课程",
  "视频课",
  "刷题",
  "刷题+小考",
] as const;

// ----------------------------------------------------------------
// 课程特征关键词（V1 / D9）
// 新格式判定第二重排除：第 1 个【】内容若含特征关键词，则按旧格式处理
// ----------------------------------------------------------------

/**
 * 课程特征关键词（config 可配）
 * 规则：若第 1 个【】的内容包含以下任意关键词，则整个单元格按旧格式处理。
 *
 * 设计意图：防止 `【阶段模考】-「测」` 类单【】起头单元格被误判为新格式——
 * "阶段模考"含"模考"特征词，触发旧格式路径。
 */
export const COURSE_FEATURE_KEYWORDS: readonly string[] = [
  "模考",
  "小考",
  "精析",
  "精讲",
  "直播",
  "视频",
  "刷题",
  "回放",
  "专项",
  "理论",
  "练习",
  "阶段",
] as const;

// ----------------------------------------------------------------
// A 列定位关键词（P2 / D5）
// 用于 5 行组定位
// ----------------------------------------------------------------

/** A 列值为此文本时，该行为"组首行"（日期所在行） */
export const A_COL_DATE_MARKER = "日期";

/** A 列值为此文本时，该行为"星期行" */
export const A_COL_WEEK_MARKER = "时间";

// ----------------------------------------------------------------
// 星期文本映射（B–H 列对应星期一～日）
// ----------------------------------------------------------------

/** 列索引（0-based，B 列=1）到星期文本的映射 */
export const WEEKDAY_MAP: Record<number, string> = {
  1: "周一",
  2: "周二",
  3: "周三",
  4: "周四",
  5: "周五",
  6: "周六",
  7: "周日",
};

// ----------------------------------------------------------------
// T2 类型识别关键词组（T2.2 / J11）
// 规则依据：docs/v2/课表工具-规则决策表.md T2.2
// J11：KW_LIVE 仅含"直播"；精讲/专项/理论只用于 M 系列子判定，不参与 T2 顶层分类
// ----------------------------------------------------------------

/** KW_LIVE：直播类关键词（T2.2，J11：仅含"直播"） */
export const KW_LIVE: readonly string[] = ["直播"] as const;

/**
 * KW_PT：刷题+小考类关键词（T2.2）
 * 注意：「考」（带全角书名号，J6）单独列出，匹配时需精确匹配原样字符串
 */
export const KW_PT: readonly string[] = [
  "模考",
  "小考",
  "强度检测",
  "「考」",
] as const;

/** KW_PR：刷题练习类关键词（T2.2） */
export const KW_PR: readonly string[] = [
  "习题",
  "刷题",
  "题】",
  "题/天",
  "5000题",
  "题库",
] as const;

// ----------------------------------------------------------------
// 话术模板（S 系列）
// 规则依据：docs/v2/课表工具-规则决策表.md 二、话术模板（S 系列）
// 铁律 5：话术逐字照抄 v1 需求原文，含标点/全半角/APP 与 app 大小写/「哦~」，
// 改一字都可能发错学员群。
// ----------------------------------------------------------------

/**
 * S1 课前话术模板
 * 注意 video 用"XX"（大写）、practice/practice_test/live 用"xx"（小写）
 * 注意 video 用"APP"（大写）、practice_test 用"app"（小写）
 * 注意 replay 有 {学员名} 和 {课程名} 占位符，live 有 {课程名} 和 {时间段}
 */
export const S1_TEMPLATES: Record<string, string> = {
  video:
    "你好XX同学，您的课程今日是视频课程，请您及时到中公网校APP进行学习",
  practice:
    "你好xx同学，您今天的任务主要刷题，请及时在中公网校APP中进行刷题或者刷纸质的习题，做完题之后可以分享下刷题记录哦~",
  practice_test:
    "你好xx同学，您今天的任务主要是刷题和模考小考，请您及时到中公网校app中进行学习",
  replay:
    "你好{学员名}同学，您今天的任务主要是：{课程名}，请及时到中公网校APP进行学习",
  live: "你好xx同学，您的{课程名}将于今天的{时间段}开始，请您及时到中公网校app中进行学习",
} as const;

/**
 * S2 课后话术模板
 * replay 无课后话术（J8），返回空字符串
 * video/practice/practice_test 共用同一文本
 */
export const S2_TEMPLATES: Record<string, string> = {
  video: "你好xx同学，请汇总好今天的学习笔记发在群内哦",
  practice: "你好xx同学，请汇总好今天的学习笔记发在群内哦",
  practice_test: "你好xx同学，请汇总好今天的学习笔记发在群内哦",
  replay: "", // J8：replay 无课后话术，课后不发送
  live: "你好xx同学，{课程名}已经上完，请汇总好今天的课程笔记发在群内",
} as const;

/**
 * S3 督学情况列文本
 * 注意 live（无特殊模式）是"课后30分钟**后**发送"，其他行是"课后30分钟发送"（J9）
 */
export const S3_TEMPLATES: Record<string, string> = {
  video: "课前30分钟发送-(视频课话术)、课后30分钟发送",
  practice: "课前30分钟发送-(刷题话术)、课后30分钟发送",
  practice_test: "课前30分钟发送-(刷题+小考话术)、课后30分钟发送",
  replay: "课前30分钟发送-(督学话术)、课后30分钟发送",
  live: "课前30分钟发送、课后30分钟后发送", // J9：照抄原文"后发送"
} as const;

// ----------------------------------------------------------------
// M 系列：直播课特殊模式（M1/M2/M3/M4）
// 规则依据：docs/v2/课表工具-规则决策表.md 三、直播课特殊模式
// 执行顺序（J1）：M2 → M3 → M1 → M4，命中即止；M5 弃用
// ----------------------------------------------------------------

/**
 * M 系列匹配结果
 */
export interface MSeriesMatch {
  /** 匹配到的 M 系列 ID，null 表示无特殊模式 */
  mode: "M1" | "M2" | "M3" | "M4" | null;
  /** 督学情况文本（含{标签}占位已替换） */
  status: string;
  /** 督学话术库取值说明（"课前+课后" / "课前" / ""） */
  scriptType: "pre_post" | "pre_only" | "none";
}

/**
 * M 系列判定（仅 live 类型调用）
 * 执行顺序 M2 → M3 → M1 → M4（J1），命中即止
 *
 * {标签}取值规则（J2）：
 *   精讲/专项/理论/视频 → "视频课话术"
 *   刷题/练习 → "刷题话术"
 */
export function matchMSeries(firstLine: string): MSeriesMatch {
  // 辅助判断
  const hasJingjiang = firstLine.includes("精讲") || firstLine.includes("专项");
  const hasLilun = firstLine.includes("理论");
  const hasVideo = firstLine.includes("视频");
  const hasShuati = firstLine.includes("刷题") || firstLine.includes("练习");

  /**
   * 标签取值（J2）：
   * 精讲/专项/理论/视频 → "视频课话术"
   * 刷题/练习 → "刷题话术"
   *
   * M2 同时含两类；M 系列标签取触发该模式的那组关键词对应标签
   * M2 status 格式："课前30分钟发送、课后30分钟后发送-({标签})"
   *   M2 触发词：精讲/专项（视频类）且刷题/练习（刷题类）→ 两类均有，标签取刷题类（J2 按"命中的跨类型"—— M2 规则描述 status 含 {标签}，取触发的 practice 侧）
   *   注意：J2 说明"按命中的跨类型话术名"，M2 status 括号中仅一个{标签}；结合 expected.json "刷题话术"，
   *   M2 的 {标签} = "刷题话术"（代入刷题/练习侧）
   */

  // M2：(精讲 或 专项) 且 (刷题 或 练习)
  if (hasJingjiang && hasShuati) {
    return {
      mode: "M2",
      status: "课前30分钟发送、课后30分钟后发送-(刷题话术)",
      scriptType: "pre_post",
    };
  }

  // M3：视频
  if (hasVideo) {
    return {
      mode: "M3",
      status: "课前30分钟发送、课后30分钟后发送-(视频课话术)",
      scriptType: "pre_post",
    };
  }

  // M1：精讲 或 专项 或 理论
  if (hasJingjiang || hasLilun) {
    return {
      mode: "M1",
      status: "课前30分钟发送-(视频课话术)、课后30分钟后发送",
      scriptType: "pre_only",
    };
  }

  // M4：练习 或 刷题
  if (hasShuati) {
    return {
      mode: "M4",
      status: "课前30分钟发送-(刷题话术)、课后30分钟后发送",
      scriptType: "pre_only",
    };
  }

  // 无特殊模式
  return {
    mode: null,
    status: S3_TEMPLATES.live,
    scriptType: "none",
  };
}

// ----------------------------------------------------------------
// 标准科目白名单（33 项，照抄附件-科目配置表.md）
// ----------------------------------------------------------------

/**
 * 标准科目白名单（33 项）
 * 用途：BulkSubjectDialog 候选下拉（反馈4）。
 * 逐字照搬，不做任何归一化。
 */
export const STANDARD_SUBJECTS: readonly string[] = [
  "行测文-言语",
  "行测文-判断",
  "行测理-数量",
  "行测理-资料",
  "行测",
  "职测",
  "综应",
  "公基-常识",
  "公基-法律",
  "公基-非法",
  "政治理论",
  "申论",
  "公文写作(写作)",
  "教基",
  "教综",
  "学科",
  "管理学基本原理",
  "行政管理",
  "经济",
  "金融",
  "统计",
  "市场营销",
  "人力资源管理",
  "英语",
  "电气类",
  "通信类",
  "铁路常识",
  "机械",
  "会计",
  "财会",
  "审计",
  "计算机类",
  "新闻学",
] as const;

// ----------------------------------------------------------------
// X 系列：跨类型覆盖（X1–X6）
// 规则依据：docs/v2/课表工具-规则决策表.md 四、2 阶段跨类型覆盖
// 只改话术，不改类型
// 多条命中时 practice_test 方向优先（X2>X1、X4>X3），其余按表序（J4）
// ----------------------------------------------------------------

/**
 * X 系列覆盖结果
 */
export interface XSeriesMatch {
  /** 命中的 X 系列 ID，null 表示无覆盖 */
  rule: "X1" | "X2" | "X3" | "X4" | "X5" | "X6" | null;
  /** 覆盖后应使用的话术类型（话术按此类型生成） */
  scriptAs: "video" | "practice" | "practice_test" | null;
}

/**
 * X 系列判定（仅 video / practice / practice_test 类型调用）
 * practice_test 方向优先（X2>X1、X4>X3），其余按表序（J4）
 */
export function matchXSeries(
  courseType: "video" | "practice" | "practice_test",
  firstLine: string
): XSeriesMatch {
  const hasKwPr = KW_PR.some((kw) => firstLine.includes(kw));
  const hasMoKao = firstLine.includes("模考") || firstLine.includes("小考");
  const hasVideoOrJingjiang =
    firstLine.includes("视频") || firstLine.includes("精讲");
  const hasShuati = firstLine.includes("刷题");

  if (courseType === "video") {
    // X2：video + 模考/小考（优先于 X1）
    if (hasMoKao) {
      return { rule: "X2", scriptAs: "practice_test" };
    }
    // X1：video + KW_PR（刷题类关键词）
    if (hasKwPr) {
      return { rule: "X1", scriptAs: "practice" };
    }
  }

  if (courseType === "practice") {
    // X4：practice + 模考/小考（优先于 X3）
    if (hasMoKao) {
      return { rule: "X4", scriptAs: "practice_test" };
    }
    // X3：practice + 视频/精讲
    if (hasVideoOrJingjiang) {
      return { rule: "X3", scriptAs: "video" };
    }
  }

  if (courseType === "practice_test") {
    // X5：practice_test + 视频/精讲
    if (hasVideoOrJingjiang) {
      return { rule: "X5", scriptAs: "video" };
    }
    // X6：practice_test + 刷题
    if (hasShuati) {
      return { rule: "X6", scriptAs: "practice" };
    }
  }

  return { rule: null, scriptAs: null };
}
