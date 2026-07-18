/**
 * ResultTable — 预览表格单测
 *
 * 覆盖：
 * - 13 列表头渲染
 * - disabled 列（学习记录ID / 文档记录id）置灰
 * - ambiguous 整行红底
 * - 话术列分组批量编辑（D8）
 */

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import ResultTable from "@/components/ResultTable";
import { groupByScript } from "schedule-core";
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
