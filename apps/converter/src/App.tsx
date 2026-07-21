/**
 * App — 课表转换工具（单页三区常驻布局，M4c）
 *
 * 布局：
 *   Header（重新上传按钮 hasData 时显示）
 *   WizardStepper（始终显示，完成度自动打勾）
 *   [区1] 上传横版 Excel：UploadZone + FailAlert（始终渲染）
 *   [区2] 填写学员信息：StudentInfoStep（无数据时置灰占位）
 *   [区3] 核对表格：AmbiguousAlert + StudentCard 列表（无数据时置灰占位）
 *   ExportBar（hasData 时常驻底部）
 *
 * 状态机：idle | loading | ready
 *   idle：无数据，区2/区3 置灰占位
 *   loading：解析中，上传区 loading，区2/3 保持占位
 *   ready：有数据，三区可交互，实时联动
 *
 * 数据流：单一真源 studentsData，区2 infos 从 studentsData 派生（useMemo）
 *   区2 编辑 → handleStep3StudentNameChange / handleStep3GroupNameChange
 *   → 写回 studentsData → 区3 与 ExportBar 实时更新
 *
 * 架构铁律：
 *   - 每文件独立 try-catch（S-09）
 *   - UI 不内联任何解析/识别/话术规则（铁律 3）
 *   - ambiguous / 姓名为空 阻止导出，无绕过（铁律 7 + M4b C1）
 *   - 话术分组快照存 useRef（D8）
 */

import React, { useState, useRef, useCallback, useMemo } from "react";
import { RotateCcw, AlertTriangle } from "lucide-react";
import {
  parseSchedule,
  extractPhone,
  isValidPhone,
  groupByScript,
  validateExport,
  BlockedByEmptyNameError,
  BlockedByInvalidPhoneError,
} from "schedule-core";
import type { ScheduleRecord, Student, ScriptGroupMap } from "schedule-core";
import type { BulkFillResult } from "@/components/BulkFillDialog";

import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import ErrorBoundary from "@/components/ErrorBoundary";
import WizardStepper, { type StepStatus } from "@/components/WizardStepper";
import UploadZone from "@/components/UploadZone";
import StudentInfoStep, { type StudentInfo } from "@/components/StudentInfoStep";
import FailAlert, { type FailedFile } from "@/components/FailAlert";
import AmbiguousAlert from "@/components/AmbiguousAlert";
import StudentCard from "@/components/StudentCard";
import ExportBar from "@/components/ExportBar";
import { downloadStudent, downloadAllZip } from "@/lib/download";

// ----------------------------------------------------------------
// 内部类型
// ----------------------------------------------------------------

type AppState = "idle" | "loading" | "ready";

/** 每个学员的可编辑数据副本 */
interface StudentData {
  student: Student;
  /** 可编辑记录副本 */
  records: ScheduleRecord[];
  /** 原始文件名（去扩展名） */
  fileName: string;
}

// ----------------------------------------------------------------
// 工具：从 StudentData 导出 StudentInfo（区2 表单数据）
// ----------------------------------------------------------------

function toStudentInfo(sd: StudentData): StudentInfo {
  const phone = sd.records[0]?.phone ?? "";
  const phoneSuccess = phone.length > 0;
  return {
    fileName: sd.fileName,
    studentName: sd.records[0]?.studentName ?? sd.student.name,
    groupName: sd.records[0]?.groupName ?? sd.student.groupName,
    phone,
    phoneSuccess,
  };
}

// ----------------------------------------------------------------
// App 组件
// ----------------------------------------------------------------

