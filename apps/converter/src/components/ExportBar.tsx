/**
 * ExportBar — 导出操作栏（sticky bottom）（M4b 更新 + 手机号格式校验）
 *
 * 四种阻断状态（component-visual-spec.md §五 + M4b I9 + V3 扩展）：
 *   A. 存在 ambiguous → 红底 + 所有导出按钮 disabled（铁律 7）
 *   A2. 存在学员姓名为空 → 红底 + 按钮 disabled（M4b C1，与 ambiguous 并列阻止）
 *   A3. 存在手机号格式非法 → 红底 + 按钮 disabled（规则决策表 V3 扩展）
 *   B. 无阻断 → 按钮可用：
 *      - 无警告：直接导出
 *      - 有警告：弹 MissingWarnDialog 确认
 *
 * 支持：单学员下载 / 全部 ZIP 下载
 */

import React, { useState } from "react";
import { Download, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import MissingWarnDialog from "./MissingWarnDialog";
import type { ScheduleRecord } from "schedule-core";

export interface ExportStudentData {
  studentName: string;
  records: ScheduleRecord[];
}

interface ExportBarProps {
  students: ExportStudentData[];
  /** 所有学员中 ambiguous 记录总数 */
  totalAmbiguous: number;
  /** 学员姓名为空的记录总数（M4b I9 C1） */
  totalEmptyName: number;
  /** 手机号格式非法的记录总数（规则决策表 V3 扩展，非空非法 → 阻止） */
  totalInvalidPhone: number;
  /** 跨所有学员汇总的缺失统计 */
  missingPhone: number;
  missingExamType: number;
  missingSubject: number;
  /** 下载回调 */
  onDownloadSingle: (studentIdx: number) => Promise<void>;
  onDownloadAll: () => Promise<void>;
  selectedIdx?: number;
}

export default function ExportBar({
  students,
  totalAmbiguous,
  totalEmptyName,
  totalInvalidPhone,
  missingPhone,
  missingExamType,
  missingSubject,
  onDownloadSingle,
  onDownloadAll,
  selectedIdx,
}: ExportBarProps) {
  const [warnDialogOpen, setWarnDialogOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => Promise<void>) | null>(null);
  const [downloading, setDownloading] = useState(false);

  const hasAmbiguous = totalAmbiguous > 0;
  const hasEmptyName = totalEmptyName > 0;
  const hasInvalidPhone = totalInvalidPhone > 0;
  // 任一阻止级都禁用导出
  const isBlocked = hasAmbiguous || hasEmptyName || hasInvalidPhone;
  const hasWarning =
    missingPhone > 0 || missingExamType > 0 || missingSubject > 0;

  const totalRecords = students.reduce((sum, s) => sum + s.records.length, 0);

  const runDownload = async (action: () => Promise<void>) => {
    if (hasWarning) {
      setPendingAction(() => action);
      setWarnDialogOpen(true);
    } else {
      setDownloading(true);
      try {
        await action();
      } finally {
        setDownloading(false);
      }
    }
  };

  const handleWarnConfirm = async () => {
    setWarnDialogOpen(false);
    if (pendingAction) {
      setDownloading(true);
      try {
        await pendingAction();
      } finally {
        setDownloading(false);
        setPendingAction(null);
      }
    }
  };

  const handleWarnCancel = () => {
    setWarnDialogOpen(false);
    setPendingAction(null);
  };

  return (
    <>
      <div
        className={cn(
          /* 若 backdrop-blur 不支持，退回 bg-card */
          "sticky bottom-0 z-10 border-t border-border/60 px-6 py-3 min-h-[56px] flex flex-wrap items-center gap-3 bg-white/95 backdrop-blur-sm",
          isBlocked && "bg-status-fail-bg border-status-fail-border",
          !isBlocked && hasWarning && "bg-status-warn-bg border-status-warn-border"
        )}
      >
        {/* 状态摘要 */}
        <div className="flex-1 min-w-0 space-y-0.5">
          {hasAmbiguous && (
            <p className="text-sm font-medium text-status-fail-fg">
              存在 {totalAmbiguous} 条转换失败，请修正后再导出
            </p>
          )}
          {hasEmptyName && (
            <p className="text-sm font-medium text-status-fail-fg">
              存在 {totalEmptyName} 条学员姓名为空，请在"填写学员信息"步骤补填后再导出
            </p>
          )}
          {hasInvalidPhone && (
            <p className="text-sm font-medium text-status-fail-fg">
              存在 {totalInvalidPhone} 条手机号格式错误，请在"填写学员信息"步骤修正后再导出
            </p>
          )}
          {!isBlocked && (
            <p className="text-sm text-foreground">
              转换完成：共 {students.length} 个学员，{totalRecords} 条课程记录
              {hasWarning && (
                <span className="ml-2 text-status-warn-fg">
                  （{[
                    missingPhone > 0 && `手机号缺失 ${missingPhone} 条`,
                    missingExamType > 0 && `考试类型缺失 ${missingExamType} 条`,
                    missingSubject > 0 && `科目缺失 ${missingSubject} 条`,
                  ]
                    .filter(Boolean)
                    .join("，")}）
                </span>
              )}
            </p>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-3 flex-shrink-0">
          {/* 单学员下载（仅 selectedIdx 有效时启用） */}
          {selectedIdx !== undefined && (
            <Button
              variant="outline"
              size="sm"
              disabled={isBlocked || downloading}
              onClick={() => {
                const idx = selectedIdx;
                runDownload(() => onDownloadSingle(idx));
              }}
            >
              <Download className="w-4 h-4" />
              下载选中学员
            </Button>
          )}

          {/* 全部下载 ZIP */}
          <Button
            variant="default"
            size="sm"
            disabled={isBlocked || downloading || students.length === 0}
            onClick={() => runDownload(onDownloadAll)}
          >
            <Archive className="w-4 h-4" />
            {downloading ? "导出中…" : "全部下载 ZIP"}
          </Button>
        </div>
      </div>

      {/* 缺失警告确认 Dialog */}
      <MissingWarnDialog
        open={warnDialogOpen}
        onConfirm={handleWarnConfirm}
        onCancel={handleWarnCancel}
        missingPhone={missingPhone}
        missingExamType={missingExamType}
        missingSubject={missingSubject}
      />
    </>
  );
}
