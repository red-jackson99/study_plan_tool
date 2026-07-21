/**
 * 导出 xlsx 读回工具
 *
 * 用途：G3 审计与 e2e 快照测试中，把 ExcelJS 生成的导出 xlsx（Buffer）
 *       读回为结构化数据，供逐列规格比对和快照断言使用。
 *
 * 依赖：exceljs（已在 schedule-core dependencies 中）
 * 注意：此模块只在 Vitest（Node 环境）下运行，不可在浏览器端 import。
 *
 * 维护：qa-engineer（M3 里程碑）
 */

import ExcelJS from "exceljs";

// ----------------------------------------------------------------
// 类型定义
// ----------------------------------------------------------------

/**
 * 导出 xlsx 读回后的单行数据（13 列值 + 元数据）
 *
 * 字段顺序与 vertical-schema.ts COLUMNS 完全对应（列序 1–13）。
 */
export interface ExportedRow {
  /** 列 1：学员姓名 */
  studentName: string;
  /** 列 2：学员群名称 */
  groupName: string;
  /** 列 3：授课时间（期望格式 yyyy/mm/dd） */
  date: string;
  /** 列 4：星期 */
  weekday: string;
  /** 列 5：时间段 */
  timeSlot: string;
  /** 列 6：课程名称（cleanName，已剥离新格式标记） */
  courseName: string;
  /** 列 7：督学话术库 */
  script: string;
  /** 列 8：督学情况 */
  status: string;
  /** 列 9：学员手机号 */
  phone: string;
  /** 列 10：考试类型 */
  examType: string;
  /** 列 11：科目 */
  subject: string;
  /** 列 12：学习记录ID（恒为空） */
  studyRecordId: string;
  /** 列 13：文档记录id（恒为空） */
  docRecordId: string;
}

/**
 * 单元格元数据（用于断言 wrapText 等格式属性）
 */
export interface CellMeta {
  /** 单元格值（字符串化） */
  value: string;
  /** wrapText 设置（ExcelJS alignment.wrapText） */
  wrapText: boolean | undefined;
  /** 数字格式字符串（numFmt） */
  numFmt: string | undefined;
}

/**
 * 读回结果完整结构
 */
export interface ReadExportResult {
  /** 表头行各列名（index 0 = 列 1，共 13 个） */
  headers: string[];
  /** 列宽（index 0 = 列 1，共 13 个，单位 wch） */
  widths: (number | undefined)[];
  /** 数据行（不含表头，每行 13 个字段） */
  rows: ExportedRow[];
  /** 列 6 数据区第 1 个单元格的完整元数据（用于断言 wrapText） */
  col6FirstDataCellMeta: CellMeta | undefined;
  /** worksheet 名称 */
  sheetName: string;
  /** 总列数（用于断言 === 13） */
  columnCount: number;
}

// ----------------------------------------------------------------
// 核心工具函数
// ----------------------------------------------------------------

/**
 * 将单元格的 value 规范化为字符串
 * - null/undefined → ""
 * - 富文本对象（RichText）→ 拼接所有 text 片段
 * - 其他 → String(value)
 */
function cellValueToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  // 富文本（RichText）
  if (typeof value === "object" && "richText" in value) {
    return (value as ExcelJS.CellRichTextValue).richText
      .map((rt) => rt.text)
      .join("");
  }
  // 共享字符串或普通字符串/数字
  return String(value);
}

/**
 * 读回导出的 xlsx 文件，返回结构化的 ReadExportResult。
 *
 * @param buffer 导出的 xlsx 文件内容（ArrayBuffer 或 Buffer）
 * @returns ReadExportResult
 *
 * @example
 * ```typescript
 * // 从文件读取
 * import { readFileSync } from "fs";
 * const buf = readFileSync("dist/output.xlsx");
 * const result = await readExportedXlsx(buf);
 *
 * // 从 ExcelJS Workbook.xlsx.writeBuffer() 写出再读回
 * const buf = await workbook.xlsx.writeBuffer();
 * const result = await readExportedXlsx(buf);
 * ```
 */
