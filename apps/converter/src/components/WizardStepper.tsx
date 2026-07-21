/**
 * WizardStepper — 三步向导步骤指示器（单页常驻布局，M4c）
 *
 * 接口：statuses: [StepStatus, StepStatus, StepStatus]
 *   每步独立 done / active / todo 三态，由外部根据数据自动计算，不可点击。
 *
 * 视觉规范（component-visual-spec.md v1.1 Stepper 追加）：
 *   - done：bg-primary 青绿实心圆 + 勾号 + muted 标签（design.md 7.2 v2.0）
 *   - active：bg-primary 青绿实心圆 + 数字 + font-medium 前景字 + ring
 *   - todo：bg-card 空心白圆 + 数字 + muted 字
 *   - 连接线：前一步 done → bg-primary 青绿，否则 bg-border 淡青灰
 */

import React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type StepStatus = "done" | "active" | "todo";

const STEPS: { label: string }[] = [
  { label: "上传横版 Excel" },
  { label: "填写学员信息" },
  { label: "核对表格" },
];

interface WizardStepperProps {
  statuses: [StepStatus, StepStatus, StepStatus];
}

export default function WizardStepper({ statuses }: WizardStepperProps) {
  return (
    <nav aria-label="向导步骤" className="flex items-center gap-0 mb-6">
      {STEPS.map((step, i) => {
        const status = statuses[i];
        const isDone = status === "done";
        const isCurrent = status === "active";

        return (
          <React.Fragment key={i}>
            {/* 步骤节点 */}
            <div className="flex flex-col items-center gap-1 min-w-[72px]">
              {/* 圆圈 */}
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-colors",
                  isDone && "bg-primary border-primary text-primary-foreground",
                  isCurrent && "bg-primary border-primary text-primary-foreground",
                  status === "todo" && "bg-card border-border text-muted-foreground"
                )}
                aria-current={isCurrent ? "step" : undefined}
              >
                {isDone ? (
                  <Check className="w-4 h-4" aria-hidden />
                ) : (
                  <span>{i + 1}</span>
                )}
              </div>
              {/* 标签 */}
              <span
                className={cn(
                  "text-xs whitespace-nowrap",
                  isDone && "text-muted-foreground",
                  isCurrent && "text-foreground font-medium",
                  status === "todo" && "text-muted-foreground"
                )}
              >
                {step.label}
              </span>
            </div>

            {/* 连接线（最后一步不加） */}
            {i < STEPS.length - 1 && (
              <div
                className={cn(
                  "flex-1 h-0.5 mb-5 mx-1 transition-colors",
                  isDone ? "bg-primary" : "bg-border"
                )}
                aria-hidden
              />
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
