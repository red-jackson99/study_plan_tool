/**
 * ExcelJS 导出逻辑（M3）
 *
 * 架构铁律：
 *   - 本文件是纯 TS 领域包，不 import React、不碰 DOM
 *   - 13 列定义只来自 vertical-schema.ts，此处不复制列定义
 *   - 前 8 列一字不动（督学系统硬契约），第 1 列必须是学员姓名
 *   - 日期使用 ScheduleRecord.date 字符串（yyyy/mm/dd），不重新走 Date 路径（D3）
 *   - 课程名称列（列 6）启用 wrapText（课程名可含 \n）
 *   - 列 9（学习记录ID）/ 列 13（文档记录id）导出时恒为空，不校验
 *
 * 导出校验分级（PRD 3.5）：
 *   - ambiguous 条目 → 阻止（BlockedError，附待修正清单）
 *   - 手机号/考试类型/科目缺失 → 警告放行（返回 MissingFieldStats）
 *   - 学习记录ID / 文档记录id → 无校验
 *
 * SP1 验证结论（2026-07-18）：
 *   ExcelJS 4.x 在 vite-plugin-singlefile 下正常工作；
 *   wrapText / 列宽 / 日期格式均正确写出；
 *   单文件体积 < 3MB。
 */

import ExcelJS from "exceljs";
import { COLUMNS, COLUMN_COUNT } from "./vertical-schema.js";
import type { ScheduleRecord } from "./types.js";

// ----------------------------------------------------------------
// 校验类型
// ----------------------------------------------------------------

/** 阻止导出时抛出的错误（存在 ambiguous 记录） */
export class BlockedByAmbiguousError extends Error {
  /** 所有 ambiguous 记录（供 UI 展示待修正清单） */
  readonly ambiguousRecords: ScheduleRecord[];

  constructor(ambiguousRecords: ScheduleRecord[]) {
    super(`存在 ${ambiguousRecords.length} 条"转换失败"记录，无法导出`);
    this.name = "BlockedByAmbiguousError";
    this.ambiguousRecords = ambiguousRecords;
  }
}

/** 缺失字段统计（警告放行时返回） */
export interface MissingFieldStats {
  /** 手机号缺失的记录数 */
  missingPhone: number;
  /** 考试类型缺失的记录数 */
  missingExamType: number;
  /** 科目缺失的记录数 */
  missingSubject: number;
  /** 是否有任何缺失 */
  hasWarning: boolean;
}

/** 校验结果（通过校验后可导出） */
export interface ValidationResult {
  /** 是否通过校验（false = 阻止导出） */
  ok: boolean;
  /** 阻止原因（仅 ok=false 时存在） */
  blockedError?: BlockedByAmbiguousError;
  /** 警告统计（ok=true 时可能有警告） */
  missingStats?: MissingFieldStats;
}

// ----------------------------------------------------------------
// 公开 API：导出校验
// ----------------------------------------------------------------

/**
 * 导出前校验（PRD 3.5）
 *
 * @param records 单学员的所有课程记录
 * @returns ValidationResult
 *   - ok=false + blockedError：存在 ambiguous，阻止导出
 *   - ok=true + missingStats.hasWarning=true：有缺失字段，警告放行
 *   - ok=true + missingStats.hasWarning=false：无问题
 */
export function validateExport(records: ScheduleRecord[]): ValidationResult {
  // 第一步：检查 ambiguous（阻止级）
  const ambiguous = records.filter((r) => r.ambiguous);
  if (ambiguous.length > 0) {
    const err = new BlockedByAmbiguousError(ambiguous);
    return { ok: false, blockedError: err };
  }

  // 第二步：统计缺失字段（警告级）
  let missingPhone = 0;
  let missingExamType = 0;
  let missingSubject = 0;

  for (const r of records) {
    if (!r.phone) missingPhone++;
    if (!r.examType) missingExamType++;
    if (!r.subject) missingSubject++;
  }

  const hasWarning =
    missingPhone > 0 || missingExamType > 0 || missingSubject > 0;

  return {
    ok: true,
    missingStats: {
      missingPhone,
      missingExamType,
      missingSubject,
      hasWarning,
    },
  };
}

// ----------------------------------------------------------------
// 公开 API：构建 ExcelJS Workbook
// ----------------------------------------------------------------

