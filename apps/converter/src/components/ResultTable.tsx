/**
 * ResultTable — 13 列预览 + 编辑表格
 *
 * 列视觉映射（component-visual-spec.md §四）：
 *   - 列 9（学习记录ID）/ 列 13（文档记录id）：disabled 置灰
 *   - 列 6/7/8/10/11/12：可编辑，空值黄底，有值淡蓝底
 *   - 列 1–5：只读，普通白底
 *   - ambiguous 行：整行红底（优先级最高）
 *
 * 话术列（列 7）分组批量编辑（D8）：
 *   编辑组长时，通过 scriptGroupRef 拿快照分组 key，同步更新同组所有行。
 *
 * COLUMNS 来自 schedule-core，不在此处复制列定义（铁律 2）。
 */

import React, { useRef, useCallback } from "react";
import { COLUMNS } from "schedule-core";
import type { ScheduleRecord, ScriptGroupMap } from "schedule-core";
import EditableCell from "./EditableCell";
import { cn } from "@/lib/utils";

interface ResultTableProps {
  records: ScheduleRecord[];
  /** 话术分组快照（D8，由 App 层 useRef 维护，不可变） */
  scriptGroupMap: ScriptGroupMap;
  onRecordChange: (rowIdx: number, field: keyof ScheduleRecord, value: string) => void;
}

// 只读列（v1 原有的非编辑列：1-5）
const READ_ONLY_FIELDS = new Set(["studentName", "groupName", "date", "weekday", "timeslot"]);

export default function ResultTable({
  records,
  scriptGroupMap,
  onRecordChange,
}: ResultTableProps) {

  const handleCellChange = useCallback(
    (rowIdx: number, field: keyof ScheduleRecord, value: string) => {
      // 话术列（script）分组批量编辑（D8）
      if (field === "script") {
        const currentScript = records[rowIdx].script;
        const group = scriptGroupMap.get(currentScript);
        if (group && group.length > 1) {
          // 批量同步同组所有行
          group.forEach((idx) => {
            onRecordChange(idx, "script", value);
          });
          return;
        }
      }
      onRecordChange(rowIdx, field, value);
    },
    [records, scriptGroupMap, onRecordChange]
  );

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <div className="overflow-x-auto">
      <table className="w-full text-sm">
        {/* 表头 */}
        <thead>
          <tr className="bg-muted text-muted-foreground">
            {COLUMNS.map((col) => (
              <th
                key={col.index}
                className="px-3 py-2 text-xs font-medium text-left whitespace-nowrap"
                style={{ minWidth: `${Math.max(col.width * 7, 60)}px` }}
              >
                {col.name}
              </th>
            ))}
          </tr>
        </thead>

        {/* 数据行 */}
        <tbody>
          {records.map((record, rowIdx) => {
            const isAmbiguous = record.ambiguous;
            return (
              <tr
                key={rowIdx}
                className={cn(
                  isAmbiguous
                    ? "bg-status-fail-bg hover:bg-status-fail-bg"
                    : "bg-card hover:bg-secondary"
                )}
              >
                {COLUMNS.map((col) => {
                  const field = col.field as keyof ScheduleRecord;
                  const rawValue = record[field];
                  const value = rawValue != null ? String(rawValue) : "";

                  // 置灰列（学习记录ID / 文档记录id）
                  if (!col.editable) {
                    return (
                      <EditableCell
                        key={col.index}
                        value={value}
                        editable={false}
                        rowFail={isAmbiguous}
                      />
                    );
                  }

                  // 只读展示列（studentName / groupName / date / weekday / timeslot）
                  if (READ_ONLY_FIELDS.has(col.field)) {
                    return (
                      <td
                        key={col.index}
                        className={cn(
                          "px-3 py-2 text-sm text-foreground",
                          isAmbiguous && "text-status-fail-fg"
                        )}
                      >
                        {value}
                      </td>
                    );
                  }

                  // 可编辑列
                  return (
                    <EditableCell
                      key={col.index}
                      value={value}
                      editable={true}
                      rowFail={isAmbiguous}
                      onChange={(newVal) => handleCellChange(rowIdx, field, newVal)}
                      multiline={col.field === "script"}
                    />
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </div>
  );
}