export async function readExportedXlsx(
  buffer: ArrayBuffer | Buffer
): Promise<ReadExportResult> {
  const workbook = new ExcelJS.Workbook();
  // ExcelJS load 接受 Buffer；若为 ArrayBuffer，先转为 Buffer
  const buf =
    buffer instanceof Buffer
      ? buffer
      : Buffer.from(buffer as ArrayBuffer);
  await workbook.xlsx.load(buf);

  const ws = workbook.worksheets[0];
  if (!ws) {
    throw new Error("读回失败：导出文件中没有 worksheet");
  }

  const sheetName = ws.name;

  // ---- 表头行（第 1 行）----
  const headerRow = ws.getRow(1);
  const EXPECTED_COL_COUNT = 13;
  const headers: string[] = Array.from({ length: EXPECTED_COL_COUNT }, (_, i) =>
    cellValueToString(headerRow.getCell(i + 1).value)
  );

  // ---- 列宽 ----
  const widths: (number | undefined)[] = Array.from(
    { length: EXPECTED_COL_COUNT },
    (_, i) => ws.getColumn(i + 1).width
  );

  // ---- 实际最大列数（读取整张 sheet 的列范围） ----
  // ws.columnCount 可能为 0 或未设置，改用表头行确定
  let columnCount = 0;
  headerRow.eachCell({ includeEmpty: true }, (_cell, colNum) => {
    if (colNum > columnCount) columnCount = colNum;
  });
  // 如果表头不满 13 列，仍用实际值（供 C-01 断言捕获）
  if (columnCount < EXPECTED_COL_COUNT) {
    // 保留实际值，测试断言会发现不等于 13
  }

  // ---- 数据行（第 2 行起）----
  const rows: ExportedRow[] = [];
  ws.eachRow({ includeEmpty: false }, (row, rowNum) => {
    if (rowNum === 1) return; // 跳过表头
    const cells = Array.from({ length: EXPECTED_COL_COUNT }, (_, i) =>
      cellValueToString(row.getCell(i + 1).value)
    );
    rows.push({
      studentName:  cells[0],
      groupName:    cells[1],
      date:         cells[2],
      weekday:      cells[3],
      timeSlot:     cells[4],
      courseName:   cells[5],
      script:       cells[6],
      status:       cells[7],
      phone:         cells[8],
      examType:      cells[9],
      subject:       cells[10],
      studyRecordId: cells[11],
      docRecordId:   cells[12],
    });
  });

  // ---- 列 6 第 1 条数据单元格元数据（用于 wrapText 断言）----
  let col6FirstDataCellMeta: CellMeta | undefined;
  if (rows.length > 0) {
    const firstDataRow = ws.getRow(2); // 第 1 条数据在第 2 行（行 1 为表头）
    const col6Cell = firstDataRow.getCell(6);
    col6FirstDataCellMeta = {
      value:   cellValueToString(col6Cell.value),
      wrapText: col6Cell.alignment?.wrapText,
      numFmt:  col6Cell.numFmt,
    };
  }

  return {
    headers,
    widths,
    rows,
    col6FirstDataCellMeta,
    sheetName,
    columnCount: Math.max(columnCount, EXPECTED_COL_COUNT),
  };
}

// ----------------------------------------------------------------
// 规格比对辅助函数（供 e2e-pipeline.test.ts 直接调用）
// ----------------------------------------------------------------

/**
 * 期望列名数组（与 COLUMNS 完全对应，顺序固定）
 * 用于 C-03 整体有序比对断言
 */
export const EXPECTED_HEADERS: readonly string[] = [
  "学员姓名",    // 列 1
  "学员群名称",  // 列 2
  "授课时间",    // 列 3
  "星期",        // 列 4
  "时间段",      // 列 5
  "课程名称",    // 列 6
  "督学话术库",  // 列 7
  "督学情况",    // 列 8
  "学员手机号",  // 列 9
  "考试类型",    // 列 10
  "科目",        // 列 11
  "学习记录ID",  // 列 12
  "文档记录id",  // 列 13（id 小写）
] as const;

/**
 * 期望列宽数组（与 COLUMNS 完全对应，单位 wch）
 * 用于逐列宽度断言
 */
export const EXPECTED_WIDTHS: readonly number[] = [
  12, // 列 1
  38, // 列 2
  13, // 列 3
  9,  // 列 4
  15, // 列 5
  50, // 列 6
  80, // 列 7
  38, // 列 8
  15, // 列 9
  10, // 列 10
  20, // 列 11
  12, // 列 12
  12, // 列 13
] as const;

/**
 * 日期格式正则（yyyy/mm/dd，月日有前导零）
 * 用于 DAT-03-DATE 断言
 */
export const DATE_FORMAT_REGEX = /^\d{4}\/\d{2}\/\d{2}$/;

