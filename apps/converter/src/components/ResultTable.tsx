/**
 * ResultTable — 13 列预览 + 编辑表格（M4d 更新）
 *
 * 列可编辑性由 vertical-schema.ts 的 column.editable 字段决定（铁律 2）：
 *   - 列 1（学员姓名）/ 列 2（学员群名称）/ 列 6（课程名称）/ 列 10（学员手机号）：
 *     M4d 反馈1 改为 editable=false，Step3 普通只读（不置灰，白底）
 *   - 列 3–5（授课时间/星期/时间段）：schema editable=false，只读显示
 *   - 列 7/8/11/12：可编辑（editable=true），表头加铅笔图标暗示（R1）
 *   - 列 12（学习记录ID）/ 列 13（文档记录id）：editable=false，置灰
 *
 * checkbox 纯 UI 列（反馈4）：
 *   不进 COLUMNS/schema（铁律 2），额外渲染在 COLUMNS.map() 之前。
 *   受控 props：selectedRows / onRowSelectChange / onSelectAll。
 *
 * COLUMNS 来自 schedule-core，不在此处复制列定义（铁律 2）。
 */

import React, { useCallback } from "react";
import { Pencil } from "lucide-react";
import { COLUMNS, COURSE_TYPE_LABELS } from "schedule-core";
import type { ScheduleRecord, ScriptGroupMap, CourseType } from "schedule-core";
import { Checkbox } from "@/components/ui/checkbox";
import EditableCell from "./EditableCell";
import { cn } from "@/lib/utils";

// ----------------------------------------------------------------
// CourseTypeBadge — 课程名称列彩色类型徽章
// 类型→类名静态查找表（禁止动态拼接，避免 Tailwind purge）
// practice_test 为浅底深字，其余 5 类为深实心+白字
// ----------------------------------------------------------------

const COURSE_TYPE_BADGE_CLASSES: Record<CourseType, string> = {
  video:          "bg-course-video-badge text-white",
  live:           "bg-course-live-badge text-white",
  replay:         "bg-course-replay-badge text-white",
  practice:       "bg-course-practice-badge text-white",
  practice_test:  "bg-course-practice_test-badge text-course-practice_test-fg",
  ambiguous:      "bg-course-ambiguous-badge text-white",
};

function CourseTypeBadge({ type }: { type: CourseType }) {
  return (
    <span
      className={cn(
        "text-2xs font-medium px-1.5 py-0.5 rounded select-none pointer-events-none flex-shrink-0",
        COURSE_TYPE_BADGE_CLASSES[type]
      )}
      aria-label={COURSE_TYPE_LABELS[type]}
    >
      {COURSE_TYPE_LABELS[type]}
    </span>
  );
}

// 纯只读列（解析派生、不可编辑）：date / weekday / timeslot（schema editable=false 但不 disabled）
// 注意：列 12（studyRecordId）/ 列 13（docRecordId）也是 editable=false 但要置灰（disabled 样式）
// 通过 DISABLED_FIELDS 区分"只读展示"与"置灰禁用"
// 反馈1（J21）：列 1/2/6/10 改为 editable=false，但语义是"有真实内容的只读"，
//              不加入 DISABLED_FIELDS，走普通只读路径（白底，与列 3/4/5 一致）
const DISABLED_FIELDS = new Set(["studyRecordId", "docRecordId"]);

// 可编辑列（7/8/11/12）的字段名，供表头加铅笔图标（R1）
const EDITABLE_FIELDS = new Set(["script", "status", "examType", "subject"]);

interface ResultTableProps {
  records: ScheduleRecord[];
  /** 话术分组快照（D8，由 App 层 useRef 维护，不可变） */
  scriptGroupMap: ScriptGroupMap;
  onRecordChange: (rowIdx: number, field: keyof ScheduleRecord, value: string) => void;
  /** 群名被改后通知 App 层重新提取手机号（M4b I8） */
  onGroupNameChange?: (rowIdx: number, newGroupName: string) => void;
  /** 反馈4：多选行集合（rowIdx 集合），由 StudentCard 本地管理 */
  selectedRows?: Set<number>;
  /** 反馈4：单行选中/取消回调 */
  onRowSelectChange?: (rowIdx: number, checked: boolean) => void;
  /** 反馈4：全选/取消全选回调 */
  onSelectAll?: (checked: boolean) => void;
}

