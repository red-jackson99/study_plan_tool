/**
 * AmbiguousAlert — ambiguous 记录级转换失败横幅
 *
 * 展示所有学员中 ambiguous=true 的条目（课程类型无法识别）。
 * 这类条目会阻止导出（铁律 7）。
 * 超过 5 条有折叠功能。
 */

import React, { useState } from "react";
import { AlertCircle, ChevronDown, ChevronUp } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ScheduleRecord } from "schedule-core";

interface AmbiguousAlertProps {
  /** 所有 ambiguous 记录（跨学员汇总） */
  records: Array<{ studentName: string; record: ScheduleRecord }>;
}

const PREVIEW_COUNT = 5;

export default function AmbiguousAlert({ records }: AmbiguousAlertProps) {
  const [expanded, setExpanded] = useState(false);

  if (records.length === 0) return null;

  const showExpand = records.length > PREVIEW_COUNT;
  const displayed = showExpand && !expanded
    ? records.slice(0, PREVIEW_COUNT)
    : records;

  return (
    <Alert
      className="mb-4 border-status-fail-border bg-status-fail-bg"
    >
      <AlertCircle className="h-4 w-4 text-status-fail-fg" />
      <AlertTitle className="text-status-fail-fg">
        转换失败 — 以下 {records.length} 条课程无法识别类型，请修正原始课表后重新上传
      </AlertTitle>
      <AlertDescription>
        <ul className="mt-2 space-y-1">
          {displayed.map(({ studentName, record }, i) => (
            <li key={i} className="text-sm font-mono text-status-fail-fg">
              <span className="font-semibold">{studentName}</span>
              <span className="mx-1">·</span>
              <span>{record.date} {record.timeslot}</span>
              <span className="mx-1">·</span>
              <span className="text-status-fail-fg/80">
                {record.rawName || record.courseName || "(空)"}
              </span>
            </li>
          ))}
        </ul>
        {showExpand && (
          <Button
            variant="link"
            size="sm"
            className="mt-2 h-auto p-0 text-status-fail-fg underline"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? (
              <>
                <ChevronUp className="w-3 h-3 mr-1" />
                收起
              </>
            ) : (
              <>
                <ChevronDown className="w-3 h-3 mr-1" />
                展开查看全部 {records.length} 条
              </>
            )}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
