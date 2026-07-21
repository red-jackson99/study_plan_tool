/**
 * WizardStepper — 三步向导步骤指示器（单页常驻布局，M4c）
 *
 * 接口：statuses: [StepStatus, StepStatus, StepStatus]
 *   每步独立 done / active / todo 三态，由外部根据数据自动计算，不可点击。
 *
 * 视觉规范（焕新 v1.0：步骤条移入深海青顶栏，全部改为白色系）：
 *   - done：bg-white/90 白底圆 + text-app-bar 深海青勾号 + text-white/60 标签
 *   - active：bg-white/20 半透明白底 + text-white 数字 + ring-2 ring-white/60 光晕 + text-white font-semibold 标签
 *   - todo：bg-transparent border-white/30 描边圆 + text-white/40 数字 + text-white/40 标签
 *   - 连接线 done → bg-white/70，todo → bg-white/25
 *
 * 注意：无需 dark: 前缀，顶栏在明亮/暗色两套模式下均为深色背景，白色系可读性已核验（见设计方案 7.2）。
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
    <nav aria-label="向导步骤" className="flex items-center gap-0">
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
                  isDone && "bg-white/90 border-transparent text-app-bar",
                  isCurrent && "bg-white/20 border-white/30 text-white ring-2 ring-white/60 ring-offset-0",
                  status === "todo" && "bg-transparent border-white/30 text-white/40"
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
                  isDone && "text-white/60",
                  isCurrent && "text-white font-semibold",
                  status === "todo" && "text-white/40"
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
                  isDone ? "bg-white/70" : "bg-white/25"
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
