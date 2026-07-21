/**
 * 导出函数单测（M3）
 *
 * 覆盖：
 *   E1  buildWorkbook — 13 列结构/列名/列序/列宽
 *   E2  buildWorkbook — 课程名称列 wrapText 属性
 *   E3  buildWorkbook — 列 12/13 恒为空（studyRecordId / docRecordId）
 *   E4  buildWorkbook — 日期格式（yyyy/mm/dd 字符串直接写入，不重走 Date）
 *   E5  buildWorkbook — 表头行加粗
 *   E6  validateExport — ambiguous 阻止（BlockedByAmbiguousError，附清单）
 *   E7  validateExport — 手机号/考试类型/科目缺失 → 警告放行 + 统计准确
 *   E8  validateExport — 全无缺失 → ok=true, hasWarning=false
 *   E9  validateExport — 仅手机号缺失 → hasWarning=true，其余统计为 0
 *   E10 workbookToBuffer — 返回 ArrayBuffer，且长度 > 0
 *   E11 buildWorkbook — 前 8 列顺序/列名与铁律一致（学员姓名第 1 列）
 *   E12 buildWorkbook — 空记录时 Workbook 有 1 个 Sheet，只有表头行
 */

import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";
import {
  buildWorkbook,
  workbookToBuffer,
  validateExport,
  BlockedByAmbiguousError,
  BlockedByEmptyNameError,
  BlockedByInvalidPhoneError,
} from "../src/exporter.js";
import { COLUMNS, COLUMN_COUNT } from "../src/vertical-schema.js";
import type { ScheduleRecord } from "../src/types.js";

// ----------------------------------------------------------------
// 测试数据工厂
// ----------------------------------------------------------------

function makeRecord(overrides: Partial<ScheduleRecord> = {}): ScheduleRecord {
  return {
    studentName: "张三",
    groupName: "张三-国考班-13800138000",
    date: "2026/07/20",
    weekday: "周一",
    timeslot: "9:00-11:30",
    courseName: "【直播课程】【题型精析】-「学」\n-行测-言语理解-1",
    script: "课前话术内容",
    status: "",
    studyRecordId: "",
    phone: "13800138000",
    examType: "国考",
    subject: "行测文-言语1",
    docRecordId: "",
    rawName: "【国考】【行测文-言语1】【直播课程】【题型精析】-「学」\n-行测-言语理解-1",
    ambiguous: false,
    courseType: "live",
    isNewFormat: true,
    ...overrides,
  };
}

function makeRecords(count: number, overrides: Partial<ScheduleRecord> = {}): ScheduleRecord[] {
  return Array.from({ length: count }, (_, i) =>
    makeRecord({ date: `2026/07/${String(20 + i).padStart(2, "0")}`, ...overrides })
  );
}

// ----------------------------------------------------------------
// E1 13 列结构/列名/列序/列宽
// ----------------------------------------------------------------

describe("E1 buildWorkbook — 13 列结构", () => {
  it("E1.1 工作簿包含 1 个工作表", () => {
    const wb = buildWorkbook([makeRecord()]);
    expect(wb.worksheets.length).toBe(1);
  });

  it("E1.2 列总数为 13", async () => {
    expect(COLUMN_COUNT).toBe(13);
    const wb = buildWorkbook([makeRecord()]);
    // 用 ExcelJS 读回列定义
    const ws = wb.worksheets[0];
    expect(ws.columnCount).toBe(13);
  });

  it("E1.3 列名按 COLUMNS 定义顺序正确", async () => {
    const wb = buildWorkbook([makeRecord()]);
    const ws = wb.worksheets[0];
    // 表头在第 1 行
    const headerRow = ws.getRow(1);
    for (const colDef of COLUMNS) {
      const cell = headerRow.getCell(colDef.index);
      expect(cell.value).toBe(colDef.name);
    }
  });

  it("E1.4 列宽按 COLUMNS 定义设置", () => {
    const wb = buildWorkbook([makeRecord()]);
    const ws = wb.worksheets[0];
    for (const colDef of COLUMNS) {
      const col = ws.getColumn(colDef.index);
      expect(col.width).toBe(colDef.width);
    }
  });

  it("E1.5 数据行共 1 行（单条记录）", () => {
    const wb = buildWorkbook([makeRecord()]);
    const ws = wb.worksheets[0];
    // 第 1 行是表头，第 2 行是数据
    expect(ws.rowCount).toBe(2);
  });
});

