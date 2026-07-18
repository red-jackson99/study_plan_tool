/**
 * StudentCard — 学员卡片
 *
 * 展示：
 *   - 学员姓名、文件名
 *   - 课程数 / 失败数 / 缺失数 Badge
 *   - 批量填写考试类型/科目入口（BulkFillDialog）
 *   - ResultTable（该学员 13 列预览）
 */

import React, { useState, useMemo } from "react";
import { Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ScheduleRecord, ScriptGroupMap } from "schedule-core";
import ResultTable from "./ResultTable";
import BulkFillDialog, { type BulkFillResult } from "./BulkFillDialog";

interface StudentCardProps {
  studentName: string;
  fileName?: string;
  records: ScheduleRecord[];
  scriptGroupMap: ScriptGroupMap;
  onRecordChange: (rowIdx: number, field: keyof ScheduleRecord, value: string) => void;
  onBulkFill: (result: BulkFillResult) => void;
}

export default function StudentCard({
  studentName,
  fileName,
  records,
  scriptGroupMap,
  onRecordChange,
  onBulkFill,
}: StudentCardProps) {
  const [bulkOpen, setBulkOpen] = useState(false);

  // 统计 Badge 数据（派生值，不入 state）
  const stats = useMemo(() => {
    let failCount = 0;
    let missingCount = 0;
    for (const r of records) {
      if (r.ambiguous) failCount++;
      if (!r.phone || !r.examType || !r.subject) missingCount++;
    }
    return { total: records.length, failCount, missingCount };
  }, [records]);

  // 批量填写时取第一行的现有值作预填
  const firstExamType = records[0]?.examType ?? "";
  const firstSubject = records[0]?.subject ?? "";

  const handleBulkConfirm = (result: BulkFillResult) => {
    setBulkOpen(false);
    onBulkFill(result);
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
      {/* 卡片头 */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="text-base font-semibold text-foreground flex items-center gap-1">
          <Users className="w-4 h-4 text-muted-foreground" />
          {studentName}
        </span>
        {fileName && (
          <span className="text-xs text-muted-foreground truncate max-w-[200px]" title={fileName}>
            {fileName}
          </span>
        )}

        {/* Badge 行 */}
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" className="text-xs">
            {stats.total} 条课程
          </Badge>
          {stats.failCount > 0 && (
            <Badge className="text-xs text-white bg-status-fail-badge border-transparent">
              {stats.failCount} 条失败
            </Badge>
          )}
          {stats.missingCount > 0 && (
            <Badge className="text-xs text-white bg-status-warn-badge border-transparent">
              {stats.missingCount} 条缺失
            </Badge>
          )}
        </div>

        {/* 批量填写按钮 */}
        <Button
          variant="outline"
          size="sm"
          className="mt-1 ml-auto"
          onClick={() => setBulkOpen(true)}
        >
          批量填写考试类型/科目
        </Button>
      </div>

      {/* 预览表格 */}
      <ResultTable
        records={records}
        scriptGroupMap={scriptGroupMap}
        onRecordChange={onRecordChange}
      />

      {/* 批量填写 Dialog */}
      <BulkFillDialog
        open={bulkOpen}
        studentName={studentName}
        currentExamType={firstExamType}
        currentSubject={firstSubject}
        onConfirm={handleBulkConfirm}
        onCancel={() => setBulkOpen(false)}
      />
    </div>
  );
}
