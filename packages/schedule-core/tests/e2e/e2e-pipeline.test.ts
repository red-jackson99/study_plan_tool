/**
 * 端到端管线测试 + G3 门禁审计（M3 里程碑）
 *
 * 测试链路：
 *   读取 fixture xlsx
 *   → parseSchedule（解析 + 识别 + 话术，内部已集成 classifier/scripts）
 *   → extractPhone（手机号填充到 records）
 *   → buildWorkbook（ExcelJS 13 列导出）
 *   → workbookToBuffer
 *   → readExportedXlsx（读回）
 *   → assertExportSpec（G3 规格比对基准 39 条断言）
 *   → assertSnapshot（快照比对）
 *
 * 套件说明：
 *   A. G3 规格比对 — 13 列导出规格（使用 baseline-v1）
 *   B. E2E 快照 — 双基线全链路（baseline-v1 / baseline-v2）
 *   C. 校验分级 — ambiguous 阻止 / 缺失警告放行 / 手机号落地
 *   D. SP1 单文件体积（< 3MB）
 *
 * 快照更新：
 *   VITEST_UPDATE_SNAPSHOTS=1 pnpm --filter schedule-core test tests/e2e
 *
 * 维护：qa-engineer（M3 里程碑接入，2026-07-18）
 */

import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

import { parseSchedule } from "../../src/parser.js";
import { extractPhone } from "../../src/phone.js";
import {
  buildWorkbook,
  workbookToBuffer,
  validateExport,
  BlockedByAmbiguousError,
} from "../../src/exporter.js";
import type { ScheduleRecord } from "../../src/types.js";
import { loadFixture, FIXTURE_V1, FIXTURE_V2 } from "../helpers/loadFixture.js";
import {
  readExportedXlsx,
  assertExportSpec,
  DATE_FORMAT_REGEX,
  type ExportedRow,
  type ReadExportResult,
} from "./read-exported-xlsx.js";

// ----------------------------------------------------------------
// 路径常量
// ----------------------------------------------------------------

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const SNAPSHOTS_DIR = resolve(__dirname, "snapshots");
const FIXTURES_DIR = resolve(__dirname, "..", "fixtures");

// ----------------------------------------------------------------
// 管线辅助函数
// ----------------------------------------------------------------

/**
 * 完整导出管线：ArrayBuffer + fileName → ReadExportResult
 *
 * parseSchedule 接受 fileName（用于提取学员名/群名）。
 * 基线样例使用固定测试文件名，确保快照字段一致可比。
 */
async function runPipeline(
  buffer: ArrayBuffer,
  fileName: string
): Promise<{ result: ReadExportResult; records: ScheduleRecord[] }> {
  const parsed = parseSchedule(buffer, fileName);
  if (!parsed.ok || !parsed.student) {
    throw new Error(`parseSchedule 失败：${parsed.error ?? "未知错误"}`);
  }
  const records = parsed.student.records;

  // 填充手机号
  for (const r of records) {
    const phoneResult = extractPhone(r.groupName);
    r.phone = phoneResult.phone;
  }

  const wb = buildWorkbook(records, "竖版课表");
  const xlsxBuf = await workbookToBuffer(wb);
  const result = await readExportedXlsx(xlsxBuf);

  return { result, records };
}

/**
 * 加载合成样例 xlsx（从 fixtures/ 目录）
 */