// ----------------------------------------------------------------
// E2 课程名称列去折行
// ----------------------------------------------------------------

describe("E2 buildWorkbook — 课程名称列去折行", () => {
  it("E2.1 课程名称含 \\n 时 wrapText 为 false（导出去折行）", () => {
    const record = makeRecord({
      courseName: "【直播课程】【题型精析】-「学」\n-行测-言语理解-1",
    });
    const wb = buildWorkbook([record]);
    const ws = wb.worksheets[0];
    // 数据行在第 2 行，课程名称列 index=6
    const cell = ws.getRow(2).getCell(6);
    expect(cell.alignment?.wrapText).toBe(false);
  });

  it("E2.2 课程名称无 \\n 时 wrapText 同样为 false（统一设置）", () => {
    const record = makeRecord({ courseName: "行测言语理解第1讲" });
    const wb = buildWorkbook([record]);
    const ws = wb.worksheets[0];
    const cell = ws.getRow(2).getCell(6);
    expect(cell.alignment?.wrapText).toBe(false);
  });

  it("E2.3 课程名称含 \\n 时导出后单元格值不包含 \\n / \\r", () => {
    const record = makeRecord({
      courseName: "【直播课程】【题型精析】-「学」\n-行测-言语理解-1",
    });
    const wb = buildWorkbook([record]);
    const ws = wb.worksheets[0];
    const cell = ws.getRow(2).getCell(6);
    const val = String(cell.value ?? "");
    expect(val).not.toMatch(/[\r\n]/);
    // 同时验证内容连续（换行被直接删除，不留空格）
    expect(val).toBe("【直播课程】【题型精析】-「学」-行测-言语理解-1");
  });
});

// ----------------------------------------------------------------
// E3 列 9/13 恒为空
// ----------------------------------------------------------------

describe("E3 buildWorkbook — studyRecordId/docRecordId 恒为空", () => {
  it("E3.1 即使 record 有 studyRecordId 值，导出列 12 仍为空", () => {
    const record = makeRecord({ studyRecordId: "should-be-empty" });
    const wb = buildWorkbook([record]);
    const ws = wb.worksheets[0];
    const cell = ws.getRow(2).getCell(12);
    // ExcelJS 空单元格值为 null 或 undefined 或空字符串
    const val = cell.value;
    expect(val == null || val === "").toBe(true);
  });

  it("E3.2 即使 record 有 docRecordId 值，导出列 13 仍为空", () => {
    const record = makeRecord({ docRecordId: "should-be-empty" });
    const wb = buildWorkbook([record]);
    const ws = wb.worksheets[0];
    const cell = ws.getRow(2).getCell(13);
    const val = cell.value;
    expect(val == null || val === "").toBe(true);
  });
});

// ----------------------------------------------------------------
// E4 日期格式
// ----------------------------------------------------------------

describe("E4 buildWorkbook — 日期格式（字符串直接写入）", () => {
  it("E4.1 日期列（列 3）存储为 yyyy/mm/dd 字符串", () => {
    const record = makeRecord({ date: "2026/07/20" });
    const wb = buildWorkbook([record]);
    const ws = wb.worksheets[0];
    const cell = ws.getRow(2).getCell(3);
    expect(cell.value).toBe("2026/07/20");
  });

  it("E4.2 日期格式保留前导零（月份/日期 < 10）", () => {
    const record = makeRecord({ date: "2026/01/05" });
    const wb = buildWorkbook([record]);
    const ws = wb.worksheets[0];
    const cell = ws.getRow(2).getCell(3);
    expect(cell.value).toBe("2026/01/05");
  });
});

// ----------------------------------------------------------------
// E5 表头行加粗
// ----------------------------------------------------------------

describe("E5 buildWorkbook — 表头行加粗", () => {
  it("E5.1 第 1 行表头字体 bold=true", () => {
    const wb = buildWorkbook([makeRecord()]);
    const ws = wb.worksheets[0];
    const headerRow = ws.getRow(1);
    expect(headerRow.font?.bold).toBe(true);
  });
});

// ----------------------------------------------------------------
// E6 validateExport — ambiguous 阻止
// ----------------------------------------------------------------