export default function ResultTable({
  records,
  scriptGroupMap,
  onRecordChange,
  onGroupNameChange,
  selectedRows,
  onRowSelectChange,
  onSelectAll,
}: ResultTableProps) {

  const handleCellChange = useCallback(
    (rowIdx: number, field: keyof ScheduleRecord, value: string) => {
      // 话术列（script）分组批量编辑（D8）
      if (field === "script") {
        const currentScript = records[rowIdx].script;
        const group = scriptGroupMap.get(currentScript);
        if (group && group.length > 1) {
          group.forEach((idx) => {
            onRecordChange(idx, "script", value);
          });
          return;
        }
      }

      onRecordChange(rowIdx, field, value);

      // 群名改后触发手机号重提（M4b I8）
      if (field === "groupName" && onGroupNameChange) {
        onGroupNameChange(rowIdx, value);
      }
    },
    [records, scriptGroupMap, onRecordChange, onGroupNameChange]
  );

  // 反馈4：全选状态计算
  const hasSelection = !!(selectedRows && onRowSelectChange && onSelectAll);
  const selectedCount = selectedRows?.size ?? 0;
  const allSelected = records.length > 0 && selectedCount === records.length;
  const someSelected = selectedCount > 0 && !allSelected;

  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <div className="overflow-x-auto">
      <table className="w-full text-sm">
        {/* 表头 */}
        <thead>
          <tr className="bg-table-header-bg text-table-header-fg">
            {/* 反馈4：checkbox 纯 UI 列（不进 COLUMNS/schema） */}
            {hasSelection && (
              <th className="px-3 py-2 w-10 text-center" aria-label="全选">
                <Checkbox
                  checked={allSelected ? true : someSelected ? "indeterminate" : false}
                  onCheckedChange={(val) => onSelectAll?.(val === true)}
                  aria-label="全选/取消全选"
                />
              </th>
            )}
            {COLUMNS.map((col) => (
              <th
                key={col.index}
                className="px-3 py-2 text-xs font-medium text-left whitespace-nowrap"
                style={{ minWidth: `${Math.max(col.width * 7, 60)}px` }}
              >
                {col.name}
                {/* 反馈1 R1：可编辑列（7/8/11/12）表头加铅笔图标暗示 */}
                {EDITABLE_FIELDS.has(col.field) && (
                  <Pencil
                    className="w-3 h-3 inline ml-1 text-primary opacity-80"
                    aria-hidden="true"
                  />
                )}
              </th>
            ))}
          </tr>
        </thead>

        {/* 数据行 */}
        <tbody>
          {records.map((record, rowIdx) => {
            const isAmbiguous = record.ambiguous;
            const isSelected = selectedRows?.has(rowIdx) ?? false;
            // 行态优先级：fail 红 > 选中青 > 默认白（用户要求去掉 warn 整行黄底）
            // 字段级缺失仍由 EditableCell 格子边框 + ExportBar 汇总提示，不做行级染色
            const rowBg = isAmbiguous
              ? "bg-status-fail-bg"
              : isSelected
              ? "bg-selected-row-bg"
              : "bg-card hover:bg-editable-hover-bg";
            return (
              <tr
                key={rowIdx}
                className={cn(rowBg)}
              >
                {/* 反馈4：checkbox 纯 UI 列 */}
                {hasSelection && (
                  <td className="px-3 py-1.5 w-10 text-center">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={(val) => onRowSelectChange?.(rowIdx, val === true)}
                      aria-label={`选择第 ${rowIdx + 1} 行`}
                      className={cn(isAmbiguous && "opacity-70")}
                    />
                  </td>
                )}
                {COLUMNS.map((col) => {
                  const field = col.field as keyof ScheduleRecord;
                  const rawValue = record[field];
                  const value = rawValue != null ? String(rawValue) : "";

                  // 置灰列（学习记录ID / 文档记录id）
                  if (DISABLED_FIELDS.has(col.field)) {
                    return (
                      <EditableCell
                        key={col.index}
                        value={value}
                        editable={false}
                        rowFail={isAmbiguous}
                      />
                    );
                  }

                  // 只读展示列（schema editable=false，非置灰）：
                  //   - 列 3/4/5（授课时间/星期/时间段）
                  //   - 列 1/2/6/10（反馈1 J21 改为只读，普通白底，不置灰）
                  if (!col.editable) {
                    // 课程名称列（col.field === "courseName"）：前置彩色类型徽章
                    if (col.field === "courseName") {
                      return (
                        <td
                          key={col.index}
                          className={cn(
                            "px-3 py-1.5 text-sm text-foreground whitespace-nowrap overflow-hidden",
                            isAmbiguous && "text-status-fail-fg"
                          )}
                          style={{ minWidth: "160px" }}
                        >
                          <div className="flex items-center gap-1.5 whitespace-nowrap overflow-hidden">
                            <CourseTypeBadge type={record.courseType} />
                            <span
                              className="truncate"
                              title={value}
                            >
                              {value}
                            </span>
                          </div>
                        </td>
                      );
                    }
                    return (
                      <td
                        key={col.index}
                        className={cn(
                          "px-3 py-1.5 text-sm text-foreground whitespace-nowrap",
                          isAmbiguous && "text-status-fail-fg"
                        )}
                        title={value}
                      >
                        <span className="truncate block">{value}</span>
                      </td>
                    );
                  }

                  // 可编辑列（7/8/11/12）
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
