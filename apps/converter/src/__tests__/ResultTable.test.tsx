/**
 * ResultTable — 预览表格单测（v2.2 更新：表头中性灰 + 课程名称彩色徽章 + 单行截断）
 *
 * 覆盖：
 * - 13 列表头渲染
 * - 表头使用 bg-table-header-bg（v2.2，替代旧 bg-secondary）
 * - 课程名称列前置课程类型中文徽章（v2.2）
 * - 只读列含 whitespace-nowrap（v2.3）
 * - disabled 列（学习记录ID / 文档记录id）置灰
 * - ambiguous 整行红底
 * - 话术列分组批量编辑（D8）
 */

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import ResultTable from "@/components/ResultTable";
import { groupByScript, COURSE_TYPE_LABELS } from "schedule-core";
import { makeRecord, makeAmbiguousRecord } from "./helpers";

function wrap(ui: React.ReactElement) {
  return render(<TooltipProvider>{ui}</TooltipProvider>);
}

describe("ResultTable", () => {
  it("渲染 13 列表头", () => {
    const records = [makeRecord()];
    const groupMap = groupByScript(records);
    wrap(
      <ResultTable
        records={records}
        scriptGroupMap={groupMap}
        onRecordChange={vi.fn()}
      />
    );
    // 检查几个关键列名
    expect(screen.getByText("学员姓名")).toBeInTheDocument();
    expect(screen.getByText("学员手机号")).toBeInTheDocument();
    expect(screen.getByText("学习记录ID")).toBeInTheDocument();
    expect(screen.getByText("文档记录id")).toBeInTheDocument();
    expect(screen.getByText("考试类型")).toBeInTheDocument();
    expect(screen.getByText("科目")).toBeInTheDocument();
  });

  it("表头行使用 bg-table-header-bg（v2.2 中性灰，非 bg-secondary 淡青）", () => {
    const records = [makeRecord()];
    const groupMap = groupByScript(records);
    wrap(
      <ResultTable
        records={records}
        scriptGroupMap={groupMap}
        onRecordChange={vi.fn()}
      />
    );
    const rows = screen.getAllByRole("row");
    const headerRow = rows[0];
    expect(headerRow.className).toContain("bg-table-header-bg");
    expect(headerRow.className).not.toContain("bg-secondary");
  });

  it("课程名称列前置对应类型中文徽章（v2.2 彩色徽章）", () => {
    // makeRecord 默认 courseType = 'live'
    const records = [makeRecord({ courseType: "live" })];
    const groupMap = groupByScript(records);
    wrap(
      <ResultTable
        records={records}
        scriptGroupMap={groupMap}
        onRecordChange={vi.fn()}
      />
    );
    // 应看到 "直播课" 徽章文字
    expect(screen.getByText(COURSE_TYPE_LABELS.live)).toBeInTheDocument();
  });

  it("课程名称列前置不同类型徽章（video 类型显示视频课）", () => {
    const records = [makeRecord({ courseType: "video", courseName: "精讲视频第1讲" })];
    const groupMap = groupByScript(records);
    wrap(
      <ResultTable
        records={records}
        scriptGroupMap={groupMap}
        onRecordChange={vi.fn()}
      />
    );
    expect(screen.getByText(COURSE_TYPE_LABELS.video)).toBeInTheDocument();
  });

  it("只读列（授课时间等）含 whitespace-nowrap（v2.3 单行规则）", () => {
    const records = [makeRecord()];
    const groupMap = groupByScript(records);
    const { container } = wrap(
      <ResultTable
        records={records}
        scriptGroupMap={groupMap}
        onRecordChange={vi.fn()}
      />
    );
    // 找含"2026/07/20"文本（授课时间，只读列）的 td
    const dateCells = Array.from(container.querySelectorAll("td")).filter(
      (td) => td.textContent?.includes("2026/07/20")
    );
    expect(dateCells.length).toBeGreaterThan(0);
    dateCells.forEach((td) => {
      expect(td.className).toContain("whitespace-nowrap");
    });
  });

  it("学习记录ID 和文档记录id 列置灰（aria-disabled）", () => {
    const records = [makeRecord()];
    const groupMap = groupByScript(records);
    wrap(
      <ResultTable
        records={records}
        scriptGroupMap={groupMap}
        onRecordChange={vi.fn()}
      />
    );
    const disabledCells = screen
      .getAllByRole("cell")
      .filter((cell) => cell.getAttribute("aria-disabled") === "true");
    // 每行 2 个 disabled 列（col 9 和 col 13）
    expect(disabledCells.length).toBe(2);
  });

  it("ambiguous 行整行带红底 class", () => {
    const records = [makeAmbiguousRecord()];
    const groupMap = groupByScript(records);
    wrap(
      <ResultTable
        records={records}
        scriptGroupMap={groupMap}
        onRecordChange={vi.fn()}
      />
    );
    // 找行元素，检查有红底 class
    const rows = screen.getAllByRole("row");
    // 跳过表头行（index 0），数据行从 index 1 开始
    const dataRow = rows[1];
    expect(dataRow.className).toMatch(/bg-status-fail-bg/);
  });

  it("话术列（D8）分组批量编辑：编辑组长时同组全行同步", () => {
    const script = "今天有直播课哦~";
    const records = [
      makeRecord({ script }),
      makeRecord({ script, studentName: "李四" }),
      makeRecord({ script: "另一话术" }),
    ];
    const groupMap = groupByScript(records);
    const onRecordChange = vi.fn();

    wrap(
      <ResultTable
        records={records}
        scriptGroupMap={groupMap}
        onRecordChange={onRecordChange}
      />
    );

    // 找第一行的话术单元格并点击进入编辑
    // 话术列有值 → editable-normal-bg 的 td
    const cells = screen.getAllByRole("cell");
    // 找显示 script 内容的单元格（课程名称后面那格）
    const scriptCells = cells.filter((c) => c.textContent?.includes("今天有直播课哦~"));
    expect(scriptCells.length).toBeGreaterThan(0);

    fireEvent.click(scriptCells[0]);
    const input = screen.getAllByRole("textbox")[0];
    fireEvent.change(input, { target: { value: "新话术" } });
    fireEvent.blur(input);

    // 应该触发两次 onRecordChange（同组两行，idx=0 和 idx=1）
    const scriptCalls = onRecordChange.mock.calls.filter(
      (call: unknown[]) => call[1] === "script"
    );
    expect(scriptCalls.length).toBe(2);
    expect(scriptCalls.every((call: unknown[]) => call[2] === "新话术")).toBe(true);
  });

  it("非分组列（考试类型）单独更新，不影响其他行", () => {
    const records = [makeRecord(), makeRecord()];
    const groupMap = groupByScript(records);
    const onRecordChange = vi.fn();

    wrap(
      <ResultTable
        records={records}
        scriptGroupMap={groupMap}
        onRecordChange={onRecordChange}
      />
    );

    // 找考试类型单元格（有值"国考"）
    const cells = screen.getAllByRole("cell");
    const examTypeCells = cells.filter((c) => c.textContent === "国考");
    fireEvent.click(examTypeCells[0]);
    const input = screen.getAllByRole("textbox")[0];
    fireEvent.change(input, { target: { value: "省考" } });
    fireEvent.blur(input);

    // 只触发一次（非分组列）
    expect(onRecordChange).toHaveBeenCalledTimes(1);
    expect(onRecordChange).toHaveBeenCalledWith(0, "examType", "省考");
  });
});