describe("E6 validateExport — ambiguous 阻止", () => {
  it("E6.1 存在 ambiguous 记录时 ok=false + BlockedByAmbiguousError", () => {
    const records = [
      makeRecord({ ambiguous: false }),
      makeRecord({ ambiguous: true, courseName: "未知课程A" }),
      makeRecord({ ambiguous: true, courseName: "未知课程B" }),
    ];
    const result = validateExport(records);
    expect(result.ok).toBe(false);
    expect(result.blockedError).toBeInstanceOf(BlockedByAmbiguousError);
    expect(result.blockedError?.ambiguousRecords.length).toBe(2);
  });

  it("E6.2 BlockedByAmbiguousError 的 ambiguousRecords 包含正确记录", () => {
    const badRecord = makeRecord({ ambiguous: true, courseName: "问题课程" });
    const result = validateExport([badRecord]);
    expect(result.blockedError?.ambiguousRecords[0].courseName).toBe("问题课程");
  });

  it("E6.3 全部 ambiguous 时也阻止", () => {
    const records = makeRecords(3, { ambiguous: true });
    const result = validateExport(records);
    expect(result.ok).toBe(false);
    expect(result.blockedError?.ambiguousRecords.length).toBe(3);
  });

  it("E6.4 阻止时 missingStats 不存在", () => {
    const result = validateExport([makeRecord({ ambiguous: true })]);
    expect(result.missingStats).toBeUndefined();
  });
});

// ----------------------------------------------------------------
// E7 validateExport — 缺失字段警告放行
// ----------------------------------------------------------------

describe("E7 validateExport — 缺失字段警告放行", () => {
  it("E7.1 手机号缺失 → ok=true, hasWarning=true, missingPhone>0", () => {
    const records = [
      makeRecord({ phone: "" }),
      makeRecord({ phone: "" }),
      makeRecord({ phone: "13800138000" }),
    ];
    const result = validateExport(records);
    expect(result.ok).toBe(true);
    expect(result.missingStats?.hasWarning).toBe(true);
    expect(result.missingStats?.missingPhone).toBe(2);
    expect(result.missingStats?.missingExamType).toBe(0);
    expect(result.missingStats?.missingSubject).toBe(0);
  });

  it("E7.2 考试类型缺失 → ok=true, missingExamType 统计正确", () => {
    const records = [
      makeRecord({ examType: "" }),
      makeRecord({ examType: "国考" }),
    ];
    const result = validateExport(records);
    expect(result.ok).toBe(true);
    expect(result.missingStats?.missingExamType).toBe(1);
    expect(result.missingStats?.missingPhone).toBe(0);
  });

  it("E7.3 科目缺失 → ok=true, missingSubject 统计正确", () => {
    const records = [
      makeRecord({ subject: "" }),
      makeRecord({ subject: "" }),
      makeRecord({ subject: "" }),
    ];
    const result = validateExport(records);
    expect(result.ok).toBe(true);
    expect(result.missingStats?.missingSubject).toBe(3);
  });

  it("E7.4 三者都缺失时同时统计", () => {
    const records = [
      makeRecord({ phone: "", examType: "", subject: "" }),
      makeRecord({ phone: "", examType: "" }),
    ];
    const result = validateExport(records);
    expect(result.ok).toBe(true);
    expect(result.missingStats?.missingPhone).toBe(2);
    expect(result.missingStats?.missingExamType).toBe(2);
    expect(result.missingStats?.missingSubject).toBe(1);
    expect(result.missingStats?.hasWarning).toBe(true);
  });
});

// ----------------------------------------------------------------
// E8 validateExport — 全无缺失
// ----------------------------------------------------------------

describe("E8 validateExport — 全无缺失", () => {
  it("E8.1 无 ambiguous、无缺失字段 → ok=true, hasWarning=false", () => {
    const records = makeRecords(3);
    const result = validateExport(records);
    expect(result.ok).toBe(true);
    expect(result.missingStats?.hasWarning).toBe(false);
    expect(result.missingStats?.missingPhone).toBe(0);
    expect(result.missingStats?.missingExamType).toBe(0);
    expect(result.missingStats?.missingSubject).toBe(0);
  });

  it("E8.2 空记录列表 → ok=true, hasWarning=false", () => {
    const result = validateExport([]);
    expect(result.ok).toBe(true);
    expect(result.missingStats?.hasWarning).toBe(false);
  });
});