/**
 * 将一个学员的课程记录列表构建为 ExcelJS Workbook
 *
 * 本函数是纯逻辑，不写文件、不触碰 DOM，可在 Node 与浏览器环境中运行。
 *
 * 调用方须先通过 validateExport() 校验（ambiguous 记录须修正后再调用），
 * 此函数不再重复阻止校验（调用方自行保证）。
 *
 * 列顺序/列名/列宽/wrapText 全部来自 vertical-schema.ts（铁律 2）。
 *
 * @param records 单学员课程记录（已通过校验）
 * @param sheetName 工作表名称（默认 "竖版课表"）
 * @returns ExcelJS.Workbook
 */
export function buildWorkbook(
  records: ScheduleRecord[],
  sheetName = "竖版课表"
): ExcelJS.Workbook {
  // 编译期断言：列数必须为 13
  const _check: 13 = COLUMN_COUNT as 13;
  void _check;

  const wb = new ExcelJS.Workbook();
  wb.creator = "课表转换工具";
  wb.created = new Date();

  const ws = wb.addWorksheet(sheetName);

  // ------ 设置列宽 + 表头 ------
  ws.columns = COLUMNS.map((col) => ({
    header: col.name,
    key: col.field,
    width: col.width,
  }));

  // GAP-G3-01 fix：ExcelJS 4.x 内部常量 DEFAULT_COLUMN_WIDTH = 9。
  // 批量 ws.columns 设置后，宽度 === 9 的列 column.isCustomWidth 返回 false，
  // 导致 Column.toModel() 把该列判定为 isDefault=true 并跳过，
  // 最终 xlsx XML 不输出 <col> 元素，读回 column.width 为 undefined。
  //
  // 修复：对所有列设置一个空 style.font（{} 为 truthy，触发 isDefault=false），
  // 使 ExcelJS 序列化时强制写出所有 <col customWidth="1" width="..." />。
  // 空 font 对象不改变任何显示格式，无副作用。
  for (const col of COLUMNS) {
    const excelCol = ws.getColumn(col.index);
    // 保留已有 style（如有），合并入 font: {}
    excelCol.style = { ...excelCol.style, font: excelCol.style?.font ?? {} };
    // 再次赋宽度（确保 ws.columns 批量设置后宽度未被重置）
    excelCol.width = col.width;
  }

  // ------ 表头行样式 ------
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true };
  headerRow.commit();

  // ------ 数据行 ------
  for (const record of records) {
    const rowValues: Record<string, string> = {};

    for (const col of COLUMNS) {
      // 列 9（studyRecordId）和列 13（docRecordId）恒为空（PRD 3.1）
      if (col.field === "studyRecordId" || col.field === "docRecordId") {
        rowValues[col.field] = "";
        continue;
      }
      // 其余列从 record 取值（类型安全转 string，undefined 置空）
      const val = (record as unknown as Record<string, unknown>)[col.field];
      rowValues[col.field] = val != null ? String(val) : "";
    }

    const row = ws.addRow(rowValues);

    // 课程名称列（列 6，field = "courseName"）启用 wrapText（含 \n）
    const courseNameCell = row.getCell("courseName");
    courseNameCell.alignment = { wrapText: true, vertical: "top" };

    // 列 9 和列 13（恒为空、不可编辑）无特殊样式（UI 层置灰，导出后普通空格）
    row.commit();
  }

  return wb;
}

// ----------------------------------------------------------------
// 公开 API：Workbook → ArrayBuffer
// ----------------------------------------------------------------

/**
 * 将 ExcelJS Workbook 序列化为 ArrayBuffer（可直接传给 Blob 下载）
 *
 * 此函数在浏览器中使用 ExcelJS 的 xlsx.writeBuffer()，
 * 无需 Node.js fs 模块。
 */
export async function workbookToBuffer(
  wb: ExcelJS.Workbook
): Promise<ArrayBuffer> {
  // ExcelJS 4.x writeBuffer() 在浏览器返回 ArrayBuffer，在 Node 返回 Buffer（Uint8Array 子类）
  // 使用 unknown 中转避免 TS 误判联合类型为 never
  const buf = (await wb.xlsx.writeBuffer()) as unknown;
  if (buf instanceof ArrayBuffer) {
    return buf;
  }
  // Node Buffer / Uint8Array 路径
  if (buf instanceof Uint8Array) {
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  }
  // 兜底：尝试 ArrayBuffer 转换
  throw new Error("workbookToBuffer: 未知的 writeBuffer 返回类型");
}