export default function App() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [studentsData, setStudentsData] = useState<StudentData[]>([]);
  const [failedFiles, setFailedFiles] = useState<FailedFile[]>([]);
  // 反馈2：重新上传二次确认弹窗
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // D8：话术分组快照，按学员 idx 存储，解析时一次性建立，不随编辑变化
  const scriptGroupRefs = useRef<Map<number, ScriptGroupMap>>(new Map());

  const hasData = studentsData.length > 0;

  // ----------------------------------------------------------------
  // 区2：infos 从 studentsData 派生（单一真源）
  // ----------------------------------------------------------------

  const studentInfos: StudentInfo[] = useMemo(
    () => studentsData.map(toStudentInfo),
    [studentsData]
  );

  // ----------------------------------------------------------------
  // WizardStepper 步骤状态（完成度自动计算）
  // ----------------------------------------------------------------

  const validationSummary = useMemo(() => {
    let totalAmbiguous = 0;
    let totalEmptyName = 0;
    let invalidPhone = 0;
    let missingPhone = 0;
    let missingExamType = 0;
    let missingSubject = 0;
    const ambiguousItems: Array<{ studentName: string; record: ScheduleRecord }> = [];
    const emptyNameItems: Array<{ groupName: string; rowIdx: number }> = [];

    for (const { student, records } of studentsData) {
      for (const r of records) {
        if (r.ambiguous) {
          totalAmbiguous++;
          ambiguousItems.push({ studentName: student.name, record: r });
        }
        if (!r.studentName || r.studentName.trim() === "") {
          totalEmptyName++;
          emptyNameItems.push({ groupName: r.groupName || student.groupName, rowIdx: totalEmptyName });
        }
        // 非空非法手机号（阻止级）
        if (r.phone && r.phone.trim() !== "" && !isValidPhone(r.phone)) invalidPhone++;
        if (!r.phone) missingPhone++;
        if (!r.examType) missingExamType++;
        if (!r.subject) missingSubject++;
      }
    }

    return {
      totalAmbiguous,
      totalEmptyName,
      invalidPhone,
      missingPhone,
      missingExamType,
      missingSubject,
      ambiguousItems,
      emptyNameItems,
    };
  }, [studentsData]);

  const wizardStatuses = useMemo((): [StepStatus, StepStatus, StepStatus] => {
    const { totalEmptyName, totalAmbiguous, invalidPhone } = validationSummary;

    // 步骤1（上传）
    const step1: StepStatus = hasData ? "done" : "active";

    // 步骤2（学员信息）—— 姓名为空或手机号格式非法时 active
    const step2: StepStatus = !hasData
      ? "todo"
      : totalEmptyName > 0 || invalidPhone > 0
      ? "active"
      : "done";

    // 步骤3（核对）—— 第2步未完成时 todo
    const step3: StepStatus = !hasData
      ? "todo"
      : totalEmptyName > 0 || invalidPhone > 0
      ? "todo"
      : totalAmbiguous > 0
      ? "active"
      : "done";

    return [step1, step2, step3];
  }, [hasData, validationSummary]);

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
        const phoneResult = extractPhone(student.groupName);
        const records = student.records.map((r) => ({
          ...r,
          phone: phoneResult.phone,
        }));

        const idx = newStudents.length;
        newStudents.push({
          student: { ...student, phone: phoneResult.phone },
          records,
          fileName: file.name.replace(/\.(xlsx|xls)$/i, "").trim(),
        });

        newGroupMap.set(idx, groupByScript(records));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        newFailed.push({ name: file.name, error: msg });
      }
    }

    scriptGroupRefs.current = newGroupMap;
    setStudentsData(newStudents);
    setFailedFiles(newFailed);

    if (newStudents.length > 0) {
      setAppState("ready");
    } else {
      setAppState("idle");
    }
  }, []);

  // ----------------------------------------------------------------
  // 记录编辑（区2 和区3 共用同一套 handler，写回 studentsData）
  // ----------------------------------------------------------------

  const handleRecordChange = useCallback(
    (studentIdx: number, rowIdx: number, field: keyof ScheduleRecord, value: string) => {
      setStudentsData((prev) => {
        const next = [...prev];
        const studentData = next[studentIdx];
        const newRecords = [...studentData.records];
        newRecords[rowIdx] = { ...newRecords[rowIdx], [field]: value };
        next[studentIdx] = { ...studentData, records: newRecords };
        return next;
      });
    },
    []
  );

  // 群名改后触发手机号重提，并同步该学员所有行（区2/区3 共用）
  // 保护手填：仅当提取成功时才覆盖 phone，否则保留原值（防止手填号被清空）
  const handleStep3GroupNameChange = useCallback(
    (studentIdx: number, _rowIdx: number, newGroupName: string) => {
      const phoneResult = extractPhone(newGroupName);
      setStudentsData((prev) => {
        const next = [...prev];
        const sd = next[studentIdx];
        const newRecords = sd.records.map((r) => ({
          ...r,
          groupName: newGroupName,
          // 仅 success 时覆盖 phone，否则保留原手填值
          phone: phoneResult.success ? phoneResult.phone : r.phone,
        }));
        next[studentIdx] = { ...sd, records: newRecords };
        return next;
      });
    },
    []
  );

  // 姓名改后同步该学员所有行（区2/区3 共用）
  const handleStep3StudentNameChange = useCallback(
    (studentIdx: number, _rowIdx: number, newName: string) => {
      setStudentsData((prev) => {
        const next = [...prev];
        const sd = next[studentIdx];
        const newRecords = sd.records.map((r) => ({
          ...r,
          studentName: newName,
        }));
        next[studentIdx] = {
          ...sd,
          student: { ...sd.student, name: newName },
          records: newRecords,
        };
        return next;
      });
    },
    []
  );

  // 通用 RecordChange handler（含姓名/群名联动）
  const makeStudentRecordChangeHandler = useCallback(
    (studentIdx: number) =>
      (rowIdx: number, field: keyof ScheduleRecord, value: string) => {
        if (field === "groupName") {
          handleStep3GroupNameChange(studentIdx, rowIdx, value);
          return;
        }
        if (field === "studentName") {
          handleStep3StudentNameChange(studentIdx, rowIdx, value);
          return;
        }
        handleRecordChange(studentIdx, rowIdx, field, value);
      },
    [handleRecordChange, handleStep3GroupNameChange, handleStep3StudentNameChange]
  );

  // 区2 专用 handler（接口与 StudentInfoStep 对齐：idx + value）
  const handleInfoStudentNameChange = useCallback(
    (idx: number, value: string) => {
      handleStep3StudentNameChange(idx, 0, value);
    },
    [handleStep3StudentNameChange]
  );

  const handleInfoGroupNameChange = useCallback(
    (idx: number, value: string) => {
      handleStep3GroupNameChange(idx, 0, value);
    },
    [handleStep3GroupNameChange]
  );

  // 手机号手动输入 → 写回该学员所有 records 的 phone（不做提取）
  const handleInfoPhoneChange = useCallback(
    (idx: number, value: string) => {
      setStudentsData((prev) => {
        const next = [...prev];
        const sd = next[idx];
        next[idx] = {
          ...sd,
          records: sd.records.map((r) => ({ ...r, phone: value })),
        };
        return next;
      });
    },
    []
  );

  // 批量填写考试类型/科目
  const handleBulkFill = useCallback(
    (studentIdx: number, result: BulkFillResult) => {
      setStudentsData((prev) => {
        const next = [...prev];
        const sd = next[studentIdx];
        const newRecords = sd.records.map((r) => ({
          ...r,
          ...(result.examType !== undefined ? { examType: result.examType } : {}),
          ...(result.subject !== undefined ? { subject: result.subject } : {}),
        }));
        next[studentIdx] = { ...sd, records: newRecords };
        return next;
      });
    },
    []
  );

  // ----------------------------------------------------------------
  // 导出
  // ----------------------------------------------------------------

  const handleDownloadSingle = useCallback(
    async (studentIdx: number) => {
      const { student, records } = studentsData[studentIdx];
      const val = validateExport(records);
      if (!val.ok) {
        if (val.blockedError instanceof BlockedByEmptyNameError) {
          alert(`无法导出：学员姓名为空，请在"填写学员信息"区补填`);
        } else if (val.blockedError instanceof BlockedByInvalidPhoneError) {
          alert(`无法导出：存在手机号格式错误，请在"填写学员信息"区修正`);
        } else {
          alert(`无法导出：${val.blockedError?.message}`);
        }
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
          {/* 反馈2：重新上传破坏性二次确认弹窗 */}
          <Dialog open={resetConfirmOpen} onOpenChange={setResetConfirmOpen}>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-destructive" aria-hidden="true" />
                  重新上传将清空当前所有数据
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground mt-1">
                  已解析的课表、填写的学员信息和所有编辑内容将全部清除，此操作不可撤销。
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="flex justify-end gap-3 mt-6">
                <Button variant="outline" onClick={() => setResetConfirmOpen(false)}>
                  取消
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    setResetConfirmOpen(false);
                    handleReset();
                  }}
                >
                  确认重新上传
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* 页面头（焕新 v1.0：深海青纯色顶栏，步骤条内嵌顶栏下半） */}
          <header className="bg-app-header px-6 pt-4 pb-0">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-white">
                课表转换工具
              </h1>
              {/* 反馈2：升级为 shadcn Button + RotateCcw 图标 + 二次确认 */}
              {hasData && (
                <Button
                  variant="outline"
                  size="sm"
                  className="ml-auto border-white/40 text-white hover:bg-white/15 hover:text-white focus-visible:ring-white/50"
                  onClick={() => setResetConfirmOpen(true)}
                >
                  <RotateCcw className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  重新上传
                </Button>
              )}
            </div>
            {/* 步骤指示器移入顶栏下半（焕新 v1.0） */}
            <div className="px-6 py-3 border-t border-white/10">
              <WizardStepper statuses={wizardStatuses} />
            </div>
          </header>

          <main className="px-6 py-8 pb-24 max-w-screen-2xl mx-auto space-y-6">

            {/* ── 区1：上传横版 Excel（始终渲染） ── */}
            <section aria-label="上传横版 Excel">
              <UploadZone
                onFiles={handleFiles}
                loading={appState === "loading"}
              />
              <FailAlert failedFiles={failedFiles} />
              {appState === "idle" && !hasData && failedFiles.length === 0 && (
                <div className="text-center text-muted-foreground text-sm pt-4">
                  支持批量上传，每个文件对应一名学员
                </div>
              )}
            </section>

            {/* ── 区2：填写学员信息（始终渲染，无数据时置灰占位） ── */}
            {/* 反馈2：加 id 供锚点滚动 */}
            <section aria-label="填写学员信息" id="step2-student-info">
              {hasData ? (
                <StudentInfoStep
                  infos={studentInfos}
                  onStudentNameChange={handleInfoStudentNameChange}
                  onGroupNameChange={handleInfoGroupNameChange}
                  onPhoneChange={handleInfoPhoneChange}
                />
              ) : (
                <div className="rounded-lg border border-border bg-muted/40 px-6 py-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    上传横版 Excel 后，这里将自动填入学员姓名和群名供你确认
                  </p>
                </div>
              )}
            </section>

            {/* ── 区3：核对表格（始终渲染，无数据时置灰占位） ── */}
            <section aria-label="核对表格">
              {hasData ? (
                <div className="space-y-6">
                  {/* ambiguous 记录失败横幅 */}
                  {validationSummary.ambiguousItems.length > 0 && (
                    <AmbiguousAlert records={validationSummary.ambiguousItems} />
                  )}

                  {/* 反馈2：学员姓名为空提示 + "去填写"锚点按钮 */}
                  {validationSummary.totalEmptyName > 0 && (
                    <div className="rounded-lg border border-status-fail-border bg-status-fail-bg px-4 py-3 text-sm text-status-fail-fg flex items-center flex-wrap gap-2">
                      <span>
                        存在 {validationSummary.totalEmptyName} 条学员姓名为空的记录（第 1 列）——无法导出，请补填学员姓名
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-status-fail-fg ml-2"
                        onClick={() =>
                          document
                            .getElementById("step2-student-info")
                            ?.scrollIntoView({ behavior: "smooth" })
                        }
                      >
                        去填写学员信息 →
                      </Button>
                    </div>
                  )}

                  {/* 学员卡片列表 */}
                  <div className="flex flex-col gap-6">
                    {studentsData.map((sd, studentIdx) => (
                      <StudentCard
                        key={`${sd.student.name}-${sd.fileName}-${studentIdx}`}
                        studentName={sd.student.name}
                        fileName={sd.fileName}
                        records={sd.records}
                        scriptGroupMap={scriptGroupRefs.current.get(studentIdx) ?? new Map()}
                        onRecordChange={makeStudentRecordChangeHandler(studentIdx)}
                        onBulkFill={(result) => handleBulkFill(studentIdx, result)}
                        studentIdx={studentIdx}
                        onDownloadSingle={handleDownloadSingle}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-border bg-muted/40 px-6 py-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    上传并确认学员信息后，这里显示 13 列可核对的课程表格
                  </p>
                </div>
              )}
            </section>
          </main>

          {/* 导出栏（hasData 时常驻底部） */}
          {hasData && (
            <ExportBar
              students={studentsData.map(({ student, records }) => ({
                studentName: student.name,
                records,
              }))}
              totalAmbiguous={validationSummary.totalAmbiguous}
              totalEmptyName={validationSummary.totalEmptyName}
              totalInvalidPhone={validationSummary.invalidPhone}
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
