/**
 * 横版 Excel 解析器
 *
 * 规则依据（按编号）：
 *   P1  Sheet 选择（D4）：固定取第一个 Sheet，为空顺延
 *   P2  5 行组定位（D5）：A 列内容模式（"日期"/"时间"/时间段字符串）
 *   P3  单元格跳过（内容关键词）
 *   P4  结构行识别（纯内容关键词，不做底色识别 D6）
 *   P5  同天练习合并：当天已有正式课程时跳过纯 practice 行
 *   P6  日期：XLSX.SSF.parse_date_code → yyyy/mm/dd（D3，禁用 Date/cellDates）
 *   V1  新格式判定：连续双【】起头 + 白名单/特征关键词双重排除
 *   V2  剥离：课程名称 = 剥离前两个新标记后的内容
 *
 * 注意：
 *   - 类型识别（classifier）在 M2 实现；M1 阶段 courseType 暂置 "video" 占位，
 *     ambiguous = false；phone 在调用方填充。
 *   - parser 接受 ArrayBuffer（D2），不依赖 Node fs，双端可用。
 */

import * as XLSX from "xlsx";
import type {
  ParseResult,
  RowGroup,
  ScheduleRecord,
  LabelExtractResult,
} from "./types.js";
import {
  A_COL_DATE_MARKER,
  A_COL_WEEK_MARKER,
  COURSE_FEATURE_KEYWORDS,
  COURSE_LABEL_WHITELIST,
  isTimeslotCell,
  shouldSkipCell,
  WEEKDAY_MAP,
} from "./config.js";
import { classify } from "./classifier.js";
import { generateScripts } from "./scripts.js";

// ----------------------------------------------------------------
// 公开 API
// ----------------------------------------------------------------

/**
 * 解析横版 Excel（ArrayBuffer 输入，D2）
 *
 * @param buffer   文件的 ArrayBuffer
 * @param fileName 原始文件名（用于提取学员姓名/群名）
 * @returns ParseResult
 */
export function parseSchedule(
  buffer: ArrayBuffer,
  fileName: string
): ParseResult {
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, {
      type: "array",
      // 不开 cellDates（D3 禁用 Date 路径）
      // 不开 cellStyles（D6 不做底色识别）
    });
  } catch (e) {
    return {
      ok: false,
      error: `Excel 文件读取失败：${String(e)}`,
    };
  }

  // P1 / D4：Sheet 选择
  const { sheet, sheetName, fallback } = selectSheet(workbook);
  if (!sheet) {
    return {
      ok: false,
      error: "未找到可用的 Sheet（所有 Sheet 均为空）",
      sheetName: undefined,
    };
  }

  // 解析学员信息（从文件名提取姓名/群名）
  const { studentName, groupName } = parseFileName(fileName);

  // 解析课程记录
  let records: ScheduleRecord[];
  try {
    records = extractRecords(sheet, studentName, groupName);
  } catch (e) {
    return {
      ok: false,
      error: `解析课程记录失败：${String(e)}`,
      sheetName,
      sheetFallback: fallback,
    };
  }

  return {
    ok: true,
    sheetName,
    sheetFallback: fallback,
    student: {
      name: studentName,
      groupName,
      phone: "", // 由调用方调用 phone.ts 填充
      phoneNote: "",
      records,
    },
  };
}

// ----------------------------------------------------------------
// Sheet 选择（P1 / D4）
// ----------------------------------------------------------------

interface SheetSelection {
  sheet: XLSX.WorkSheet | null;
  sheetName: string;
  fallback: boolean;
}

function selectSheet(workbook: XLSX.WorkBook): SheetSelection {
  const names = workbook.SheetNames;
  if (names.length === 0) {
    return { sheet: null, sheetName: "", fallback: false };
  }

  // 固定取第一个 Sheet
  const firstName = names[0];
  const firstSheet = workbook.Sheets[firstName];
  if (!isSheetEmpty(firstSheet)) {
    return { sheet: firstSheet, sheetName: firstName, fallback: false };
  }

  // 第一个 Sheet 为空，顺延到第一个非空 Sheet
  for (let i = 1; i < names.length; i++) {
    const name = names[i];
    const sheet = workbook.Sheets[name];
    if (!isSheetEmpty(sheet)) {
      return { sheet, sheetName: name, fallback: true };
    }
  }

  return { sheet: null, sheetName: "", fallback: false };
}

function isSheetEmpty(sheet: XLSX.WorkSheet): boolean {
  if (!sheet) return true;
  const ref = sheet["!ref"];
  if (!ref) return true;
  // 解析范围，若只有一个单元格也算空（实测 Sheet1 有时只有 A1 占位符）
  const range = XLSX.utils.decode_range(ref);
  return (
    range.e.r - range.s.r === 0 && range.e.c - range.s.c === 0
  );
}

