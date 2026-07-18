/**
 * MissingWarnDialog — 缺失字段导出前确认 Dialog
 *
 * 无 ambiguous 但有缺失字段时，点击"全部下载"前弹出此 Dialog。
 * 摘要展示手机号/考试类型/科目各自的缺失数量（> 0 才列出）。
 */

import React from "react";
import { TriangleAlert } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface MissingWarnDialogProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  missingPhone: number;
  missingExamType: number;
  missingSubject: number;
}

export default function MissingWarnDialog({
  open,
  onConfirm,
  onCancel,
  missingPhone,
  missingExamType,
  missingSubject,
}: MissingWarnDialogProps) {
  const items = [
    missingPhone > 0 && `手机号缺失 ${missingPhone} 条`,
    missingExamType > 0 && `考试类型缺失 ${missingExamType} 条`,
    missingSubject > 0 && `科目缺失 ${missingSubject} 条`,
  ].filter(Boolean) as string[];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TriangleAlert className="w-5 h-5 text-status-warn-badge" />
            确认导出
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-sm text-foreground">
            以下字段存在缺失，导出后需在学习计划系统手动补填：
          </p>
          <ul className="space-y-1">
            {items.map((item, i) => (
              <li key={i} className="text-sm text-status-warn-fg font-medium">
                · {item}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            缺失字段不影响督学系统功能，仅影响学习计划系统的上传完整性。
          </p>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={onCancel}>
            返回修正
          </Button>
          <Button variant="default" onClick={onConfirm}>
            确认导出
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