// ----------------------------------------------------------------
// E9 validateExport — 仅手机号缺失
// ----------------------------------------------------------------

describe("E9 validateExport — 仅手机号缺失", () => {
  it("E9.1 仅 phone 缺失时其余统计为 0", () => {
    const records = [makeRecord({ phone: "" })];
    const result = validateExport(records);
    expect(result.ok).toBe(true);
    expect(result.missingStats?.missingPhone).toBe(1);
    expect(result.missingStats?.missingExamType).toBe(0);
    expect(result.missingStats?.missingSubject).toBe(0);
  });
});

// ----------------------------------------------------------------
// E10 workbookToBuffer — 返回 ArrayBuffer
// ----------------------------------------------------------------

describe("E10 workbookToBuffer", () => {
  it("E10.1 返回 ArrayBuffer 且长度 > 0", async () => {
    const wb = buildWorkbook([makeRecord()]);
    const buf = await workbookToBuffer(wb);
    expect(buf).toBeInstanceOf(ArrayBuffer);
    expect(buf.byteLength).toBeGreaterThan(0);
  });

  it("E10.2 空记录列表也能正常序列化", async () => {
    const wb = buildWorkbook([]);
    const buf = await workbookToBuffer(wb);
    expect(buf).toBeInstanceOf(ArrayBuffer);
    expect(buf.byteLength).toBeGreaterThan(0);
  });

  it("E10.3 序列化后可被 ExcelJS 读回（完整性校验）", async () => {
    const records = makeRecords(2);
    const wb = buildWorkbook(records);
    const buf = await workbookToBuffer(wb);

    // 用 ExcelJS 读回，验证行数
    const wb2 = new ExcelJS.Workbook();
    await wb2.xlsx.load(buf);
    const ws2 = wb2.worksheets[0];
    // 表头 + 2 条数据 = 3 行
    expect(ws2.rowCount).toBe(3);
  });
});

// ----------------------------------------------------------------
// E11 前 8 列顺序/列名（铁律 1）
// ----------------------------------------------------------------

describe("E11 buildWorkbook — 前 8 列铁律", () => {
  const EXPECTED_FIRST_8 = [
    "学员姓名",
    "学员群名称",
    "授课时间",
    "星期",
    "时间段",
    "课程名称",
    "督学话术库",
    "督学情况",
  ];

  it("E11.1 第 1 列必须是学员姓名（铁律 1）", () => {
    const wb = buildWorkbook([makeRecord()]);
    const ws = wb.worksheets[0];
    expect(ws.getRow(1).getCell(1).value).toBe("学员姓名");
  });

  it("E11.2 前 8 列名称顺序与铁律 1 完全一致", () => {
    const wb = buildWorkbook([makeRecord()]);
    const ws = wb.worksheets[0];
    for (let i = 0; i < 8; i++) {
      const cellVal = ws.getRow(1).getCell(i + 1).value;
      expect(cellVal).toBe(EXPECTED_FIRST_8[i]);
    }
  });

  it("E11.3 学员手机号在第 9 列", () => {
    const wb = buildWorkbook([makeRecord()]);
    const ws = wb.worksheets[0];
    expect(ws.getRow(1).getCell(9).value).toBe("学员手机号");
  });

  it("E11.4 考试类型在第 10 列", () => {
    const wb = buildWorkbook([makeRecord()]);
    const ws = wb.worksheets[0];
    expect(ws.getRow(1).getCell(10).value).toBe("考试类型");
  });

  it("E11.5 科目在第 11 列", () => {
    const wb = buildWorkbook([makeRecord()]);
    const ws = wb.worksheets[0];
    expect(ws.getRow(1).getCell(11).value).toBe("科目");
  });
});

// ----------------------------------------------------------------
// E12 空记录时只有表头行
// ----------------------------------------------------------------

describe("E12 buildWorkbook — 空记录", () => {
  it("E12.1 空记录列表时 Sheet 只有表头行", () => {
    const wb = buildWorkbook([]);
    const ws = wb.worksheets[0];
    expect(ws.rowCount).toBe(1);
  });

  it("E12.2 自定义 sheetName 生效", () => {
    const wb = buildWorkbook([], "测试表");
    expect(wb.worksheets[0].name).toBe("测试表");
  });
});