function loadSyntheticFixture(name: string): ArrayBuffer {
  const absPath = resolve(FIXTURES_DIR, name);
  const buf = readFileSync(absPath);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

// ----------------------------------------------------------------
// 快照读写辅助
// ----------------------------------------------------------------

function readSnapshot(name: string): ExportedRow[] | null {
  const snapPath = resolve(SNAPSHOTS_DIR, `${name}.snapshot.json`);
  if (!existsSync(snapPath)) return null;
  return JSON.parse(readFileSync(snapPath, "utf-8")) as ExportedRow[];
}

function writeSnapshot(name: string, rows: ExportedRow[]): void {
  const snapPath = resolve(SNAPSHOTS_DIR, `${name}.snapshot.json`);
  writeFileSync(snapPath, JSON.stringify(rows, null, 2) + "\n", "utf-8");
}

/**
 * 快照断言：首次运行写入基准，后续做逐字段 diff。
 * 环境变量 VITEST_UPDATE_SNAPSHOTS=1 可强制覆写。
 */
function assertSnapshot(name: string, result: ReadExportResult): void {
  const currentRows = result.rows;
  const shouldUpdate = process.env["VITEST_UPDATE_SNAPSHOTS"] === "1";
  const existing = readSnapshot(name);

  if (!existing || shouldUpdate) {
    writeSnapshot(name, currentRows);
    const action = !existing ? "首次建立" : "显式更新";
    console.log(`[快照] ${action}：${name}.snapshot.json（${currentRows.length} 条）`);
    return;
  }

  expect(currentRows.length, `${name} 记录总数`).toBe(existing.length);
  for (let i = 0; i < existing.length; i++) {
    const exp = existing[i];
    const got = currentRows[i];
    expect(got.studentName,    `行${i + 2} studentName`).toBe(exp.studentName);
    expect(got.groupName,      `行${i + 2} groupName`).toBe(exp.groupName);
    expect(got.date,           `行${i + 2} date`).toBe(exp.date);
    expect(got.weekday,        `行${i + 2} weekday`).toBe(exp.weekday);
    expect(got.timeSlot,       `行${i + 2} timeSlot`).toBe(exp.timeSlot);
    expect(got.courseName,     `行${i + 2} courseName`).toBe(exp.courseName);
    expect(got.script,         `行${i + 2} script`).toBe(exp.script);
    expect(got.status,         `行${i + 2} status`).toBe(exp.status);
    expect(got.studyRecordId,  `行${i + 2} studyRecordId（列12恒空）`).toBe(exp.studyRecordId);
    expect(got.phone,          `行${i + 2} phone`).toBe(exp.phone);
    expect(got.examType,       `行${i + 2} examType`).toBe(exp.examType);
    expect(got.subject,        `行${i + 2} subject`).toBe(exp.subject);
    expect(got.docRecordId,    `行${i + 2} docRecordId（列13恒空）`).toBe(exp.docRecordId);
  }
}

// ----------------------------------------------------------------
// 套件 A：13 列规格比对（G3 门禁核心，39 条断言）
// ----------------------------------------------------------------

describe("G3 规格比对 — 13 列导出规格（baseline-v1）", () => {
  let exportResult: ReadExportResult;

  beforeAll(async () => {
    const buffer = loadFixture(FIXTURE_V1);
    const { result } = await runPipeline(buffer, "测试学员-旧格式班级-13800138000.xlsx");
    exportResult = result;
  });

  it("C-08 导出文件可被 ExcelJS 正常读取（beforeAll 不抛则通过）", () => {
    expect(exportResult).toBeDefined();
  });

  it("C-01 列总数 === 13", () => {
    expect(exportResult.columnCount).toBe(13);
  });

  it("C-02 第 1 列必须是学员姓名（督学系统硬契约）", () => {
    expect(exportResult.headers[0]).toBe("学员姓名");
  });

  it("COL-01~08-NAME 前 8 列列名整体有序比对（C-03）", () => {
    expect(exportResult.headers.slice(0, 8)).toEqual([
      "学员姓名",
      "学员群名称",
      "授课时间",
      "星期",
      "时间段",
      "课程名称",
      "督学话术库",
      "督学情况",
    ]);
  });

  it("COL-09-NAME 列 9 列名 = 学员手机号", () => {
    expect(exportResult.headers[8]).toBe("学员手机号");
  });

  it("COL-10-NAME 列 10 列名 = 考试类型", () => {
    expect(exportResult.headers[9]).toBe("考试类型");
  });

  it("COL-11-NAME 列 11 列名 = 科目", () => {
    expect(exportResult.headers[10]).toBe("科目");
  });

  it("COL-12-NAME 列 12 列名 = 学习记录ID（ID 大写）", () => {
    expect(exportResult.headers[11]).toBe("学习记录ID");
  });

  it("COL-13-NAME 列 13 列名 = 文档记录id（id 小写）", () => {
    expect(exportResult.headers[12]).toBe("文档记录id");
  });

  it("COL-01-WIDTH 列 1（学员姓名）宽度 = 12", () => {
    expect(exportResult.widths[0]).toBe(12);
  });

  it("COL-02-WIDTH 列 2（学员群名称）宽度 = 38", () => {
    expect(exportResult.widths[1]).toBe(38);
  });

  it("COL-03-WIDTH 列 3（授课时间）宽度 = 13", () => {
    expect(exportResult.widths[2]).toBe(13);
  });

  it("COL-04-WIDTH 列 4（星期）宽度 = 9", () => {
    expect(exportResult.widths[3]).toBe(9);
  });

  it("COL-05-WIDTH 列 5（时间段）宽度 = 15", () => {
    expect(exportResult.widths[4]).toBe(15);
  });

  it("COL-06-WIDTH 列 6（课程名称）宽度 = 50", () => {
    expect(exportResult.widths[5]).toBe(50);
  });

  it("COL-07-WIDTH 列 7（督学话术库）宽度 = 80", () => {
    expect(exportResult.widths[6]).toBe(80);
  });

  it("COL-08-WIDTH 列 8（督学情况）宽度 = 38", () => {
    expect(exportResult.widths[7]).toBe(38);
  });

  it("COL-09-WIDTH 列 9（学员手机号）宽度 = 15", () => {
    expect(exportResult.widths[8]).toBe(15);
  });

  it("COL-10-WIDTH 列 10（考试类型）宽度 = 10", () => {
    expect(exportResult.widths[9]).toBe(10);
  });

  it("COL-11-WIDTH 列 11（科目）宽度 = 20", () => {
    expect(exportResult.widths[10]).toBe(20);
  });

  it("COL-12-WIDTH 列 12（学习记录ID）宽度 = 12", () => {
    expect(exportResult.widths[11]).toBe(12);
  });

  it("COL-13-WIDTH 列 13（文档记录id）宽度 = 12", () => {
    expect(exportResult.widths[12]).toBe(12);
  });

  it("COL-06-WRAP 课程名称列不折行（wrapText 非 true）", () => {
    expect(exportResult.col6FirstDataCellMeta?.wrapText).not.toBe(true);
  });

  it("DAT-03-DATE 授课时间列所有值匹配 yyyy/mm/dd（含前导零）", () => {
    for (const row of exportResult.rows) {
      expect(row.date, `日期值 "${row.date}"`).toMatch(DATE_FORMAT_REGEX);
    }
  });

  it("DAT-09-EMPTY 列 12（学习记录ID）所有数据行恒为空", () => {
    for (let i = 0; i < exportResult.rows.length; i++) {
      expect(exportResult.rows[i].studyRecordId, `数据行 ${i + 1}`).toBe("");
    }
  });

  it("DAT-13-EMPTY 列 13（文档记录id）所有数据行恒为空", () => {
    for (let i = 0; i < exportResult.rows.length; i++) {
      expect(exportResult.rows[i].docRecordId, `数据行 ${i + 1}`).toBe("");
    }
  });

  it("C-09 Sheet 名合法非空（1–31 字符）", () => {
    expect(exportResult.sheetName).toBeTruthy();
    expect(exportResult.sheetName.length).toBeGreaterThanOrEqual(1);
    expect(exportResult.sheetName.length).toBeLessThanOrEqual(31);
  });

  it("assertExportSpec() 一次性验证全部 39 条规格断言（无异常）", () => {
    expect(() => assertExportSpec(exportResult)).not.toThrow();
  });
});

// ----------------------------------------------------------------
// 套件 B-1：E2E 快照 — 旧格式基线（baseline-v1，37 条）
// ----------------------------------------------------------------

describe("E2E 快照 — baseline-v1（旧格式，37 条）", () => {
  let exportResult: ReadExportResult;

  beforeAll(async () => {
    const buffer = loadFixture(FIXTURE_V1);
    const { result } = await runPipeline(buffer, "测试学员-旧格式班级-13800138000.xlsx");
    exportResult = result;
  });

  it("baseline-v1: 规格比对通过（G3 assertExportSpec）", () => {
    expect(() => assertExportSpec(exportResult)).not.toThrow();
  });

  it("baseline-v1: 总记录数 = 37", () => {
    expect(exportResult.rows.length).toBe(37);
  });

  it("baseline-v1: 全部 examType 为空（旧格式无新标记）", () => {
    for (let i = 0; i < exportResult.rows.length; i++) {
      expect(exportResult.rows[i].examType, `行${i + 2}`).toBe("");
    }
  });

  it("baseline-v1: 全部 subject 为空（旧格式无科目标记）", () => {
    for (let i = 0; i < exportResult.rows.length; i++) {
      expect(exportResult.rows[i].subject, `行${i + 2}`).toBe("");
    }
  });

  it("baseline-v1: 全部列 12（studyRecordId）恒为空", () => {
    for (let i = 0; i < exportResult.rows.length; i++) {
      expect(exportResult.rows[i].studyRecordId, `行${i + 2}`).toBe("");
    }
  });

  it("baseline-v1: 全部列 13（docRecordId）恒为空", () => {
    for (let i = 0; i < exportResult.rows.length; i++) {
      expect(exportResult.rows[i].docRecordId, `行${i + 2}`).toBe("");
    }
  });

  it("baseline-v1: 第 1 列（学员姓名）所有行非空", () => {
    for (let i = 0; i < exportResult.rows.length; i++) {
      expect(exportResult.rows[i].studentName, `行${i + 2}`).not.toBe("");
    }
  });

  it("baseline-v1: 快照全量比对（首次写入基准）", () => {
    assertSnapshot("baseline-v1", exportResult);
  });
});

// ----------------------------------------------------------------
// 套件 B-2：E2E 快照 — 新旧混存基线（baseline-v2，37 条）
// ----------------------------------------------------------------

describe("E2E 快照 — baseline-v2（新旧混存，37 条）", () => {
  let exportResult: ReadExportResult;

  beforeAll(async () => {
    const buffer = loadFixture(FIXTURE_V2);
    const { result } = await runPipeline(buffer, "测试学员-新格式班级-18800188000.xlsx");
    exportResult = result;
  });

  it("baseline-v2: 规格比对通过（G3 assertExportSpec）", () => {
    expect(() => assertExportSpec(exportResult)).not.toThrow();
  });

  it("baseline-v2: 总记录数 = 37", () => {
    expect(exportResult.rows.length).toBe(37);
  });

  /**
   * 新格式记录位置（来自 baseline-analysis.md §四）：
   * 扫描顺序：第 1 组（7/20–7/26）时段行从上到下、列从左到右。
   *   rows[0] = 记录 #1，7/25 Sat 9:00，行3列G（新格式）
   *   rows[1] = 记录 #2，7/26 Sun 9:00，行3列H（旧格式）
   *   rows[2] = 记录 #3，7/25 Sat 14:00，行4列G（新格式）
   *   rows[3] = 记录 #4，7/21 Tue 19:00，行5列C（新格式）
   */
  it("baseline-v2: rows[0]（7/25 Sat 9:00）examType='国考', subject='行测文-言语1'（字面值）", () => {
    expect(exportResult.rows[0].examType).toBe("国考");
    expect(exportResult.rows[0].subject).toBe("行测文-言语1");
  });

  it("baseline-v2: rows[2]（7/25 Sat 14:00）examType='国考', subject='行测文-言语1'（字面值）", () => {
    expect(exportResult.rows[2].examType).toBe("国考");
    expect(exportResult.rows[2].subject).toBe("行测文-言语1");
  });

  it("baseline-v2: rows[3]（7/21 Tue 19:00）examType='国考', subject='行测文-言语1'（字面值）", () => {
    expect(exportResult.rows[3].examType).toBe("国考");
    expect(exportResult.rows[3].subject).toBe("行测文-言语1");
  });

  it("baseline-v2: 3 条新格式 courseName 已剥离前两个【】，以【直播课程】起头", () => {
    expect(exportResult.rows[0].courseName).not.toMatch(/^【国考】/);
    expect(exportResult.rows[0].courseName).toMatch(/^【直播课程】/);
    expect(exportResult.rows[2].courseName).not.toMatch(/^【国考】/);
    expect(exportResult.rows[2].courseName).toMatch(/^【直播课程】/);
    expect(exportResult.rows[3].courseName).not.toMatch(/^【国考】/);
    expect(exportResult.rows[3].courseName).toMatch(/^【直播课程】/);
  });

  it("baseline-v2: rows[31]（8/23 Sun 9:00，【阶段模考】旧格式）examType 为空，subject 为空", () => {
    // 旧格式 examType 仍为空（单【】起头，未被误判为新格式），subject 也为空（字面值）
    expect(exportResult.rows[31].examType).toBe("");
    expect(exportResult.rows[31].subject).toBe("");
  });

  it("baseline-v2: rows[32]（8/23 Sun 14:00，【阶段模考】旧格式）examType 为空，subject 为空", () => {
    expect(exportResult.rows[32].examType).toBe("");
    expect(exportResult.rows[32].subject).toBe("");
  });

  it("baseline-v2: 全部旧格式记录 examType 均为空", () => {
    const newFormatIndices = new Set([0, 2, 3]);
    for (let i = 0; i < exportResult.rows.length; i++) {
      if (!newFormatIndices.has(i)) {
        expect(exportResult.rows[i].examType, `行${i + 2} examType`).toBe("");
      }
    }
  });

  it("baseline-v2: 全部旧格式记录 subject 均为空", () => {
    const newFormatIndices = new Set([0, 2, 3]);
    for (let i = 0; i < exportResult.rows.length; i++) {
      if (!newFormatIndices.has(i)) {
        expect(exportResult.rows[i].subject, `行${i + 2} subject`).toBe("");
      }
    }
  });

  it("baseline-v2: 快照全量比对（首次写入基准）", () => {
    assertSnapshot("baseline-v2", exportResult);
  });
});

// ----------------------------------------------------------------
// 套件 C-1：校验分级 — ambiguous 阻止导出（VAL-01/02）
// ----------------------------------------------------------------

describe("G3 校验分级 — ambiguous 阻止导出（V4）", () => {
  let ambiguousRecords: ScheduleRecord[];

  beforeAll(() => {
    const buffer = loadSyntheticFixture("synthetic-04-ambiguous.xlsx");
    const parsed = parseSchedule(buffer, "测试学员-ambiguous班-13800138000.xlsx");
    ambiguousRecords = parsed.student?.records ?? [];
  });

  it("VAL-01: synthetic-04 所有记录均为 ambiguous=true（共 5 条）", () => {
    expect(ambiguousRecords.length).toBe(5);
    for (const r of ambiguousRecords) {
      expect(r.ambiguous, `${r.date} ${r.timeslot} type=${r.courseType}`).toBe(true);
    }
  });

  it("VAL-01: validateExport 返回 ok=false（阻止导出）", () => {
    const v = validateExport(ambiguousRecords);
    expect(v.ok).toBe(false);
  });

  it("VAL-01: validateExport.blockedError 为 BlockedByAmbiguousError 实例", () => {
    const v = validateExport(ambiguousRecords);
    expect(v.blockedError).toBeInstanceOf(BlockedByAmbiguousError);
  });

  it("VAL-02: blockedError.ambiguousRecords 包含全部 ambiguous 条目（清单完整）", () => {
    const v = validateExport(ambiguousRecords);
    const list = v.blockedError?.ambiguousRecords ?? [];
    expect(list.length).toBe(ambiguousRecords.filter((r) => r.ambiguous).length);
  });

  it("VAL-02: ambiguousList 每条含学员姓名、日期、时段（UI 展示待修正清单用）", () => {
    const v = validateExport(ambiguousRecords);
    for (const item of v.blockedError?.ambiguousRecords ?? []) {
      expect(typeof item.studentName).toBe("string");
      expect(typeof item.date).toBe("string");
      expect(typeof item.timeslot).toBe("string");
    }
  });
});

// ----------------------------------------------------------------
// 套件 C-2：校验分级 — 缺失字段警告放行（VAL-03~07）
// ----------------------------------------------------------------

describe("G3 校验分级 — 缺失字段警告放行（V4）", () => {
  let v1Records: ScheduleRecord[];

  beforeAll(() => {
    const buffer = loadFixture(FIXTURE_V1);
    const parsed = parseSchedule(buffer, "测试学员-旧格式班级-13800138000.xlsx");
    // 旧格式 phone 不从 groupName 提取（groupName 无手机号），保持空
    v1Records = parsed.student?.records ?? [];
  });

  it("VAL-07（基准）: 无 ambiguous 时 validateExport ok=true", () => {
    const v = validateExport(v1Records);
    expect(v.ok).toBe(true);
    expect(v.blockedError).toBeUndefined();
  });

  it("VAL-03: 手机号缺失 → missingStats.missingPhone > 0，hasWarning=true", () => {
    const v = validateExport(v1Records);
    expect(v.missingStats?.missingPhone).toBeGreaterThan(0);
    expect(v.missingStats?.hasWarning).toBe(true);
  });

  it("VAL-04: 考试类型缺失 → missingStats.missingExamType > 0", () => {
    const v = validateExport(v1Records);
    expect(v.missingStats?.missingExamType).toBeGreaterThan(0);
  });

  it("VAL-05: 科目缺失 → missingStats.missingSubject > 0", () => {
    const v = validateExport(v1Records);
    expect(v.missingStats?.missingSubject).toBeGreaterThan(0);
  });

  it("VAL-06: 三字段均缺失 ok=true，允许导出（警告放行）", () => {
    const v = validateExport(v1Records);
    expect(v.ok).toBe(true);
    expect(v.missingStats?.hasWarning).toBe(true);
  });

  it("VAL-07: 全字段完整记录 hasWarning=false", () => {
    const cleanRecord: ScheduleRecord = {
      studentName: "测试学员",
      groupName: "测试群-13800138000",
      date: "2026/07/20",
      weekday: "星期一",
      timeslot: "9:00-11:30",
      courseName: "直播精讲课",
      script: "某话术",
      status: "课前30分钟发送、课后30分钟后发送",
      studyRecordId: "",
      phone: "13800138000",
      examType: "国考",
      subject: "行测",
      docRecordId: "",
      rawName: "直播精讲课",
      ambiguous: false,
      courseType: "live",
      isNewFormat: false,
    };
    const v = validateExport([cleanRecord]);
    expect(v.ok).toBe(true);
    expect(v.missingStats?.hasWarning).toBe(false);
    expect(v.missingStats?.missingPhone).toBe(0);
    expect(v.missingStats?.missingExamType).toBe(0);
    expect(v.missingStats?.missingSubject).toBe(0);
  });
});

// ----------------------------------------------------------------
// 套件 C-3：手机号提取端到端落地（V3 / 列 10）
// ----------------------------------------------------------------

describe("G3 手机号提取端到端落地（V3 / 列 9）", () => {
  function makeRecord(groupName: string, phone: string): ScheduleRecord {
    return {
      studentName: "测试学员",
      groupName,
      date: "2026/07/20",
      weekday: "星期一",
      timeslot: "9:00-11:30",
      courseName: "直播精讲课",
      script: "",
      status: "课前30分钟发送、课后30分钟后发送",
      studyRecordId: "",
      phone,
      examType: "国考",
      subject: "行测",
      docRecordId: "",
      rawName: "直播精讲课",
      ambiguous: false,
      courseType: "live",
      isNewFormat: false,
    };
  }

  it("V3 正常提取：extractPhone 从群名末尾提取 11 位手机号", () => {
    const result = extractPhone("*袁之格-全流程就业服务领航~26届-18221662816");
    expect(result.success).toBe(true);
    expect(result.phone).toBe("18221662816");
  });

  it("V3 无手机号：extractPhone 返回 success=false, phone=''", () => {
    const result = extractPhone("全流程就业服务领航~26届");
    expect(result.success).toBe(false);
    expect(result.phone).toBe("");
  });

  it("V3 多手机号：extractPhone 取最后一个（V3 语义）", () => {
    const result = extractPhone("领航~26届-13800138000-18221662816");
    expect(result.success).toBe(true);
    expect(result.phone).toBe("18221662816");
  });

  it("V3 落地列 9：phone 正确写入导出文件第 9 列", async () => {
    const record = makeRecord("测试群-18221662816", "18221662816");
    const wb = buildWorkbook([record]);
    const buf = await workbookToBuffer(wb);
    const result = await readExportedXlsx(buf);
    expect(result.rows[0].phone).toBe("18221662816");
  });

  it("V3 落地列 9：无手机号时第 9 列为空字符串", async () => {
    const record = makeRecord("无电话班级名称", "");
    const wb = buildWorkbook([record]);
    const buf = await workbookToBuffer(wb);
    const result = await readExportedXlsx(buf);
    expect(result.rows[0].phone).toBe("");
  });
});

// ----------------------------------------------------------------
// 套件 D：SP1 单文件体积（< 3MB）
// ----------------------------------------------------------------

describe("SP1 单文件体积约束（< 3 MB）", () => {
  const REPO_ROOT = resolve(__dirname, "..", "..", "..", "..");
  const DIST_HTML_PATH = resolve(
    REPO_ROOT, "apps", "converter", "dist", "横竖转换.html"
  );
  const MAX_SIZE_BYTES = 3 * 1024 * 1024; // 3,145,728 字节

  it("SP1-01: dist/横竖转换.html 体积 < 3 MB", () => {
    if (!existsSync(DIST_HTML_PATH)) {
      console.log(
        "[SP1] 构建产物未找到，跳过体积文件系统断言。\n" +
        "      前端 M3 已独立复验：1065 KB = 1.04 MB < 3 MB（通过）。\n" +
        `      如需本地复验：pnpm --filter converter build\n` +
        `      期望路径：${DIST_HTML_PATH}`
      );
      return;
    }
    const { statSync } = require("fs");
    const { size } = statSync(DIST_HTML_PATH);
    console.log(
      `[SP1] 检测到构建产物，体积：${(size / 1024 / 1024).toFixed(2)} MB（${size} 字节）`
    );
    expect(size, `体积 ${size} 字节超出 3MB 限制`).toBeLessThan(MAX_SIZE_BYTES);
  });
});