// ----------------------------------------------------------------
// 文件名解析（学员姓名 / 群名）
// ----------------------------------------------------------------

/**
 * 从文件名提取学员姓名和群名
 *
 * 样例文件名格式：`*袁之格-全流程就业服务领航~26届-18221662816.xlsx`
 * 规则：去掉扩展名后的全文作为群名；姓名取第一个"-"之前（去掉开头的"*"等特殊符号）
 *
 * TODO: 如果业务提供更多样例有不同格式，需要登记歧义由产品裁决。
 */
function parseFileName(fileName: string): {
  studentName: string;
  groupName: string;
} {
  // 去掉扩展名
  const groupName = fileName.replace(/\.(xlsx|xls)$/i, "").trim();

  // 姓名提取：去开头非汉字/字母数字前缀，取第一段
  // 常见前缀：* 号、空格
  const cleaned = groupName.replace(/^[^a-zA-Z一-龥]+/, "");
  const dashIdx = cleaned.indexOf("-");
  const studentName = dashIdx > -1 ? cleaned.slice(0, dashIdx) : cleaned;

  return { studentName: studentName.trim(), groupName };
}

// ----------------------------------------------------------------
// 日期转换（P6 / D3）
// ----------------------------------------------------------------

/**
 * 将 Excel 日期序列号转换为 yyyy/mm/dd 字符串（D3）
 * 禁止使用 Date 或 cellDates 路径（UTC+8 跨天偏移风险）
 */
function serialToDateString(serial: number): string {
  const parsed = XLSX.SSF.parse_date_code(serial);
  if (!parsed) return "";
  const y = parsed.y;
  const m = String(parsed.m).padStart(2, "0");
  const d = String(parsed.d).padStart(2, "0");
  return `${y}/${m}/${d}`;
}

// ----------------------------------------------------------------
// 新格式判定与标记剥离（V1 / V2 / D9）
// ----------------------------------------------------------------

/**
 * 从单元格内容提取考试类型/科目，并返回剥离后的课程名称（V1/V2）
 *
 * 新格式判定规则（D9 / PRD 3.3）：
 *   1. 以连续两个【】开头（即 "【xxx】【yyy】" 为前缀）
 *   2. 第 1 个【】内容既不命中课程标签白名单，也不含课程特征关键词
 *   → 满足则为新格式：第 1 个【】→ examType，第 2 个【】→ subject，剥离后为 cleanName
 *   → 否则旧格式：examType/subject 留空，cleanName = 原文
 */
export function extractLabels(rawName: string): LabelExtractResult {
  // 第一步：必须以 "【" 开头
  if (!rawName.startsWith("【")) {
    return { isNewFormat: false, examType: "", subject: "", cleanName: rawName };
  }

  // 第二步：找第一个【...】
  const firstEnd = rawName.indexOf("】");
  if (firstEnd === -1) {
    return { isNewFormat: false, examType: "", subject: "", cleanName: rawName };
  }

  const firstLabel = rawName.slice(1, firstEnd); // 第 1 个【】内容

  // 第三步：第 1 个【】结束后紧接第 2 个【】
  const afterFirst = rawName.slice(firstEnd + 1);
  if (!afterFirst.startsWith("【")) {
    // 单【】起头（如 `【阶段模考】-「测」`），旧格式
    return { isNewFormat: false, examType: "", subject: "", cleanName: rawName };
  }

  // 第四步：双重排除判定（V1）
  // 排除零：第 1 个【】内容为空（GAP-4 fix：空内容不能作为考试类型，按旧格式处理）
  if (firstLabel === "") {
    return { isNewFormat: false, examType: "", subject: "", cleanName: rawName };
  }
  // 排除一：第 1 个【】内容命中课程标签白名单
  if (COURSE_LABEL_WHITELIST.includes(firstLabel)) {
    return { isNewFormat: false, examType: "", subject: "", cleanName: rawName };
  }
  // 排除二：第 1 个【】内容含课程特征关键词
  const hasFeatureKeyword = COURSE_FEATURE_KEYWORDS.some((kw) =>
    firstLabel.includes(kw)
  );
  if (hasFeatureKeyword) {
    return { isNewFormat: false, examType: "", subject: "", cleanName: rawName };
  }

  // 第五步：提取第 2 个【...】
  const secondEnd = afterFirst.indexOf("】");
  if (secondEnd === -1) {
    // 第 2 个【未闭合，降级旧格式
    return { isNewFormat: false, examType: "", subject: "", cleanName: rawName };
  }
  const secondLabel = afterFirst.slice(1, secondEnd);
  const cleanName = afterFirst.slice(secondEnd + 1); // 剥离前两个标记后的内容

  return {
    isNewFormat: true,
    examType: firstLabel,
    subject: secondLabel,
    cleanName,
  };
}

