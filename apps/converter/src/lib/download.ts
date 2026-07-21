/**
 * 导出下载工具（converter UI 层，可碰 DOM / Blob）
 *
 * 单学员下载：downloadStudent()
 * 多学员 ZIP：downloadAllZip()
 *   降级策略：JSZip 失败时改为逐个下载（间隔 400ms）
 *
 * 反馈5（J27 / F1–F3）：
 *   - 文件名 = `${sanitizeFileName(studentName)}.xlsx`（去掉旧的"-竖版课表"后缀）
 *   - sanitizeFileName：非法字符 \ / : * ? " < > | → _ ，再 trim
 *   - ZIP 内多学员同名去重：`base.xlsx` / `base(2).xlsx` / `base(3).xlsx`
 *
 * 本文件只封装下载副作用，不含任何解析/识别/话术/校验逻辑。
 */

import JSZip from "jszip";
import { buildWorkbook, workbookToBuffer } from "schedule-core";
import type { ScheduleRecord } from "schedule-core";

// ----------------------------------------------------------------
// 工具：文件名净化（反馈5 / F1）
// ----------------------------------------------------------------

/**
 * 净化文件名：将 Windows/POSIX 文件名非法字符替换为下划线
 * 非法字符：\ / : * ? " < > |
 */
export function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, "_").trim();
}

// ----------------------------------------------------------------
// 工具：触发浏览器下载
// ----------------------------------------------------------------

function triggerDownload(buffer: ArrayBuffer, filename: string): void {
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ----------------------------------------------------------------
// 公开 API：单学员下载
// ----------------------------------------------------------------

/**
 * 下载单个学员的竖版 Excel
 *
 * @param studentName 学员姓名（用于文件名）
 * @param records     该学员已通过校验的课程记录
 */
export async function downloadStudent(
  studentName: string,
  records: ScheduleRecord[]
): Promise<void> {
  const wb = buildWorkbook(records);
  const buffer = await workbookToBuffer(wb);
  // 反馈5 F1：文件名 = 净化后的姓名.xlsx（去掉旧的"-竖版课表"后缀）
  const filename = `${sanitizeFileName(studentName)}.xlsx`;
  triggerDownload(buffer, filename);
}

// ----------------------------------------------------------------
// 公开 API：多学员 ZIP 下载（含降级）
// ----------------------------------------------------------------

/**
 * 将多个学员的竖版 Excel 打包成 ZIP 下载
 *
 * 降级策略：
 *   1. 优先使用 JSZip 打包成单个 zip 文件；
 *   2. JSZip 失败（内存不足、浏览器限制等）→ 降级为逐个下载，间隔 400ms。
 *
 * @param students 学员列表（每项包含姓名和记录）
 * @param zipName  ZIP 文件名（默认 "课表导出.zip"）
 */
export async function downloadAllZip(
  students: Array<{ studentName: string; records: ScheduleRecord[] }>,
  zipName = "课表导出.zip"
): Promise<void> {
  if (students.length === 0) return;

  // 单学员直接下载，不打 zip
  if (students.length === 1) {
    await downloadStudent(students[0].studentName, students[0].records);
    return;
  }

  try {
    await zipAndDownload(students, zipName);
  } catch (zipError) {
    console.warn("[download] JSZip 打包失败，降级为逐个下载", zipError);
    await fallbackDownloadOne(students);
  }
}

// ----------------------------------------------------------------
// 内部：JSZip 打包
// ----------------------------------------------------------------

async function zipAndDownload(
  students: Array<{ studentName: string; records: ScheduleRecord[] }>,
  zipName: string
): Promise<void> {
  const zip = new JSZip();

  // 反馈5 F3：ZIP 内同名去重，base.xlsx / base(2).xlsx / base(3).xlsx
  const nameCountMap = new Map<string, number>();

  for (const { studentName, records } of students) {
    const wb = buildWorkbook(records);
    const buffer = await workbookToBuffer(wb);
    const base = sanitizeFileName(studentName);
    // 计数去重
    const count = nameCountMap.get(base) ?? 0;
    nameCountMap.set(base, count + 1);
    const filename = count === 0 ? `${base}.xlsx` : `${base}(${count + 1}).xlsx`;
    zip.file(filename, buffer);
  }

  const zipBuffer = await zip.generateAsync({
    type: "arraybuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  const blob = new Blob([zipBuffer], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = zipName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ----------------------------------------------------------------
// 内部：降级逐个下载（间隔 400ms）
// ----------------------------------------------------------------

async function fallbackDownloadOne(
  students: Array<{ studentName: string; records: ScheduleRecord[] }>
): Promise<void> {
  for (let i = 0; i < students.length; i++) {
    if (i > 0) {
      // 浏览器限制：连续触发下载需要间隔
      await new Promise<void>((resolve) => setTimeout(resolve, 400));
    }
    await downloadStudent(students[i].studentName, students[i].records);
  }
}
