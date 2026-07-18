/**
 * EditableCell — 可编辑单元格子组件
 *
 * 三种视觉状态：
 *   - disabled：学习记录ID / 文档记录id，灰底不可点击
 *   - editable-empty：可编辑但值为空（解析失败），黄底 + Tooltip
 *   - editable-normal：可编辑且有值，淡蓝底
 *   - editing：输入态，白底 Input
 *
 * ambiguous 行整行红底由 ResultTable 的行级 className 覆盖。
 * 此组件不感知 ambiguous（由父层传入 rowFail 控制是否禁止编辑）。
 */

import React, { useState, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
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
  /** 话术列需要换行展示 */
  multiline?: boolean;
}

export default function EditableCell({
  value,
  editable,
  rowFail = false,
  onChange,
  className,
  multiline = false,
}: EditableCellProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  const isEmpty = !value;

  // 进入编辑态
  const handleClick = useCallback(() => {
    if (!editable) return;
    setDraft(value);
    setEditing(true);
    // 下一帧聚焦
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [editable, value]);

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

  // 置灰不可编辑（列 9 学习记录ID / 列 13 文档记录id）
  // VIS-01：rowFail=true 时整行红底优先，置灰列须继承行级红底而非灰底
  if (!editable) {
    return (
      <td
        tabIndex={-1}
        className={cn(
          "px-3 py-2 text-sm cursor-not-allowed select-none",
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

  // 编辑态：Input
  if (editing) {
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

  // 展示态
  // rowFail 行整行已有红底，可编辑单元格不叠加黄底（红底优先级更高）
  const cellBg = rowFail
    ? "" // 继承行级红底
    : isEmpty
    ? "bg-editable-bg"
    : "bg-editable-normal-bg";

  const cellText = rowFail
    ? "text-status-fail-fg"
    : isEmpty
    ? "text-editable-fg"
    : "text-foreground";

  const content = (
    <td
      onClick={handleClick}
      className={cn(
        "px-3 py-2 text-sm cursor-text transition-colors",
        cellBg,
        cellText,
        multiline && "whitespace-pre-wrap break-words min-w-[200px]",
        !multiline && "truncate max-w-[160px]",
        className
      )}
      title={!multiline ? value : undefined}
    >
      {value || (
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
