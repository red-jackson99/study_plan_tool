/**
 * BulkFillDialog — 按学员批量填写考试类型/科目（PRD 3.6 / D8）
 *
 * 填写后覆盖该学员全部行的 examType 和 subject，已手动修改的行同样覆盖。
 *
 * GAP-03：留空字段不清除原值，只对"用户实际填了值的字段"应用。
 *   onConfirm 回调中，undefined 表示该字段用户留空（不应用），
 *   非 undefined 字符串表示用户填写了值（覆盖全部行）。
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

export interface BulkFillResult {
  /** 用户填写的考试类型（undefined = 留空不改） */
  examType: string | undefined;
  /** 用户填写的科目（undefined = 留空不改） */
  subject: string | undefined;
}

interface BulkFillDialogProps {
  open: boolean;
  studentName: string;
  /** 当前学员现有的 examType/subject（用于预填） */
  currentExamType?: string;
  currentSubject?: string;
  onConfirm: (result: BulkFillResult) => void;
  onCancel: () => void;
}

export default function BulkFillDialog({
  open,
  studentName,
  currentExamType = "",
  currentSubject = "",
  onConfirm,
  onCancel,
}: BulkFillDialogProps) {
  const [examType, setExamType] = useState(currentExamType);
  const [subject, setSubject] = useState(currentSubject);

  // 每次打开时同步当前值
  useEffect(() => {
    if (open) {
      setExamType(currentExamType);
      setSubject(currentSubject);
    }
  }, [open, currentExamType, currentSubject]);

  const handleConfirm = () => {
    const trimmedExamType = examType.trim();
    const trimmedSubject = subject.trim();
    // GAP-03：留空（trim 后为空字符串）则不传（undefined），不清除原值
    onConfirm({
      examType: trimmedExamType !== "" ? trimmedExamType : undefined,
      subject: trimmedSubject !== "" ? trimmedSubject : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>批量填写 — {studentName}</DialogTitle>
          <DialogDescription>
            填写后将覆盖该学员所有行的考试类型和科目，已手动修改的行同样覆盖。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bulk-exam-type">考试类型</Label>
            <Input
              id="bulk-exam-type"
              value={examType}
              onChange={(e) => setExamType(e.target.value)}
              placeholder="例：国考"
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bulk-subject">科目</Label>
            <Input
              id="bulk-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="例：行测文-言语1"
              onKeyDown={(e) => e.key === "Enter" && handleConfirm()}
            />
          </div>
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
