/**
 * StudentCard — 学员卡片（M4d 更新，反馈4行多选）
 *
 * 展示：
 *   - 学员姓名、文件名
 *   - 课程数 / 失败数 / 缺失数 Badge
 *   - 批量填写考试类型/科目入口（BulkFillDialog，整学员全行覆盖）
 *   - ResultTable（该学员 13 列预览）
 *
 * 反馈4：行多选
 *   - selectedRows: Set<number> 本地管理（作用域单学员卡片内）
 *   - 选中>0 时 ResultTable 上方浮出操作栏「已选N行 + 批量编辑考试类型 + 批量编辑科目」
 *   - 两个新 Dialog（BulkExamTypeDialog / BulkSubjectDialog）只作用于 targetRows
 *   - 现有 BulkFillDialog（整学员覆盖）并存不动
 *   - GAP-03：留空不清空原值，天然保持
 *   - ambiguous 行可选中但批量应用时不报错（用户可手填，不做拦截）
 */

import React, { useState, useMemo, useCallback } from "react";
import { Users, Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { COURSE_TYPE_LABELS } from "schedule-core";
import type { ScheduleRecord, ScriptGroupMap, CourseType } from "schedule-core";
import ResultTable from "./ResultTable";
import BulkFillDialog, { type BulkFillResult } from "./BulkFillDialog";
import { BulkExamTypeDialog, BulkSubjectDialog } from "./BulkRowDialog";

// 课程类型固定排列顺序（统计行按此顺序展示）
const COURSE_TYPE_ORDER: CourseType[] = [
  "video", "live", "replay", "practice", "practice_test", "ambiguous",
];

// 类型→徽章 class 静态查找表（禁止动态拼接）
const STAT_BADGE_CLASSES: Record<CourseType, string> = {
  video:          "bg-course-video-badge text-white",
  live:           "bg-course-live-badge text-white",
  replay:         "bg-course-replay-badge text-white",
  practice:       "bg-course-practice-badge text-white",
  practice_test:  "bg-course-practice_test-badge text-course-practice_test-fg",
  ambiguous:      "bg-course-ambiguous-badge text-white",
};

interface StudentCardProps {
  studentName: string;
  fileName?: string;
  records: ScheduleRecord[];
  scriptGroupMap: ScriptGroupMap;
  onRecordChange: (rowIdx: number, field: keyof ScheduleRecord, value: string) => void;
  onBulkFill: (result: BulkFillResult) => void;
  /** 该学员在 studentsData 中的索引（供 onDownloadSingle 使用） */
  studentIdx?: number;
  /** 下载本学员回调（可选，无则不显示下载按钮） */
  onDownloadSingle?: (studentIdx: number) => void | Promise<void>;
}

export default function StudentCard({
  studentName,
  fileName,
  records,
  scriptGroupMap,
  onRecordChange,
  onBulkFill,
  studentIdx,
  onDownloadSingle,
}: StudentCardProps) {
  const [bulkOpen, setBulkOpen] = useState(false);

  // 反馈4：行多选状态（本地，单卡片内）
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  const [bulkExamTypeOpen, setBulkExamTypeOpen] = useState(false);
  const [bulkSubjectOpen, setBulkSubjectOpen] = useState(false);

  // 统计 Badge 数据（派生值，不入 state）
  const stats = useMemo(() => {
    let failCount = 0;
    let missingCount = 0;
    const typeCount: Partial<Record<CourseType, number>> = {};
    for (const r of records) {
      if (r.ambiguous) failCount++;
      if (!r.phone || !r.examType || !r.subject) missingCount++;
      typeCount[r.courseType] = (typeCount[r.courseType] ?? 0) + 1;
    }
    return { total: records.length, failCount, missingCount, typeCount };
  }, [records]);

  // 该学员有 ambiguous 时下载按钮 disabled
  const hasAmbiguous = stats.failCount > 0;

  // 批量填写时取第一行的现有值作预填
  const firstExamType = records[0]?.examType ?? "";
  const firstSubject = records[0]?.subject ?? "";

  const handleBulkConfirm = (result: BulkFillResult) => {
    setBulkOpen(false);
    onBulkFill(result);
  };

  // 反馈4：单行选中/取消
  const handleRowSelectChange = useCallback((rowIdx: number, checked: boolean) => {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (checked) next.add(rowIdx);
      else next.delete(rowIdx);
      return next;
    });
  }, []);

  // 反馈4：全选/取消全选
  const handleSelectAll = useCallback((checked: boolean) => {
    if (checked) {
      setSelectedRows(new Set(records.map((_, i) => i)));
    } else {
      setSelectedRows(new Set());
    }
  }, [records]);

  // 反馈4：批量应用考试类型到选中行
  const handleBulkExamTypeConfirm = useCallback((examType: string) => {
    setBulkExamTypeOpen(false);
    for (const rowIdx of selectedRows) {
      onRecordChange(rowIdx, "examType", examType);
    }
    setSelectedRows(new Set());
  }, [selectedRows, onRecordChange]);

  // 反馈4：批量应用科目到选中行
  const handleBulkSubjectConfirm = useCallback((subject: string) => {
    setBulkSubjectOpen(false);
    for (const rowIdx of selectedRows) {
      onRecordChange(rowIdx, "subject", subject);
    }
    setSelectedRows(new Set());
  }, [selectedRows, onRecordChange]);

  const selectedCount = selectedRows.size;

  return (
    <div className="rounded-xl border border-border/50 bg-card px-4 pt-4 pb-2 shadow-card-hover transition-shadow duration-150">
      {/* 卡片头 */}
      <div className="flex items-center mb-0">
        <span className="text-base font-semibold text-foreground flex items-center gap-1">
          <Users className="w-4 h-4 text-muted-foreground" />
          {studentName}
        </span>
        {fileName && (
          <span className="text-xs text-muted-foreground opacity-70 truncate max-w-[200px] ml-2" title={fileName}>
            {fileName}
          </span>
        )}

        {/* 右侧按钮组 */}
        <div className="ml-auto flex items-center gap-2">
          {/* Badge 行 */}
          <Badge variant="secondary" className="text-xs">
            {stats.total} 条课程
          </Badge>
          {stats.failCount > 0 && (
            <Badge className="text-xs text-white bg-status-fail-badge border-transparent">
              {stats.failCount} 条失败
            </Badge>
          )}
          {stats.missingCount > 0 && (
            <Badge className="text-xs text-editable-fg bg-status-warn-badge border-transparent">
              {stats.missingCount} 条缺失
            </Badge>
          )}

          {/* 批量填写按钮（整学员全行，保留不动） */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setBulkOpen(true)}
          >
            批量填写考试类型/科目
          </Button>

          {/* 下载本学员按钮（v2.2 新增） */}
          {onDownloadSingle !== undefined && studentIdx !== undefined && (
            <Button
              variant="outline"
              size="sm"
              disabled={hasAmbiguous}
              onClick={() => onDownloadSingle(studentIdx)}
              title={hasAmbiguous ? "存在转换失败记录，无法导出" : "下载本学员课程表"}
            >
              <Download className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
              下载本学员
            </Button>
          )}
        </div>
      </div>

      {/* 课程类型统计行（v2.2 新增） */}
      <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground mt-2 mb-3">
        <span className="font-medium text-foreground">共 {stats.total} 条</span>
        {COURSE_TYPE_ORDER.map((type) => {
          const count = stats.typeCount[type] ?? 0;
          if (count === 0) return null;
          return (
            <React.Fragment key={type}>
              <span className="text-border mx-0.5">·</span>
              <span className="flex items-center gap-1">
                <span
                  className={`text-2xs font-medium px-1.5 py-0.5 rounded select-none pointer-events-none ${STAT_BADGE_CLASSES[type]}`}
                >
                  {COURSE_TYPE_LABELS[type]}
                </span>
                <span className="text-xs text-foreground">{count}</span>
              </span>
            </React.Fragment>
          );
        })}
      </div>

      {/* 反馈4：行多选操作栏（selectedCount > 0 时出现） */}
      {selectedCount > 0 && (
        <div className="mb-2 px-4 py-2 bg-secondary border border-border rounded-md flex items-center justify-between gap-4 animate-in slide-in-from-top-1 duration-150">
          <span className="text-sm font-medium text-secondary-foreground">
            已选 {selectedCount} 行
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBulkExamTypeOpen(true)}
            >
              批量编辑考试类型
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBulkSubjectOpen(true)}
            >
              批量编辑科目
            </Button>
          </div>
        </div>
      )}

      {/* 预览表格（含反馈4 checkbox 列） */}
      <ResultTable
        records={records}
        scriptGroupMap={scriptGroupMap}
        onRecordChange={onRecordChange}
        selectedRows={selectedRows}
        onRowSelectChange={handleRowSelectChange}
        onSelectAll={handleSelectAll}
      />

      {/* 整学员批量填写 Dialog（保留不动） */}
      <BulkFillDialog
        open={bulkOpen}
        studentName={studentName}
        currentExamType={firstExamType}
        currentSubject={firstSubject}
        onConfirm={handleBulkConfirm}
        onCancel={() => setBulkOpen(false)}
      />

      {/* 反馈4：行级批量编辑 Dialog */}
      <BulkExamTypeDialog
        open={bulkExamTypeOpen}
        targetRowCount={selectedCount}
        onConfirm={handleBulkExamTypeConfirm}
        onCancel={() => setBulkExamTypeOpen(false)}
      />
      <BulkSubjectDialog
        open={bulkSubjectOpen}
        targetRowCount={selectedCount}
        onConfirm={handleBulkSubjectConfirm}
        onCancel={() => setBulkSubjectOpen(false)}
      />
    </div>
  );
}