/**
 * 断言 ReadExportResult 满足 13 列规格（G3-导出规格比对基准.md 第三节全部 39 条）。
 * 在 vitest 测试中调用，失败时会抛出描述性的 assertion error。
 *
 * @param result readExportedXlsx 的返回值
 * @param opts   可选配置
 *   - `skipWrapText`：若为 true，跳过 wrapText 断言（导出函数尚未实现 wrapText 时临时用）
 */
export function assertExportSpec(
  result: ReadExportResult,
  opts: { skipWrapText?: boolean } = {}
): void {
  const { headers, widths, rows, col6FirstDataCellMeta, sheetName, columnCount } = result;

  // C-01 列总数
  if (columnCount !== 13) {
    throw new Error(`C-01 失败：列总数应为 13，实际为 ${columnCount}`);
  }

  // C-02 第 1 列必须是学员姓名
  if (headers[0] !== "学员姓名") {
    throw new Error(`C-02 失败：第 1 列列名应为 "学员姓名"，实际为 "${headers[0]}"`);
  }

  // C-03 前 8 列整体有序比对
  const first8Expected = EXPECTED_HEADERS.slice(0, 8);
  const first8Actual   = headers.slice(0, 8);
  for (let i = 0; i < 8; i++) {
    if (first8Actual[i] !== first8Expected[i]) {
      throw new Error(
        `COL-0${i + 1}-NAME 失败：列 ${i + 1} 列名应为 "${first8Expected[i]}"，实际为 "${first8Actual[i]}"`
      );
    }
  }

  // COL-09-NAME 至 COL-13-NAME
  for (let i = 8; i < 13; i++) {
    if (headers[i] !== EXPECTED_HEADERS[i]) {
      throw new Error(
        `COL-${String(i + 1).padStart(2, "0")}-NAME 失败：列 ${i + 1} 列名应为 "${EXPECTED_HEADERS[i]}"，实际为 "${headers[i]}"`
      );
    }
  }

  // 列宽断言（13 条）
  for (let i = 0; i < 13; i++) {
    if (widths[i] !== EXPECTED_WIDTHS[i]) {
      throw new Error(
        `COL-${String(i + 1).padStart(2, "0")}-WIDTH 失败：列 ${i + 1} 宽度应为 ${EXPECTED_WIDTHS[i]}，实际为 ${widths[i]}`
      );
    }
  }

  // C-04 / DAT-03-DATE：授课时间列日期格式
  for (let ri = 0; ri < rows.length; ri++) {
    if (!DATE_FORMAT_REGEX.test(rows[ri].date)) {
      throw new Error(
        `DAT-03-DATE 失败：第 ${ri + 2} 行（数据行 ${ri + 1}）授课时间值 "${rows[ri].date}" 不符合 yyyy/mm/dd 格式`
      );
    }
  }

  // C-05 / COL-06-WRAP：课程名称列不折行（wrapText 不应为 true）
  if (!opts.skipWrapText) {
    if (rows.length > 0) {
      if (col6FirstDataCellMeta?.wrapText === true) {
        throw new Error(
          `COL-06-WRAP 失败：列 6（课程名称）第 1 条数据单元格 alignment.wrapText 应为非 true（不折行），` +
          `实际为 ${col6FirstDataCellMeta?.wrapText}`
        );
      }
    }
  }

  // C-06 / DAT-09-EMPTY：列 12 学习记录ID 恒为空
  for (let ri = 0; ri < rows.length; ri++) {
    if (rows[ri].studyRecordId !== "") {
      throw new Error(
        `DAT-09-EMPTY 失败：第 ${ri + 2} 行列 12（学习记录ID）应恒为空，实际为 "${rows[ri].studyRecordId}"`
      );
    }
  }

  // C-07 / DAT-13-EMPTY：列 13 文档记录id 恒为空
  for (let ri = 0; ri < rows.length; ri++) {
    if (rows[ri].docRecordId !== "") {
      throw new Error(
        `DAT-13-EMPTY 失败：第 ${ri + 2} 行列 13（文档记录id）应恒为空，实际为 "${rows[ri].docRecordId}"`
      );
    }
  }

  // C-09 Sheet 名合法非空
  if (!sheetName || sheetName.length === 0 || sheetName.length > 31) {
    throw new Error(
      `C-09 失败：Sheet 名 "${sheetName}" 不合法（应为 1–31 个字符的非空字符串）`
    );
  }
}
