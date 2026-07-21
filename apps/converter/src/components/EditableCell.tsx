/**
 * EditableCell — 可编辑单元格子组件
 *
 * 四态视觉状态（v2.5 规范）：
 *   - disabled：学习记录ID / 文档记录id，灰底不可点击
 *   - editable-empty：可编辑但值为空（解析失败），白底 bg-card + 琥珀黄边框 border-editable-border
 *                     + ⚠ 标记，hover:bg-editable-hover-bg（极淡浅青）
 *   - editable-normal（有值）：白底 bg-card，hover 时 bg-editable-hover-bg（极淡浅青）
 *   - editing：输入态，白底 Input
 *
 * ambiguous 行整行红底由 ResultTable 的行级 className 覆盖，hover 不变色（阻止级）。
 * 此组件不感知 ambiguous（由父层传入 rowFail 控制是否禁止编辑）。
 *
 * v2.3 变更：有值可编辑格底色从 bg-editable-normal-bg（淡青）改为 bg-card（白）
 *            并新增 hover:bg-editable-hover-bg（极淡浅青），空值格 hover 不变。
 * v2.5 变更：空值格底色从 bg-editable-bg（琥珀黄）改为 bg-card（白）
 *            保留 border border-editable-border（琥珀黄边框）和 ⚠ 标记传递可编辑语义
 *            空值格增加 hover:bg-editable-hover-bg（极淡浅青，传递"可点击"语义）
 */

import React, { useState, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface EditableCellProps {
  value: string;
  editable: boolean;
  /** 是否整行为 ambiguous 失败状态（影响 tooltip 内容和颜色，但不禁止编辑 ambiguous 行） */
  rowFail?: boolean;
  onChange?: (newValue: string) => void;
  className?: string;
  /**
   * 话术列（script）：编辑态用 Textarea 多行展开，展示态仍单行截断。
   * 注意：multiline 只影响编辑态，不影响展示态的折行行为（展示态一律单行）。
   */
  multiline?: boolean;
  /** 可选前缀节点（如课程名称列的彩色类型徽章） */
  prefix?: React.ReactNode;
}

export default function EditableCell({
  value,
  editable,
  rowFail = false,
  onChange,
  className,
  multiline = false,
  prefix,
}: EditableCellProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isEmpty = !value;

  // 进入编辑态
  const handleClick = useCallback(() => {
    if (!editable) return;
    setDraft(value);
    setEditing(true);
    // 下一帧聚焦（input 或 textarea）
    setTimeout(() => {
      if (multiline) {
        textareaRef.current?.focus();
      } else {
        inputRef.current?.focus();
      }
    }, 0);
  }, [editable, value, multiline]);

  // 保存并退出编辑态
  const handleBlur = useCallback(() => {
    setEditing(false);
    if (draft !== value) {
      onChange?.(draft);
    }
  }, [draft, value, onChange]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.currentTarget.blur();
      } else if (e.key === "Escape") {
        setDraft(value); // 还原
        setEditing(false);
      }
    },
    [value]
  );

  // 置灰不可编辑（列 12 学习记录ID / 列 13 文档记录id）
  // VIS-01：rowFail=true 时整行红底优先，置灰列须继承行级红底而非灰底
  if (!editable) {
    return (
      <td
        tabIndex={-1}
        className={cn(
          "px-3 py-1.5 text-sm cursor-not-allowed select-none",
          rowFail
            ? "bg-status-fail-bg text-status-fail-fg"
            : "bg-disabled-bg text-disabled-fg border-disabled-border",
          className
        )}
        aria-disabled="true"
      >
        {value || ""}
      </td>
    );
  }

  // 编辑态：Input（单行）或 Textarea（multiline，如话术列）
  if (editing) {
    if (multiline) {
      return (
        <td className={cn("px-1 py-1 text-sm", className)}>
          <Textarea
            ref={textareaRef}
            value={draft}
            rows={4}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={handleBlur}
            className="border-0 bg-background focus-visible:ring-2 focus-visible:ring-ring text-sm whitespace-pre-wrap resize-none"
          />
        </td>
      );
    }
    return (
      <td className={cn("px-1 py-1 text-sm", className)}>
        <Input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="h-8 border-0 bg-background focus-visible:ring-2 focus-visible:ring-ring text-sm"
        />
      </td>
    );
  }

  // 展示态（v2.5：所有列一律单行截断，禁止折行）
  // rowFail 行整行已有红底，可编辑单元格继承行底（不叠加其他底色）
  // 有值/空值可编辑格：均为白底 bg-card + hover 极淡浅青
  // 空值格额外加琥珀黄边框传递"待填写"语义
  const cellBg = rowFail
    ? "" // 继承行级红底，不叠加任何 hover 变色
    : "bg-card hover:bg-editable-hover-bg"; // 有值/空值：白底 + hover 极淡浅青

  const cellBorder = !rowFail && isEmpty
    ? "border border-editable-border" // 空值：琥珀黄边框提示需填写
    : "";

  const cellText = rowFail
    ? "text-status-fail-fg"
    : isEmpty
    ? "text-editable-fg"
    : "text-foreground";

  const content = (
    <td
      onClick={handleClick}
      className={cn(
        "px-3 py-1.5 text-sm cursor-text transition-colors whitespace-nowrap overflow-hidden",
        cellBg,
        cellBorder,
        cellText,
        className
      )}
      title={value || undefined}
    >
      {prefix ? (
        <div className="flex items-center gap-1.5 whitespace-nowrap overflow-hidden">
          {prefix}
          <span className="truncate">{value}</span>
        </div>
      ) : value ? (
        <span className="truncate block">{value}</span>
      ) : (
        <span className="text-xs select-none text-status-warn-badge opacity-80">
          ⚠ 空
        </span>
      )}
    </td>
  );

  // 空值时悬停展示 Tooltip 提示
  if (isEmpty && !rowFail) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{content}</TooltipTrigger>
        <TooltipContent>自动解析失败，请手动填写</TooltipContent>
      </Tooltip>
    );
  }

  return content;
}
