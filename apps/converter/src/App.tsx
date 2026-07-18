/**
 * App — 课表转换工具 M4 UI
 *
 * 状态机：idle → loading → parsed
 *
 * 数据流管线（技术方案三）：
 *   文件上传 → parseSchedule → classify → generateScripts
 *   → phone 预填 → 预览/编辑 → validateExport → buildWorkbook/下载
 *
 * 架构铁律：
 *   - 每文件独立 try-catch，单文件失败不中断批量，收集失败清单（S-09）
 *   - UI 不内联任何解析/识别/话术规则，只消费 core API（铁律 3）
 *   - ambiguous 阻止导出，无绕过（铁律 7）
 *   - 话术分组快照存 useRef（D8，不可变）
 */

import React, { useState, useRef, useCallback, useMemo } from "react";
import {
  parseSchedule,
  extractPhone,
  groupByScript,
  validateExport,
} from "schedule-core";
import type { ScheduleRecord, Student, ScriptGroupMap } from "schedule-core";
import type { BulkFillResult } from "@/components/BulkFillDialog";

import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary from "@/components/ErrorBoundary";
import UploadZone from "@/components/UploadZone";
import FailAlert, { type FailedFile } from "@/components/FailAlert";
import AmbiguousAlert from "@/components/AmbiguousAlert";
import StudentCard from "@/components/StudentCard";
import ExportBar from "@/components/ExportBar";
import { downloadStudent, downloadAllZip } from "@/lib/download";

// ----------------------------------------------------------------
// 内部类型
// ----------------------------------------------------------------

type AppState = "idle" | "loading" | "parsed";

/** 每个学员的可编辑数据副本 */
interface StudentData {
  student: Student;
  /** 可编辑记录副本（初始值 = parseSchedule 输出） */
  records: ScheduleRecord[];
  /** 原始文件名 */
  fileName: string;
}

// ----------------------------------------------------------------
// App 组件
// ----------------------------------------------------------------

