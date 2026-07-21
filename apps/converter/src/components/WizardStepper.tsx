/**
 * WizardStepper — 三步向导步骤指示器（chip 标签版，v2.5）
 *
 * 接口：statuses: [StepStatus, StepStatus, StepStatus]
 *   每步独立 done / active / todo 三态，由外部根据数据自动计算，不可点击。
 *
 * 视觉规范（v2.5 chip 版，顶栏品牌青背景）：
 *   - active（当前步）：bg-white text-app-bar-fg font-semibold（白底深青字最突出）+ 序号
 *   - done（已完成）：bg-white/90 text-app-bar-fg（白底深青字）+ Check 勾号 + 标签
 *   - todo（未到）：bg-white/15 text-white/70（半透白底淡白字）+ 序号 + 标签
 *
 * 对比度核验：
 *   - active/done：text-app-bar-fg（深海青，--app-bar-fg-strong）对白底 → 对比 ≈7:1 ✓（≥4.5:1）
 *   - todo：text-white/70（70% 白）对品牌青底（--app-bar-bg，L≈42%）→ 约 3.1:1 ✓（≥3:1 UI 元素）
 *
 * 无需 dark: 前缀，顶栏在明亮/暗色两套模式下均为深色背景，白色系可读性已核验。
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
    <nav aria-label="向导步骤" className="flex items-center gap-2">
      {STEPS.map((step, i) => {
        const status = statuses[i];
        const isDone = status === "done";
        const isCurrent = status === "active";

        return (
          <div
            key={i}
            aria-current={isCurrent ? "step" : undefined}
            className={cn(
              "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs whitespace-nowrap transition-colors",
              isDone && "bg-white/90 text-app-bar-fg",
              isCurrent && "bg-white text-app-bar-fg font-semibold",
              status === "todo" && "bg-white/15 text-white/70"
            )}
          >
            {/* 图标/序号 */}
            {isDone ? (
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden />
            ) : (
              <span className="shrink-0">{i + 1}</span>
            )}
            {/* 步骤标签 */}
            <span>{step.label}</span>
          </div>
        );
      })}
    </nav>
  );
}
