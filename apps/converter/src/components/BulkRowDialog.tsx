/**
 * BulkRowDialog — 行多选批量编辑对话框（反馈4 / J26）
 *
 * 两个极简 Dialog，只作用于传入的 targetRows（选中行子集）：
 *   - BulkExamTypeDialog：批量编辑考试类型
 *   - BulkSubjectDialog：批量编辑科目（有 STANDARD_SUBJECTS 候选提示）
 *
 * 与现有 BulkFillDialog（整学员全行覆盖）并存不动，粒度不同。
 * GAP-03：留空不清空原值，只对"用户实际填了值的字段"应用。
 */

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { STANDARD_SUBJECTS } from "schedule-core";

// ---- BulkExamTypeDialog ------------------------------------------------

interface BulkExamTypeDialogProps {
  open: boolean;
  targetRowCount: number;
  onConfirm: (examType: string) => void;
  onCancel: () => void;
}

export function BulkExamTypeDialog({
  open,
  targetRowCount,
  onConfirm,
  onCancel,
}: BulkExamTypeDialogProps) {
  const [examType, setExamType] = useState("");

  useEffect(() => {
    if (open) setExamType("");
  }, [open]);

  const handleConfirm = () => {
    const val = examType.trim();
    if (val) onConfirm(val);
    // 留空不调用 onConfirm（GAP-03）
    else onCancel();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>批量编辑考试类型</DialogTitle>
          <DialogDescription>
            将填写的考试类型应用到已选 {targetRowCount} 行，其余行不受影响。
            留空则不修改。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="bulk-row-exam-type">考试类型</Label>
          <Input
            id="bulk-row-exam-type"
            value={examType}
            onChange={(e) => setExamType(e.target.value)}
            placeholder="例：国考"
            autoFocus
            onKeyDown={(e) => e.key === "Enter" && handleConfirm()}
          />
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={onCancel}>
            取消
          </Button>
          <Button variant="default" onClick={handleConfirm}>
            确认填写
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---- BulkSubjectDialog -------------------------------------------------

interface BulkSubjectDialogProps {
  open: boolean;
  targetRowCount: number;
  onConfirm: (subject: string) => void;
  onCancel: () => void;
}

export function BulkSubjectDialog({
  open,
  targetRowCount,
  onConfirm,
  onCancel,
}: BulkSubjectDialogProps) {
  const [subject, setSubject] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (open) {
      setSubject("");
      setShowSuggestions(false);
    }
  }, [open]);

  const handleConfirm = () => {
    const val = subject.trim();
    if (val) onConfirm(val);
    else onCancel();
  };

  // 候选过滤（含输入子串即显示）
  const filtered = subject.trim()
    ? STANDARD_SUBJECTS.filter((s) => s.includes(subject.trim()))
    : [];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>批量编辑科目</DialogTitle>
          <DialogDescription>
            将填写的科目应用到已选 {targetRowCount} 行，其余行不受影响。
            留空则不修改。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 relative">
          <Label htmlFor="bulk-row-subject">科目</Label>
          <Input
            id="bulk-row-subject"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            placeholder="例：行测文-言语"
            autoFocus
            onKeyDown={(e) => e.key === "Enter" && handleConfirm()}
          />
          {/* 候选下拉（简单实现，不引入 Combobox，file:// 兼容） */}
          {showSuggestions && filtered.length > 0 && (
            <ul className="absolute z-50 left-0 right-0 top-full mt-1 max-h-40 overflow-y-auto rounded-md border border-border bg-card shadow-card">
              {filtered.map((s) => (
                <li
                  key={s}
                  className="px-3 py-1.5 text-sm cursor-pointer hover:bg-secondary"
                  onMouseDown={() => {
                    setSubject(s);
                    setShowSuggestions(false);
                  }}
                >
                  {s}
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">
            标准科目共 33 项，输入可筛选候选
          </p>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={onCancel}>
            取消
          </Button>
          <Button variant="default" onClick={handleConfirm}>
            确认填写
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
