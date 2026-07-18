/**
 * StudentCard — 学员卡片单测
 *
 * 覆盖：
 * - 显示学员姓名和文件名
 * - 正确统计 Badge（课程数/失败数/缺失数）
 * - 失败数为 0 时不显示失败 Badge
 * - 批量填写 Dialog 打开/关闭
 * - 批量填写确认后触发 onBulkFill
 */

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import StudentCard from "@/components/StudentCard";
import { groupByScript } from "schedule-core";
import { makeRecord, makeAmbiguousRecord, makeMissingRecord } from "./helpers";

function wrap(ui: React.ReactElement) {
  return render(<TooltipProvider>{ui}</TooltipProvider>);
}

const baseRecords = [makeRecord(), makeRecord()];
const baseGroupMap = groupByScript(baseRecords);

describe("StudentCard", () => {
  it("显示学员姓名", () => {
    wrap(
      <StudentCard
        studentName="张三"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
      />
    );
    // 学员姓名在卡片头部 span 中，使用 getAllByText 取第一个即可
    expect(screen.getAllByText("张三").length).toBeGreaterThan(0);
  });

  it("显示文件名", () => {
    wrap(
      <StudentCard
        studentName="张三"
        fileName="张三课表.xlsx"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
      />
    );
    expect(screen.getByText("张三课表.xlsx")).toBeInTheDocument();
  });

  it("显示正确课程数 Badge", () => {
    wrap(
      <StudentCard
        studentName="张三"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
      />
    );
    expect(screen.getByText("2 条课程")).toBeInTheDocument();
  });

  it("无失败记录时不显示失败 Badge", () => {
    wrap(
      <StudentCard
        studentName="张三"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
      />
    );
    expect(screen.queryByText(/条失败/)).not.toBeInTheDocument();
  });

  it("有失败记录时显示失败 Badge", () => {
    const records = [makeRecord(), makeAmbiguousRecord()];
    wrap(
      <StudentCard
        studentName="张三"
        records={records}
        scriptGroupMap={groupByScript(records)}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
      />
    );
    expect(screen.getByText("1 条失败")).toBeInTheDocument();
  });

  it("有缺失字段时显示缺失 Badge", () => {
    const records = [makeRecord(), makeMissingRecord()];
    wrap(
      <StudentCard
        studentName="张三"
        records={records}
        scriptGroupMap={groupByScript(records)}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
      />
    );
    expect(screen.getByText(/条缺失/)).toBeInTheDocument();
  });

  it("点击批量填写按钮打开 Dialog", () => {
    wrap(
      <StudentCard
        studentName="张三"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
      />
    );
    fireEvent.click(screen.getByText("批量填写考试类型/科目"));
    expect(screen.getByText(/批量填写.*张三/)).toBeInTheDocument();
  });

  it("批量填写确认后触发 onBulkFill（BulkFillResult 对象）", () => {
    const onBulkFill = vi.fn();
    wrap(
      <StudentCard
        studentName="张三"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={onBulkFill}
      />
    );
    fireEvent.click(screen.getByText("批量填写考试类型/科目"));

    const examInput = screen.getByLabelText("考试类型");
    const subjectInput = screen.getByLabelText("科目");
    fireEvent.change(examInput, { target: { value: "省考" } });
    fireEvent.change(subjectInput, { target: { value: "申论" } });
    fireEvent.click(screen.getByText("确认填写"));

    // GAP-03：签名改为 BulkFillResult 对象
    expect(onBulkFill).toHaveBeenCalledWith({ examType: "省考", subject: "申论" });
  });

  it("批量填写取消后不触发 onBulkFill", () => {
    const onBulkFill = vi.fn();
    wrap(
      <StudentCard
        studentName="张三"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={onBulkFill}
      />
    );
    fireEvent.click(screen.getByText("批量填写考试类型/科目"));
    fireEvent.click(screen.getByText("取消"));
    expect(onBulkFill).not.toHaveBeenCalled();
  });
});
