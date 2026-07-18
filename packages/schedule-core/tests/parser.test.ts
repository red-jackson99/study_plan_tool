/**
 * 解析器单测（parser.ts + phone.ts 集成）
 *
 * 使用真实基线样例：
 *   - docs/v1/横版.xlsx（旧格式）
 *   - docs/v2/横版v2.xlsx（新格式，新旧混存）
 *
 * 验收标准（M1 验收标志）：
 *   - 能各解析出记录列表（非空）
 *   - 旧格式：examType/subject 全为空字符串
 *   - 新格式：至少有一条记录 examType/subject 非空
 *   - 混存的 `【阶段模考】-「测」` 不被误判为新格式（单【】起头）
 *   - 日期格式为 yyyy/mm/dd
 *   - extractLabels 新旧格式区分正确
 */

import { describe, it, expect } from "vitest";
import { parseSchedule, extractLabels } from "../src/parser.js";
import { shouldSkipCell } from "../src/config.js";
import { loadFixture, FIXTURE_V1, FIXTURE_V2 } from "./helpers/loadFixture.js";

// ----------------------------------------------------------------
// extractLabels 单元测试（不依赖文件）
// ----------------------------------------------------------------

describe("extractLabels — 新旧格式区分（V1/V2）", () => {
  it("新格式：正确提取 examType 和 subject，剥离标记", () => {
    const raw =
      "【国考】【行测文-言语1】【直播课程】【题型精析】-「学」-行测-言语理解-4";
    const result = extractLabels(raw);
    expect(result.isNewFormat).toBe(true);
    expect(result.examType).toBe("国考");
    expect(result.subject).toBe("行测文-言语1");
    expect(result.cleanName).toBe(
      "【直播课程】【题型精析】-「学」-行测-言语理解-4"
    );
  });

  it("旧格式单【】起头（如【阶段模考】-「测」）不误判为新格式", () => {
    const raw = "【阶段模考】-「测」";
    const result = extractLabels(raw);
    expect(result.isNewFormat).toBe(false);
    expect(result.examType).toBe("");
    expect(result.subject).toBe("");
    expect(result.cleanName).toBe(raw);
  });

  it("旧格式双【】起头但第 1 个命中白名单（直播课程）", () => {
    const raw = "【直播课程】【题型精析】-「学」";
    const result = extractLabels(raw);
    expect(result.isNewFormat).toBe(false);
    expect(result.examType).toBe("");
    expect(result.cleanName).toBe(raw);
  });

  it("旧格式双【】起头但第 1 个含特征关键词（模考）", () => {
    const raw = "【阶段模考-省考】【科目】视频内容";
    const result = extractLabels(raw);
    expect(result.isNewFormat).toBe(false);
    expect(result.examType).toBe("");
    expect(result.cleanName).toBe(raw);
  });

  it("旧格式双【】起头但第 1 个含特征关键词（精析）", () => {
    const raw = "【题型精析】【行测】行测内容";
    const result = extractLabels(raw);
    expect(result.isNewFormat).toBe(false);
  });

  it("新格式省考样例", () => {
    const raw = "【省考】【申论-综合分析】【直播课程】申论精讲";
    const result = extractLabels(raw);
    expect(result.isNewFormat).toBe(true);
    expect(result.examType).toBe("省考");
    expect(result.subject).toBe("申论-综合分析");
    expect(result.cleanName).toBe("【直播课程】申论精讲");
  });

  it("无【】前缀，旧格式", () => {
    const raw = "行测言语精讲";
    const result = extractLabels(raw);
    expect(result.isNewFormat).toBe(false);
    expect(result.cleanName).toBe(raw);
  });

  it("第 2 个【】未闭合，降级旧格式", () => {
    const raw = "【国考】【行测";
    const result = extractLabels(raw);
    expect(result.isNewFormat).toBe(false);
    expect(result.cleanName).toBe(raw);
  });

  it("白名单：刷题+小考", () => {
    const raw = "【刷题+小考】【科目】内容";
    const result = extractLabels(raw);
    expect(result.isNewFormat).toBe(false);
  });

  it("白名单：视频课", () => {
    const raw = "【视频课】【科目】内容";
    const result = extractLabels(raw);
    expect(result.isNewFormat).toBe(false);
  });

  it("白名单：刷题", () => {
    const raw = "【刷题】【科目】内容";
    const result = extractLabels(raw);
    expect(result.isNewFormat).toBe(false);
  });
});