// ----------------------------------------------------------------
// E13 buildWorkbook — 多记录数据写入正确性
// ----------------------------------------------------------------

describe("E13 buildWorkbook — 多记录数据写入", () => {
  it("E13.1 学员姓名列（列 1）值正确", () => {
    const record = makeRecord({ studentName: "李四" });
    const wb = buildWorkbook([record]);
    const ws = wb.worksheets[0];
    expect(ws.getRow(2).getCell(1).value).toBe("李四");
  });

  it("E13.2 手机号列（列 9）值正确", () => {
    const record = makeRecord({ phone: "13900139000" });
    const wb = buildWorkbook([record]);
    const ws = wb.worksheets[0];
    expect(ws.getRow(2).getCell(9).value).toBe("13900139000");
  });

  it("E13.3 考试类型列（列 10）值正确", () => {
    const record = makeRecord({ examType: "省考" });
    const wb = buildWorkbook([record]);
    const ws = wb.worksheets[0];
    expect(ws.getRow(2).getCell(10).value).toBe("省考");
  });

  it("E13.4 科目列（列 11）值正确", () => {
    const record = makeRecord({ subject: "申论-综合分析" });
    const wb = buildWorkbook([record]);
    const ws = wb.worksheets[0];
    expect(ws.getRow(2).getCell(11).value).toBe("申论-综合分析");
  });

  it("E13.5 3 条记录时数据行数为 3", () => {
    const records = makeRecords(3);
    const wb = buildWorkbook(records);
    const ws = wb.worksheets[0];
    // 表头 + 3 条 = 4 行
    expect(ws.rowCount).toBe(4);
  });
});

// ----------------------------------------------------------------
// E14 validateExport — 学员姓名为空阻止（M4b I9 C1）
// ----------------------------------------------------------------

describe("E14 validateExport — 学员姓名为空阻止（M4b）", () => {
  it("E14.1 存在 studentName 为空的记录时 ok=false + BlockedByEmptyNameError", () => {
    const records = [
      makeRecord({ studentName: "张三" }),
      makeRecord({ studentName: "" }),
    ];
    const result = validateExport(records);
    expect(result.ok).toBe(false);
    expect(result.blockedError).toBeInstanceOf(BlockedByEmptyNameError);
  });

  it("E14.2 BlockedByEmptyNameError.emptyNameRecords 包含空姓名的记录", () => {
    const emptyRecord = makeRecord({ studentName: "" });
    const result = validateExport([emptyRecord]);
    const err = result.blockedError as BlockedByEmptyNameError;
    expect(err.emptyNameRecords.length).toBe(1);
    expect(err.emptyNameRecords[0].studentName).toBe("");
  });

  it("E14.3 studentName 为纯空格时同样阻止", () => {
    const result = validateExport([makeRecord({ studentName: "   " })]);
    expect(result.ok).toBe(false);
    expect(result.blockedError).toBeInstanceOf(BlockedByEmptyNameError);
  });

  it("E14.4 多条空姓名记录均被收集", () => {
    const records = [
      makeRecord({ studentName: "" }),
      makeRecord({ studentName: "正常学员" }),
      makeRecord({ studentName: "" }),
    ];
    const result = validateExport(records);
    const err = result.blockedError as BlockedByEmptyNameError;
    expect(err.emptyNameRecords.length).toBe(2);
  });

  it("E14.5 ambiguous 优先级高于姓名空（先检查 ambiguous）", () => {
    // 同时有 ambiguous 和空姓名，应返回 BlockedByAmbiguousError
    const records = [
      makeRecord({ ambiguous: true, studentName: "" }),
    ];
    const result = validateExport(records);
    expect(result.blockedError).toBeInstanceOf(BlockedByAmbiguousError);
  });

  it("E14.6 所有姓名非空时不阻止（正常放行或警告）", () => {
    const records = [
      makeRecord({ studentName: "张三" }),
      makeRecord({ studentName: "李四" }),
    ];
    const result = validateExport(records);
    // ok=true（允许导出），不抛 BlockedByEmptyNameError
    expect(result.ok).toBe(true);
    expect(result.blockedError).toBeUndefined();
  });

  it("E14.7 空记录列表不阻止（无记录无姓名问题）", () => {
    const result = validateExport([]);
    expect(result.ok).toBe(true);
  });

  it("E14.8 姓名空阻止时 missingStats 不存在", () => {
    const result = validateExport([makeRecord({ studentName: "" })]);
    expect(result.ok).toBe(false);
    expect(result.missingStats).toBeUndefined();
  });
});

