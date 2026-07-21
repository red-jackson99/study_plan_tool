/**
 * StudentInfoStep — Step2 学员信息填写（M4b / I7 / 手机号可编辑升级）
 *
 * 单文件模式：表格（单行），与多文件模式完全一致的布局
 * 批量模式：每文件一行的列表（文件名只读 + 姓名 + 群名 + 手机号可编辑 Input）
 *
 * 默认值来自 parseFileName 派生（App 层传入），用户可逐行纠正、互不串扰。
 * 群名被编辑后（onChange 触发）通知 App 层重新提取手机号（I8）。
 * 手机号字段改为可编辑，onChange 触发 onPhoneChange → App 层写回所有 records。
 *
 * 视觉规范（component-visual-spec.md v1.1 Step2）：
 *   - 姓名为必填，空时输入框 border 红色 + 提示文字
 *   - 手机号可编辑，非空非法时红框 + 提示（阻止级）；空时黄色警告文案（警告级）
 *   - table 布局，行间 border-border 分隔
 */

import React, { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { isValidPhone } from "schedule-core";

// ---- 对外接口 -------------------------------------------------------

/** 单条学员信息（Step2 的可编辑数据） */
export interface StudentInfo {
  /** 派生的文件名（去扩展名，Step2 只读显示） */
  fileName: string;
  /** 学员姓名（可编辑，空时校验报错） */
  studentName: string;
  /** 学员群名称（可编辑，改后触发 phone 重提） */
  groupName: string;
  /** 从群名提取到的手机号（只读回显，派生） */
  phone: string;
  /** 手机号提取是否成功 */
  phoneSuccess: boolean;
}

interface StudentInfoStepProps {
  infos: StudentInfo[];
  /** 姓名变更回调 */
  onStudentNameChange: (idx: number, value: string) => void;
  /** 群名变更回调（联动手机号重提） */
  onGroupNameChange: (idx: number, value: string) => void;
  /** 手机号变更回调（联动写回该学员所有 records） */
  onPhoneChange: (idx: number, value: string) => void;
}

// ---- 子组件：单行学员信息（统一 table row） ----------------------------

interface RowProps {
  idx: number;
  info: StudentInfo;
  onStudentNameChange: (idx: number, value: string) => void;
  onGroupNameChange: (idx: number, value: string) => void;
  onPhoneChange: (idx: number, value: string) => void;
}

function StudentInfoRow({
  idx,
  info,
  onStudentNameChange,
  onGroupNameChange,
  onPhoneChange,
}: RowProps) {
  const nameEmpty = !info.studentName || info.studentName.trim() === "";
  // 非空且格式非法 → 阻止级（调用领域函数，不内联正则）
  const phoneInvalid = info.phone.trim() !== "" && !isValidPhone(info.phone);

  return (
    <tr className="border-b border-border last:border-0 hover:bg-secondary/40">
      {/* 文件名（只读） */}
      <td className="px-3 py-2 text-sm text-muted-foreground whitespace-nowrap max-w-[200px] truncate" title={info.fileName}>
        {info.fileName}
      </td>

      {/* 学员姓名 */}
      <td className="px-3 py-2">
        <Input
          value={info.studentName}
          onChange={(e) => onStudentNameChange(idx, e.target.value)}
          placeholder="请填写学员姓名（必填）"
          aria-label={`学员姓名（${info.fileName}）`}
          className={cn(
            "h-8 text-sm",
            nameEmpty && "border-destructive focus-visible:ring-destructive"
          )}
        />
        {nameEmpty && (
          <p className="text-xs text-destructive mt-0.5">姓名不能为空</p>
        )}
      </td>

      {/* 群名 */}
      <td className="px-3 py-2">
        <Input
          value={info.groupName}
          onChange={(e) => onGroupNameChange(idx, e.target.value)}
          placeholder="学员群名称（可选）"
          aria-label={`学员群名称（${info.fileName}）`}
          className="h-8 text-sm"
        />
      </td>

      {/* 手机号（可编辑） */}
      <td className="px-3 py-2">
        <Input
          value={info.phone}
          onChange={(e) => onPhoneChange(idx, e.target.value)}
          placeholder={
            !info.phoneSuccess && info.phone === ""
              ? "识别失败，请手动填写11位手机号"
              : "自动识别，可修改"
          }
          aria-label={`手机号（${info.fileName}）`}
          className={cn(
            "h-8 text-sm font-mono",
            phoneInvalid && "border-destructive focus-visible:ring-destructive"
          )}
        />
        {phoneInvalid && (
          <p className="text-xs text-destructive mt-0.5">
            手机号格式不正确（应为11位手机号）
          </p>
        )}
        {!phoneInvalid && !info.phone && (
          <p className="text-xs text-status-warn-fg mt-0.5">
            {info.groupName ? "未提取到手机号" : "群名为空"}
          </p>
        )}
      </td>
    </tr>
  );
}

// ---- 主组件 ---------------------------------------------------------

export default function StudentInfoStep({
  infos,
  onStudentNameChange,
  onGroupNameChange,
  onPhoneChange,
}: StudentInfoStepProps) {
  const isBatch = infos.length > 1;

  const handleNameChange = useCallback(
    (idx: number, value: string) => onStudentNameChange(idx, value),
    [onStudentNameChange]
  );
  const handleGroupChange = useCallback(
    (idx: number, value: string) => onGroupNameChange(idx, value),
    [onGroupNameChange]
  );
  const handlePhoneChange = useCallback(
    (idx: number, value: string) => onPhoneChange(idx, value),
    [onPhoneChange]
  );

  return (
    <div className="rounded-lg border border-border bg-card shadow-card overflow-hidden">
      <div className="px-4 py-3 border-b border-border">
        <h2 className="text-base font-semibold text-foreground">
          ✏️ 填写学员信息
          {isBatch && (
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              （共 {infos.length} 个文件）
            </span>
          )}
        </h2>
        {isBatch && (
          <p className="text-xs text-muted-foreground mt-0.5">
            请确认每行的学员姓名和群名，群名修改后手机号将自动更新
          </p>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-secondary text-muted-foreground">
              <th className="px-3 py-2 text-xs font-medium text-left whitespace-nowrap w-[160px]">
                文件名
              </th>
              <th className="px-3 py-2 text-xs font-medium text-left whitespace-nowrap min-w-[140px]">
                学员姓名
                <span className="text-destructive ml-0.5">*</span>
              </th>
              <th className="px-3 py-2 text-xs font-medium text-left whitespace-nowrap min-w-[200px]">
                学员群名称
              </th>
              <th className="px-3 py-2 text-xs font-medium text-left whitespace-nowrap min-w-[160px]">
                手机号（可编辑）
              </th>
            </tr>
          </thead>
          <tbody>
            {infos.map((info, idx) => (
              <StudentInfoRow
                key={`${info.fileName}-${idx}`}
                idx={idx}
                info={info}
                onStudentNameChange={handleNameChange}
                onGroupNameChange={handleGroupChange}
                onPhoneChange={handlePhoneChange}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