// ----------------------------------------------------------------
// 真实基线样例：旧格式（docs/v1/横版.xlsx）
// ----------------------------------------------------------------

describe("parseSchedule — 旧格式基线（docs/v1/横版.xlsx）", () => {
  let buffer: ArrayBuffer;

  try {
    buffer = loadFixture(FIXTURE_V1);
  } catch (e) {
    // 文件不存在时跳过（CI 环境保护）
    it.skip("fixture 文件不存在，跳过", () => {});
    // @ts-expect-error early return in describe
    return;
  }

  it("解析成功，返回 ok=true", () => {
    const result = parseSchedule(buffer, "测试学员-旧格式班级-13800138000.xlsx");
    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it("解析出至少 1 条记录", () => {
    const result = parseSchedule(buffer, "测试学员-旧格式班级-13800138000.xlsx");
    expect(result.student).toBeDefined();
    expect(result.student!.records.length).toBeGreaterThan(0);
    console.log(
      `[v1 旧格式] 解析记录数：${result.student!.records.length}`
    );
  });

  it("旧格式所有记录的 examType 和 subject 均为空", () => {
    const result = parseSchedule(buffer, "测试学员-旧格式班级.xlsx");
    const records = result.student?.records ?? [];
    for (const r of records) {
      expect(r.examType).toBe("");
      expect(r.subject).toBe("");
    }
  });

  it("日期格式为 yyyy/mm/dd", () => {
    const result = parseSchedule(buffer, "测试学员.xlsx");
    const records = result.student?.records ?? [];
    const datesWithValue = records.filter((r) => r.date !== "");
    expect(datesWithValue.length).toBeGreaterThan(0);
    for (const r of datesWithValue) {
      expect(r.date).toMatch(/^\d{4}\/\d{2}\/\d{2}$/);
    }
  });

  it("isNewFormat 全为 false（旧格式文件）", () => {
    const result = parseSchedule(buffer, "测试学员.xlsx");
    const records = result.student?.records ?? [];
    for (const r of records) {
      expect(r.isNewFormat).toBe(false);
    }
  });
});

// ----------------------------------------------------------------
// 真实基线样例：新格式（docs/v2/横版v2.xlsx，新旧混存）
// ----------------------------------------------------------------

describe("parseSchedule — 新格式基线（docs/v2/横版v2.xlsx）", () => {
  let buffer: ArrayBuffer;

  try {
    buffer = loadFixture(FIXTURE_V2);
  } catch (e) {
    it.skip("fixture 文件不存在，跳过", () => {});
    // @ts-expect-error early return in describe
    return;
  }

  it("解析成功，返回 ok=true", () => {
    const result = parseSchedule(buffer, "测试学员-新格式班级-18800188000.xlsx");
    expect(result.ok).toBe(true);
  });

  it("解析出至少 1 条记录", () => {
    const result = parseSchedule(buffer, "测试学员-新格式班级.xlsx");
    expect(result.student).toBeDefined();
    expect(result.student!.records.length).toBeGreaterThan(0);
    console.log(
      `[v2 新格式] 解析记录数：${result.student!.records.length}`
    );
  });

  it("新格式文件中至少有一条记录 examType 非空", () => {
    const result = parseSchedule(buffer, "测试学员.xlsx");
    const records = result.student?.records ?? [];
    const newFmtRecords = records.filter((r) => r.isNewFormat);
    console.log(
      `[v2 新格式] 新格式记录数：${newFmtRecords.length}，抽样：`,
      newFmtRecords
        .slice(0, 3)
        .map((r) => ({ examType: r.examType, subject: r.subject, courseName: r.courseName }))
    );
    expect(newFmtRecords.length).toBeGreaterThan(0);
    expect(newFmtRecords[0].examType).not.toBe("");
  });

  it("混存旧格式记录（如【阶段模考】类）isNewFormat 为 false", () => {
    const result = parseSchedule(buffer, "测试学员.xlsx");
    const records = result.student?.records ?? [];
    // 找所有 rawName 以单【】起头且不以双【】起头的记录（旧格式）
    const singleBracketRecords = records.filter(
      (r) =>
        r.rawName.startsWith("【") &&
        !r.isNewFormat
    );
    // 只要存在，就验证它们确实不是新格式（examType 为空）
    for (const r of singleBracketRecords) {
      expect(r.examType).toBe("");
    }
    console.log(
      `[v2 混存] 旧格式记录数（单【】或被排除的双【】）：${singleBracketRecords.length}`,
      singleBracketRecords.slice(0, 3).map((r) => r.rawName)
    );
  });

  it("日期格式为 yyyy/mm/dd", () => {
    const result = parseSchedule(buffer, "测试学员.xlsx");
    const records = result.student?.records ?? [];
    const datesWithValue = records.filter((r) => r.date !== "");
    expect(datesWithValue.length).toBeGreaterThan(0);
    for (const r of datesWithValue) {
      expect(r.date).toMatch(/^\d{4}\/\d{2}\/\d{2}$/);
    }
  });

  it("新格式记录的 cleanName 不含前两个【】标记", () => {
    const result = parseSchedule(buffer, "测试学员.xlsx");
    const records = result.student?.records ?? [];
    const newFmtRecords = records.filter((r) => r.isNewFormat);
    for (const r of newFmtRecords) {
      // cleanName 不应以"【考试类型】【科目】"开头
      // 用 rawName 对比验证剥离正确
      const prefix = `【${r.examType}】【${r.subject}】`;
      expect(r.rawName.startsWith(prefix)).toBe(true);
      expect(r.courseName).not.toContain(r.examType === "" ? "NEVER" : `【${r.examType}】`);
    }
  });
});

// ----------------------------------------------------------------
// 文件名解析与 Sheet 选择
// ----------------------------------------------------------------

describe("parseSchedule — 边界处理", () => {
  it("空 ArrayBuffer 返回解析失败", () => {
    const emptyBuffer = new ArrayBuffer(0);
    const result = parseSchedule(emptyBuffer, "test.xlsx");
    expect(result.ok).toBe(false);
    expect(result.error).toBeDefined();
  });
});

// ----------------------------------------------------------------
// J12：P3 跳过规则固化——单元格整体跳过，非部分删除
// ----------------------------------------------------------------

describe("shouldSkipCell — J12 整体跳过语义固化（P3）", () => {
  // 明确跳过项
  it("空字符串跳过", () => {
    expect(shouldSkipCell("")).toBe(true);
  });

  it("仅空格跳过", () => {
    expect(shouldSkipCell("   ")).toBe(true);
  });

  it("null 跳过", () => {
    expect(shouldSkipCell(null)).toBe(true);
  });

  it("'休息' 整体跳过", () => {
    expect(shouldSkipCell("休息")).toBe(true);
  });

  it("'不安排' 整体跳过", () => {
    expect(shouldSkipCell("不安排")).toBe(true);
  });

  it("'知识点巩固' 整体跳过", () => {
    expect(shouldSkipCell("知识点巩固")).toBe(true);
  });

  // J12 核心：含跳过关键词的复合内容仍整体跳过，不保留"刷题"部分
  it("J12：'休息+刷题' 含跳过关键词，整体跳过（不因含课程内容而保留）", () => {
    expect(shouldSkipCell("休息+刷题")).toBe(true);
  });

  it("J12：'今日不安排，改为视频课' 含'不安排'，整体跳过", () => {
    expect(shouldSkipCell("今日不安排，改为视频课")).toBe(true);
  });

  it("J12：'知识点巩固-行测言语' 含'知识点巩固'，整体跳过", () => {
    expect(shouldSkipCell("知识点巩固-行测言语")).toBe(true);
  });

  // 不应跳过的正常课程内容
  it("正常课程内容不跳过", () => {
    expect(shouldSkipCell("【直播课程】题型精析")).toBe(false);
  });

  it("含'刷题'但无跳过关键词不跳过", () => {
    expect(shouldSkipCell("刷题+小考")).toBe(false);
  });
});