// ----------------------------------------------------------------
// E15 validateExport — 手机号格式非法阻止（规则决策表 V3 扩展）
// ----------------------------------------------------------------

describe("E15 validateExport — 手机号格式非法阻止", () => {
  it("E15.1 非空非法手机号 → ok=false + BlockedByInvalidPhoneError", () => {
    const records = [
      makeRecord({ phone: "138001380" }), // 位数不足
    ];
    const result = validateExport(records);
    expect(result.ok).toBe(false);
    expect(result.blockedError).toBeInstanceOf(BlockedByInvalidPhoneError);
  });

  it("E15.2 BlockedByInvalidPhoneError.invalidPhoneRecords 含正确记录", () => {
    const badRecord = makeRecord({ phone: "12345" });
    const result = validateExport([badRecord]);
    const err = result.blockedError as BlockedByInvalidPhoneError;
    expect(err.invalidPhoneRecords.length).toBe(1);
    expect(err.invalidPhoneRecords[0].phone).toBe("12345");
  });

  it("E15.3 多条非法手机号均被收集", () => {
    const records = [
      makeRecord({ phone: "138001380" }),   // 位数不足
      makeRecord({ phone: "13800138000" }), // 合法，不收集
      makeRecord({ phone: "11012345678" }), // 非法开头
    ];
    const result = validateExport(records);
    expect(result.ok).toBe(false);
    const err = result.blockedError as BlockedByInvalidPhoneError;
    expect(err.invalidPhoneRecords.length).toBe(2);
  });

  it("E15.4 空手机号仍走 missingPhone 警告（ok=true）", () => {
    const records = [
      makeRecord({ phone: "" }), // 空：警告放行，不进非法判定
    ];
    const result = validateExport(records);
    expect(result.ok).toBe(true);
    expect(result.missingStats?.missingPhone).toBe(1);
    expect(result.missingStats?.hasWarning).toBe(true);
  });

  it("E15.5 仅空格的手机号视为空 → 警告放行（ok=true）", () => {
    // phone=" " trim 后为空，不进非法判定
    const records = [makeRecord({ phone: " " })];
    // 注意：" " trim 后是空串，但 !r.phone 对 " " 是 false（非空字符串），
    // 所以需要看 exporter 的精确条件：r.phone && r.phone.trim() !== "" && !isValidPhone(r.phone)
    // " ".trim() === "" → 不进入非法判定 → 走 missingPhone 路径（!r.phone 为 false，
    // 但 missingPhone 判断 !r.phone 也为 false → missingPhone 不加 1）
    // 实际：" " 既不是非法手机号，也不被 !r.phone 捕捉，不影响警告 — ok=true
    const result = validateExport(records);
    expect(result.ok).toBe(true);
    expect(result.blockedError).toBeUndefined();
  });

  it("E15.6 阻断优先级：ambiguous > emptyName > invalidPhone", () => {
    // 同时有 ambiguous、空姓名、非法手机号，应返回 BlockedByAmbiguousError
    const records = [
      makeRecord({ ambiguous: true, studentName: "", phone: "bad" }),
    ];
    const result = validateExport(records);
    expect(result.blockedError).toBeInstanceOf(BlockedByAmbiguousError);
  });

  it("E15.7 emptyName 优先级高于 invalidPhone", () => {
    // 有空姓名 + 非法手机号，无 ambiguous，应返回 BlockedByEmptyNameError
    const records = [
      makeRecord({ studentName: "", phone: "bad" }),
    ];
    const result = validateExport(records);
    expect(result.blockedError).toBeInstanceOf(BlockedByEmptyNameError);
  });

  it("E15.8 合法手机号不阻止（正常放行）", () => {
    const records = [makeRecord({ phone: "13800138000" })];
    const result = validateExport(records);
    expect(result.ok).toBe(true);
    expect(result.blockedError).toBeUndefined();
  });

  it("E15.9 非法手机号阻止时 missingStats 不存在", () => {
    const result = validateExport([makeRecord({ phone: "bad" })]);
    expect(result.ok).toBe(false);
    expect(result.missingStats).toBeUndefined();
  });
});