// ----------------------------------------------------------------
// 5 行组定位（P2 / D5）
// ----------------------------------------------------------------

/**
 * 将 Sheet 解析为行组列表
 *
 * A 列内容模式（D5）：
 *   "日期"  → 组首行（dateRow）
 *   "时间"  → 星期行（weekRow），星期数据在 B–H 列
 *   时间段字符串 → 时段行
 *
 * 一个完整组：1 个 dateRow + 1 个 weekRow + 3 个时段行（共 5 行，顺序不固定但通常连续）
 */
function findRowGroups(
  sheet: XLSX.WorkSheet,
  range: XLSX.Range
): RowGroup[] {
  const groups: RowGroup[] = [];
  let currentGroup: Partial<RowGroup> | null = null;

  for (let r = range.s.r; r <= range.e.r; r++) {
    const aCell = sheet[XLSX.utils.encode_cell({ r, c: 0 })];
    if (!aCell) continue;

    // 获取 A 列文本值
    const aVal = getCellText(aCell);

    if (aVal === A_COL_DATE_MARKER) {
      // 遇到新的"日期"行，保存上一组（如果完整）
      if (currentGroup && isGroupComplete(currentGroup)) {
        groups.push(currentGroup as RowGroup);
      }
      currentGroup = { dateRowIdx: r, timeslotRows: [] };
      continue;
    }

    if (!currentGroup) continue;

    if (aVal === A_COL_WEEK_MARKER) {
      currentGroup.weekRowIdx = r;
      continue;
    }

    if (isTimeslotCell(aVal)) {
      currentGroup.timeslotRows = currentGroup.timeslotRows ?? [];
      currentGroup.timeslotRows.push({ rowIdx: r, timeslot: aVal.trim() });
    }
  }

  // 保存最后一组
  if (currentGroup && isGroupComplete(currentGroup)) {
    groups.push(currentGroup as RowGroup);
  }

  return groups;
}

function isGroupComplete(group: Partial<RowGroup>): boolean {
  return (
    group.dateRowIdx !== undefined &&
    group.weekRowIdx !== undefined &&
    (group.timeslotRows?.length ?? 0) > 0
  );
}

// ----------------------------------------------------------------
// 单元格文本提取工具
// ----------------------------------------------------------------

function getCellText(cell: XLSX.CellObject | undefined): string {
  if (!cell) return "";
  // 优先用格式化文本（w），其次原始值（v），类型转 string
  if (cell.w !== undefined && cell.w !== null) return String(cell.w).trim();
  if (cell.v !== undefined && cell.v !== null) return String(cell.v).trim();
  return "";
}

function getCellRaw(
  sheet: XLSX.WorkSheet,
  row: number,
  col: number
): XLSX.CellObject | undefined {
  return sheet[XLSX.utils.encode_cell({ r: row, c: col })];
}

// ----------------------------------------------------------------
// 记录提取主逻辑
// ----------------------------------------------------------------

/**
 * 从 Sheet 提取所有课程记录（含 V1/V2 新格式处理）
 *
 * P5 同天练习合并：当天已有正式课程（video/live/replay/practice_test），
 * 跳过类型为 practice 的纯刷题行。
 * M1 阶段：类型识别尚未实现（M2 才有 classifier），
 *   暂时仅标记 _rawTypeHint（不写入 courseType）；
 *   P5 在 M1 中用内容关键词做最小判断（含"刷题"且不含其他类型词视为 practice 候选）。
 */
