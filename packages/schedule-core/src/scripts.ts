/**
 * 话术生成（S/M/X 系列）
 *
 * 规则依据：docs/v2/课表工具-规则决策表.md
 *   S 系列：二、话术模板
 *   M 系列：三、直播课特殊模式（J1 执行顺序 M2→M3→M1→M4，M5 弃用）
 *   X 系列：四、2 阶段跨类型覆盖
 *
 * 铁律 5：话术文本逐字照抄，含标点/全半角/APP 与 app 大小写/「哦~」。
 *
 * 注意事项：
 * - live 话术 S3 是"课后30分钟**后**发送"（J9），与其他行不同。
 * - replay 无课后话术（J8），S2 返回空字符串。
 * - X 系列只改话术，不改 courseType。
 * - S4（督学话术库）：video 恒为空；practice/practice_test 无跨类型覆盖时为空，
 *   有 X 覆盖时填覆盖后的课前话术；replay 填定制话术；live 无特殊模式为空，
 *   有 M 模式时按 M 系列规则填写。
 */

import type { CourseType } from "./types.js";
import {
  S1_TEMPLATES,
  S2_TEMPLATES,
  S3_TEMPLATES,
  matchMSeries,
  matchXSeries,
} from "./config.js";

// ----------------------------------------------------------------
// 公开类型
// ----------------------------------------------------------------

/** 话术生成结果 */
export interface ScriptResult {
  /** 督学话术库（第 7 列） */
  script: string;
  /** 督学情况（第 8 列） */
  status: string;
}

// ----------------------------------------------------------------
// 公开 API
// ----------------------------------------------------------------

/**
 * 生成督学话术库与督学情况
 *
 * @param courseType  识别后的课程类型
 * @param cleanName   剥离标记后的净课程名（可含 \n，M/X 系列只看第一行）
 * @param studentName 学员姓名（replay S1 话术 {学员名} 占位符替换用）
 * @param timeslot    时间段（live S1 话术 {时间段} 占位符替换用）
 * @returns ScriptResult
 */
export function generateScripts(
  courseType: CourseType,
  cleanName: string,
  studentName: string,
  timeslot: string
): ScriptResult {
  // ambiguous 类型不生成话术（转换失败，阻止导出）
  if (courseType === "ambiguous") {
    return { script: "", status: "" };
  }

  // 只看第一行（M/X 系列约定）
  const firstLine = cleanName.split("\n")[0] ?? "";

  // ---- live：M 系列特殊模式（M2→M3→M1→M4，J1） ----
  if (courseType === "live") {
    return generateLiveScripts(firstLine, cleanName, timeslot);
  }

  // ---- video / practice / practice_test：X 系列跨类型覆盖 ----
  if (
    courseType === "video" ||
    courseType === "practice" ||
    courseType === "practice_test"
  ) {
    return generateNonLiveScripts(courseType, firstLine, cleanName);
  }

  // ---- replay ----
  if (courseType === "replay") {
    return generateReplayScripts(cleanName, studentName);
  }

  // 未识别类型（理论上不会到达）
  return { script: "", status: "" };
}

// ----------------------------------------------------------------
// live 话术生成（含 M 系列）
// ----------------------------------------------------------------

function generateLiveScripts(
  firstLine: string,
  cleanName: string,
  timeslot: string
): ScriptResult {
  const mMatch = matchMSeries(firstLine);

  if (mMatch.mode === null) {
    // 无特殊模式：S4 空，S3 = live 默认
    return {
      script: "",
      status: S3_TEMPLATES.live,
    };
  }

  // 有特殊模式（M1/M2/M3/M4）
  const status = mMatch.status;

  // S4（督学话术库）内容：
  //   M2/M3（pre_post）→ 课前+课后督学话术拼接
  //   M1/M4（pre_only）→ 仅课前督学话术
  const preScript = buildS1Live(cleanName, timeslot);
  const postScript = buildS2Live(cleanName);

  let script: string;
  if (mMatch.scriptType === "pre_post") {
    script = `${preScript}\n${postScript}`;
  } else {
    // pre_only
    script = preScript;
  }

  return { script, status };
}

/** 生成 live S1 课前话术（代入 {课程名} 和 {时间段}） */
function buildS1Live(cleanName: string, timeslot: string): string {
  return S1_TEMPLATES.live
    .replace("{课程名}", cleanName)
    .replace("{时间段}", timeslot);
}

/** 生成 live S2 课后话术（代入 {课程名}） */
function buildS2Live(cleanName: string): string {
  return S2_TEMPLATES.live.replace("{课程名}", cleanName);
}

// ----------------------------------------------------------------
// replay 话术生成
// ----------------------------------------------------------------

function generateReplayScripts(
  cleanName: string,
  studentName: string
): ScriptResult {
  // S4（督学话术库）= S1 replay 模板，代入学员名+课程名
  const script = S1_TEMPLATES.replay
    .replace("{学员名}", studentName)
    .replace("{课程名}", cleanName);

  // S3（督学情况）= replay 固定文本
  const status = S3_TEMPLATES.replay;

  return { script, status };
}

// ----------------------------------------------------------------
// video / practice / practice_test 话术生成（含 X 系列）
// ----------------------------------------------------------------

function generateNonLiveScripts(
  courseType: "video" | "practice" | "practice_test",
  firstLine: string,
  _cleanName: string
): ScriptResult {
  // video：S4 恒为空（S4 规则），S3 = video 固定
  if (courseType === "video") {
    // 检查 X 系列覆盖
    const xMatch = matchXSeries("video", firstLine);
    if (xMatch.scriptAs !== null) {
      // 有 X 覆盖：话术按 scriptAs 类型，但 script（S4）= 覆盖后的课前话术
      const overriddenPreScript = S1_TEMPLATES[xMatch.scriptAs];
      return {
        script: overriddenPreScript,
        status: S3_TEMPLATES.video,
      };
    }
    // 无覆盖
    return {
      script: "",
      status: S3_TEMPLATES.video,
    };
  }

  if (courseType === "practice") {
    const xMatch = matchXSeries("practice", firstLine);
    if (xMatch.scriptAs !== null) {
      const overriddenPreScript = S1_TEMPLATES[xMatch.scriptAs];
      return {
        script: overriddenPreScript,
        status: S3_TEMPLATES.practice,
      };
    }
    return {
      script: "",
      status: S3_TEMPLATES.practice,
    };
  }

  // practice_test
  {
    const xMatch = matchXSeries("practice_test", firstLine);
    if (xMatch.scriptAs !== null) {
      const overriddenPreScript = S1_TEMPLATES[xMatch.scriptAs];
      return {
        script: overriddenPreScript,
        status: S3_TEMPLATES.practice_test,
      };
    }
    return {
      script: "",
      status: S3_TEMPLATES.practice_test,
    };
  }
}