export default function App() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [studentsData, setStudentsData] = useState<StudentData[]>([]);
  const [failedFiles, setFailedFiles] = useState<FailedFile[]>([]);

  // D8：话术分组快照，按学员 idx 存储，进入 parsed 态时一次性建立，不随编辑变化
  const scriptGroupRefs = useRef<Map<number, ScriptGroupMap>>(new Map());

  // ----------------------------------------------------------------
  // 文件处理
  // ----------------------------------------------------------------

  const handleFiles = useCallback(async (files: File[]) => {
    setAppState("loading");
    setFailedFiles([]);

    const newStudents: StudentData[] = [];
    const newFailed: FailedFile[] = [];
    const newGroupMap = new Map<number, ScriptGroupMap>();

    for (const file of files) {
      try {
        const buffer = await file.arrayBuffer();
        const result = parseSchedule(buffer, file.name);

        if (!result.ok || !result.student) {
          newFailed.push({
            name: file.name,
            error: result.error ?? "解析失败（未知原因）",
          });
          continue;
        }

        const student = result.student;
        const records = student.records;

        // 手机号预填（parseSchedule 已调用 extractPhone 填充 phone，这里不重复）
        // 实际上 phone 已在 parser 内通过 extractPhone 填充，直接使用

        const idx = newStudents.length;
        newStudents.push({
          student,
          records: records.map((r) => ({ ...r })), // 浅拷贝，独立副本
          fileName: file.name,
        });

        // 建立话术分组快照（D8）
        newGroupMap.set(idx, groupByScript(records));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        newFailed.push({ name: file.name, error: msg });
      }
    }

    // 写入 ref（不触发重渲染）
    scriptGroupRefs.current = newGroupMap;

    setStudentsData(newStudents);
    setFailedFiles(newFailed);
    setAppState(newStudents.length > 0 ? "parsed" : "idle");
  }, []);

  // ----------------------------------------------------------------
  // 记录编辑
  // ----------------------------------------------------------------

  const handleRecordChange = useCallback(
    (studentIdx: number, rowIdx: number, field: keyof ScheduleRecord, value: string) => {
      setStudentsData((prev) => {
        const next = [...prev];
        const studentData = next[studentIdx];
        const newRecords = [...studentData.records];
        newRecords[rowIdx] = {
          ...newRecords[rowIdx],
          [field]: value,
        };
        next[studentIdx] = { ...studentData, records: newRecords };
        return next;
      });
    },
    []
  );

  // 按学员批量填写考试类型/科目（PRD 3.6 / GAP-03）
  // GAP-03：result.examType/subject 为 undefined 表示用户留空不改，有值才覆盖
  const handleBulkFill = useCallback(
    (studentIdx: number, result: BulkFillResult) => {
      setStudentsData((prev) => {
        const next = [...prev];
        const studentData = next[studentIdx];
        const newRecords = studentData.records.map((r) => ({
          ...r,
          ...(result.examType !== undefined ? { examType: result.examType } : {}),
          ...(result.subject !== undefined ? { subject: result.subject } : {}),
        }));
        next[studentIdx] = { ...studentData, records: newRecords };
        return next;
      });
    },
    []
  );

  // ----------------------------------------------------------------
  // 校验聚合（派生值）
  // ----------------------------------------------------------------

  const validationSummary = useMemo(() => {
    let totalAmbiguous = 0;
    let missingPhone = 0;
    let missingExamType = 0;
    let missingSubject = 0;
    const ambiguousItems: Array<{ studentName: string; record: ScheduleRecord }> = [];

    for (const { student, records } of studentsData) {
      for (const r of records) {
        if (r.ambiguous) {
          totalAmbiguous++;
          ambiguousItems.push({ studentName: student.name, record: r });
        }
        if (!r.phone) missingPhone++;
        if (!r.examType) missingExamType++;
        if (!r.subject) missingSubject++;
      }
    }

    return {
      totalAmbiguous,
      missingPhone,
      missingExamType,
      missingSubject,
      ambiguousItems,
    };
  }, [studentsData]);

  // ----------------------------------------------------------------
  // 导出
  // ----------------------------------------------------------------

  const handleDownloadSingle = useCallback(
    async (studentIdx: number) => {
      const { student, records } = studentsData[studentIdx];
      // 单学员也做 validateExport（ambiguous 已由 UI 层阻止，这里仅做防御）
      const val = validateExport(records);
      if (!val.ok) {
        alert(`无法导出：${val.blockedError?.message}`);
        return;
      }
      await downloadStudent(student.name, records);
    },
    [studentsData]
  );

  const handleDownloadAll = useCallback(async () => {
    const exportList = studentsData.map(({ student, records }) => ({
      studentName: student.name,
      records,
    }));
    await downloadAllZip(exportList);
  }, [studentsData]);

  // ----------------------------------------------------------------
  // 重置
  // ----------------------------------------------------------------

  const handleReset = () => {
    setAppState("idle");
    setStudentsData([]);
    setFailedFiles([]);
    scriptGroupRefs.current = new Map();
  };

  // ----------------------------------------------------------------
  // 渲染
  // ----------------------------------------------------------------

  return (
    <ErrorBoundary>
      <TooltipProvider>
        <div className="min-h-screen bg-background">
          {/* 页面头 */}
          <header className="bg-card border-b border-border px-6 py-4 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-foreground">
                课表转换工具
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                横版 Excel → 竖版 Excel（13 列）
              </p>
            </div>
            {appState === "parsed" && (
              <button
                onClick={handleReset}
                className="text-sm text-muted-foreground hover:text-foreground underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                重新上传
              </button>
            )}
          </header>

          <main className="px-6 py-8 pb-24 max-w-screen-2xl mx-auto space-y-6">
            {/* 上传区（idle/loading 或 parsed 后也保留，供追加文件）  */}
            {(appState === "idle" || appState === "loading") && (
              <UploadZone
                onFiles={handleFiles}
                loading={appState === "loading"}
              />
            )}

            {/* 文件解析失败横幅 */}
            <FailAlert failedFiles={failedFiles} />

            {/* ambiguous 记录失败横幅 */}
            {appState === "parsed" && validationSummary.ambiguousItems.length > 0 && (
              <AmbiguousAlert records={validationSummary.ambiguousItems} />
            )}

            {/* 学员卡片列表 */}
            {appState === "parsed" && (
              <div className="flex flex-col gap-6">
                {studentsData.map((sd, studentIdx) => (
                  <StudentCard
                    key={`${sd.student.name}-${sd.fileName}-${studentIdx}`}
                    studentName={sd.student.name}
                    fileName={sd.fileName}
                    records={sd.records}
                    scriptGroupMap={scriptGroupRefs.current.get(studentIdx) ?? new Map()}
                    onRecordChange={(rowIdx, field, value) =>
                      handleRecordChange(studentIdx, rowIdx, field, value)
                    }
                    onBulkFill={(result) =>
                      handleBulkFill(studentIdx, result)
                    }
                  />
                ))}
              </div>
            )}

            {/* idle 时无内容提示 */}
            {appState === "idle" && studentsData.length === 0 && failedFiles.length === 0 && (
              <div className="text-center text-muted-foreground text-sm pt-4">
                支持批量上传，每个文件对应一名学员
              </div>
            )}
          </main>

          {/* 导出栏（parsed 后固定底部） */}
          {appState === "parsed" && studentsData.length > 0 && (
            <ExportBar
              students={studentsData.map(({ student, records }) => ({
                studentName: student.name,
                records,
              }))}
              totalAmbiguous={validationSummary.totalAmbiguous}
              missingPhone={validationSummary.missingPhone}
              missingExamType={validationSummary.missingExamType}
              missingSubject={validationSummary.missingSubject}
              onDownloadSingle={handleDownloadSingle}
              onDownloadAll={handleDownloadAll}
            />
          )}
        </div>
      </TooltipProvider>
    </ErrorBoundary>
  );
}
