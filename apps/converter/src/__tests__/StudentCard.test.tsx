/**
 * StudentCard — 学员卡片单测（v2.2 更新：统计行 + 下载按钮）
 *
 * 覆盖：
 * - 显示学员姓名和文件名
 * - 正确统计 Badge（课程数/失败数/缺失数）
 * - 失败数为 0 时不显示失败 Badge
 * - 批量填写 Dialog 打开/关闭
 * - 批量填写确认后触发 onBulkFill
 * - 课程类型统计行渲染（v2.2 新增）
 * - "下载本学员"按钮存在并调用 onDownloadSingle（v2.2 新增）
 * - 有 ambiguous 时下载按钮 disabled（v2.2 新增）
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

  // ---- v2.2 新增测试：课程类型统计行 ----

  it("统计行显示课程总数", () => {
    wrap(
      <StudentCard
        studentName="张三"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
      />
    );
    expect(screen.getByText(/共 2 条/)).toBeInTheDocument();
  });

  it("统计行显示对应课程类型中文名（live → 直播课）", () => {
    // makeRecord 默认 courseType = 'live'
    wrap(
      <StudentCard
        studentName="张三"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
      />
    );
    // 统计行里应出现 "直播课" 徽章文字
    const badges = screen.getAllByText("直播课");
    // 至少一个（统计行中的）
    expect(badges.length).toBeGreaterThan(0);
  });

  it("统计行中 count=0 的类型不渲染", () => {
    // baseRecords 全为 live，不应出现"视频课"
    wrap(
      <StudentCard
        studentName="张三"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
      />
    );
    // 统计行不应有视频课徽章（如有其他行也不影响，这里找不到即可）
    // 注意 ResultTable 里 courseName 列可能也有徽章，所以不能用 queryByText，
    // 而是确认统计行容器里没有"视频课"
    const statRow = screen.getByText(/共 2 条/).closest("div");
    expect(statRow).not.toBeNull();
    expect(statRow!.textContent).not.toContain("视频课");
  });

  // ---- v2.2 新增测试：下载本学员按钮 ----

  it("传入 onDownloadSingle 时显示下载按钮", () => {
    wrap(
      <StudentCard
        studentName="张三"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
        studentIdx={0}
        onDownloadSingle={vi.fn()}
      />
    );
    expect(screen.getByText("下载本学员")).toBeInTheDocument();
  });

  it("不传 onDownloadSingle 时不显示下载按钮", () => {
    wrap(
      <StudentCard
        studentName="张三"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
      />
    );
    expect(screen.queryByText("下载本学员")).not.toBeInTheDocument();
  });

  it("点击下载按钮调用 onDownloadSingle(studentIdx)", () => {
    const onDownloadSingle = vi.fn();
    wrap(
      <StudentCard
        studentName="张三"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
        studentIdx={2}
        onDownloadSingle={onDownloadSingle}
      />
    );
    fireEvent.click(screen.getByText("下载本学员"));
    expect(onDownloadSingle).toHaveBeenCalledWith(2);
  });

  it("有 ambiguous 记录时下载按钮 disabled", () => {
    const records = [makeAmbiguousRecord()];
    wrap(
      <StudentCard
        studentName="张三"
        records={records}
        scriptGroupMap={groupByScript(records)}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
        studentIdx={0}
        onDownloadSingle={vi.fn()}
      />
    );
    const downloadBtn = screen.getByText("下载本学员").closest("button");
    expect(downloadBtn).toBeDisabled();
  });

  it("无 ambiguous 时下载按钮可用", () => {
    wrap(
      <StudentCard
        studentName="张三"
        records={baseRecords}
        scriptGroupMap={baseGroupMap}
        onRecordChange={vi.fn()}
        onBulkFill={vi.fn()}
        studentIdx={0}
        onDownloadSingle={vi.fn()}
      />
    );
    const downloadBtn = screen.getByText("下载本学员").closest("button");
    expect(downloadBtn).not.toBeDisabled();
  });
});