function extractRecords(
  sheet: XLSX.WorkSheet,
  studentName: string,
  groupName: string
): ScheduleRecord[] {
  const ref = sheet["!ref"];
  if (!ref) return [];
  const range = XLSX.utils.decode_range(ref);

  const groups = findRowGroups(sheet, range);
  const records: ScheduleRecord[] = [];

  for (const group of groups) {
    // 解析日期：dateRow 中 B 列开始通常是合并单元格内的日期序列号
    // 实际日期存储：逐列读取 B–H，找到第一个数字型日期值即为该组日期
    // （样例中日期在日期行各列，但有时整行合并）
    const datesByCol = parseDateRow(sheet, group.dateRowIdx, range);

    // 解析星期行：B–H 列
    const weekdaysByCol = parseWeekdayRow(sheet, group.weekRowIdx, range);

    for (const tsRow of group.timeslotRows) {
      // 遍历 B–H 列（col 1–7）
      for (let col = 1; col <= 7; col++) {
        const cell = getCellRaw(sheet, tsRow.rowIdx, col);
        const rawText = getCellText(cell);

        // P3：跳过空值/休息/不安排/知识点巩固
        if (shouldSkipCell(rawText)) continue;

        // 获取日期
        const date = datesByCol[col] ?? "";
        if (!date) continue; // 无日期的列跳过

        // 获取星期
        const weekday = weekdaysByCol[col] ?? WEEKDAY_MAP[col] ?? "";

        // V1/V2：新格式判定与标记提取
        const labelResult = extractLabels(rawText);
        const rawName = rawText;
        const cleanName = labelResult.cleanName;

        // 科目：直接使用 extractLabels 的字面值（新格式取第2个【】内容，旧格式为空）
        const subject = labelResult.subject;

        // M2：调用 classifier 识别课程类型
        const courseType = classify(cleanName);
        const ambiguous = courseType === "ambiguous";

        // M2：生成话术
        const { script, status } = generateScripts(
          courseType,
          cleanName,
          studentName,
          tsRow.timeslot
        );

        const record: ScheduleRecord = {
          studentName,
          groupName,
          date,
          weekday,
          timeslot: tsRow.timeslot,
          courseName: cleanName,
          script,
          status,
          studyRecordId: "",
          phone: "", // 由调用方填充
          examType: labelResult.examType,
          subject,
          docRecordId: "",
          rawName,
          ambiguous,
          courseType,
          isNewFormat: labelResult.isNewFormat,
        };

        records.push(record);
      }
    }
  }

  // P5：同天练习合并（M2：基于 courseType 判断）
  return applyPracticeDedup(records);
}

// ----------------------------------------------------------------
// 日期行解析（P6 / D3）
// ----------------------------------------------------------------

/**
 * 解析日期行，返回 col → yyyy/mm/dd 的映射
 *
 * 横版样例中日期通常是合并单元格（整行合并或按周合并），
 * 用 XLSX 读取时，合并单元格只有左上角有值，其余为 undefined。
 * 策略：遇到数字类型单元格即认为是日期序列号；合并格之后的空格继承上一个日期。
 */
function parseDateRow(
  sheet: XLSX.WorkSheet,
  rowIdx: number,
  range: XLSX.Range
): Record<number, string> {
  const result: Record<number, string> = {};
  let lastDate = "";

  for (let col = 1; col <= Math.min(range.e.c, 7); col++) {
    const cell = getCellRaw(sheet, rowIdx, col);
    if (cell && cell.t === "n" && typeof cell.v === "number" && cell.v > 0) {
      // 数字型且值 > 0，视为日期序列号（D3）
      lastDate = serialToDateString(cell.v);
      result[col] = lastDate;
    } else {
      // 合并单元格或空单元格，继承上一个日期
      if (lastDate) {
        result[col] = lastDate;
      }
    }
  }

  return result;
}

// ----------------------------------------------------------------
// 星期行解析
// ----------------------------------------------------------------

function parseWeekdayRow(
  sheet: XLSX.WorkSheet,
  rowIdx: number,
  range: XLSX.Range
): Record<number, string> {
  const result: Record<number, string> = {};
  for (let col = 1; col <= Math.min(range.e.c, 7); col++) {
    const cell = getCellRaw(sheet, rowIdx, col);
    const text = getCellText(cell);
    if (text) {
      result[col] = text;
    } else {
      // 若星期行为空，降级用 WEEKDAY_MAP
      result[col] = WEEKDAY_MAP[col] ?? "";
    }
  }
  return result;
}

// ----------------------------------------------------------------
// P5 同天练习合并（最小实现）
// ----------------------------------------------------------------

/**
 * P5：同天已有正式课程时，跳过类型为 practice 的纯刷题行（M2 完整实现）
 *
 * "正式课程"（J7）：courseType ∈ video / live / replay / practice_test（含 practice_test）
 * "纯刷题行"：courseType === "practice"
 *
 * 两次遍历：第一次收集有正式课程的（学员+日期）对，第二次过滤纯刷题行。
 */
function applyPracticeDedup(records: ScheduleRecord[]): ScheduleRecord[] {
  // key = `${studentName}__${date}`
  const hasFormalCourse = new Set<string>();

  // 第一次：标记有正式课程的（学员, 日期）对
  // GAP-1 fix：用白名单判定正式课程（J7），而非取反——
  // ambiguous / practice 均不算正式课程；取反会把 ambiguous 也计入正式课程
  const FORMAL_COURSE_TYPES = new Set<string>([
    "video",
    "live",
    "replay",
    "practice_test",
  ]);
  for (const r of records) {
    if (FORMAL_COURSE_TYPES.has(r.courseType)) {
      hasFormalCourse.add(`${r.studentName}__${r.date}`);
    }
  }

  // 第二次：过滤纯刷题行
  return records.filter((r) => {
    if (r.courseType !== "practice") return true;
    const key = `${r.studentName}__${r.date}`;
    // 当天有正式课程时跳过纯刷题行
    return !hasFormalCourse.has(key);
  });
}
