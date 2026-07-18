/**
 * FailAlert — 文件级解析失败清单横幅
 *
 * 当存在无法解析的文件（文件级错误，非 ambiguous 记录级）时展示。
 * 超过 5 条有折叠功能（Collapsible）。
 */

import React, { useState } from "react";
import { AlertCircle, ChevronDown, ChevronUp } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export interface FailedFile {
  name: string;
  error: string;
}

interface FailAlertProps {
  failedFiles: FailedFile[];
}

const PREVIEW_COUNT = 5;

export default function FailAlert({ failedFiles }: FailAlertProps) {
  const [expanded, setExpanded] = useState(false);

  if (failedFiles.length === 0) return null;

  const showExpand = failedFiles.length > PREVIEW_COUNT;
  const displayed = showExpand && !expanded
    ? failedFiles.slice(0, PREVIEW_COUNT)
    : failedFiles;

  return (
    <Alert
      variant="destructive"
      className="mb-4 border-status-fail-border bg-status-fail-bg text-status-fail-fg"
    >
      <AlertCircle className="h-4 w-4" />
      <AlertTitle className="text-status-fail-fg">
        文件解析失败 — 以下 {failedFiles.length} 个文件无法读取，请确认格式正确后重新上传
      </AlertTitle>
      <AlertDescription>
        <ul className="mt-2 space-y-1">
          {displayed.map((f, i) => (
            <li key={i} className="text-sm font-mono text-status-fail-fg">
              <span className="font-semibold">{f.name}</span>
              <span className="ml-2 text-status-fail-fg/70">— {f.error}</span>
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
                展开查看全部 {failedFiles.length} 条
              </>
            )}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
