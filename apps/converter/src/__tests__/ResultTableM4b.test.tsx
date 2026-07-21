/**
 * ResultTable M4b/M4d — 列可编辑性单测
 *
 * M4b（V-CR5 / V-CR4 / V-CR8）：列 1/2 原为可编辑
 * M4d 反馈1（J21）：列 1/2/6/10 改为 Step3 只读（普通只读，非置灰）
 *   - Step2 仍可编辑（StudentInfoStep 不经 col.editable）
 *   - Step3 ResultTable：列 1/2 现只读，不可点击进入编辑态
 *
 * 本测试文件已更新以反映 J21 变更，原 M4b 可编辑断言改为只读验证。
 * QA 请在 G4 走查中对 M4d-1/M4d-2 逐条核查。
 */

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ResultTable from "@/components/ResultTable";
import { TooltipProvider } from "@/components/ui/tooltip";
import { makeRecord } from "./helpers";
import { COLUMNS } from "schedule-core";

const makeGroupMap = () => new Map<string, number[]>();

/** ResultTable 需要在 TooltipProvider 上下文中 */
function renderWithTooltip(ui: React.ReactElement) {
  return render(<TooltipProvider>{ui}</TooltipProvider>);
}

describe("ResultTable M4d — 列 1/2/6/9 只读、列 7/8/10/11 可编辑（反馈1 J21 + J28 列序调整）", () => {
  it("列 1（学员姓名）Step3 为只读 td，单击不出现 input（J21）", () => {
    // M4d 反馈1：列 1 schema editable=false，Step3 只读，不进入编辑态
    const record = makeRecord({ studentName: "张三" });
    renderWithTooltip(
      <ResultTable
        records={[record]}
        scriptGroupMap={makeGroupMap()}
        onRecordChange={vi.fn()}
      />
    );
    const cells = screen.getAllByText("张三");
    expect(cells.length).toBeGreaterThan(0);
    fireEvent.click(cells[0]);
    // 点击后不应出现 input（只读 td，无 EditableCell）
    const inputs = document.querySelectorAll("input");
    const nameInputs = Array.from(inputs).filter(
      (i) => (i as HTMLInputElement).value === "张三"
    );
    expect(nameInputs.length).toBe(0);
  });

  it("列 2（学员群名称）Step3 为只读 td，单击不出现 input（J21）", () => {
    const record = makeRecord({ groupName: "测试群-13800138000" });
    renderWithTooltip(
      <ResultTable
        records={[record]}
        scriptGroupMap={makeGroupMap()}
        onRecordChange={vi.fn()}
      />
    );
    const cells = screen.getAllByText("测试群-13800138000");
    expect(cells.length).toBeGreaterThan(0);
    fireEvent.click(cells[0]);
    const inputs = document.querySelectorAll("input");
    const groupInputs = Array.from(inputs).filter(
      (i) => (i as HTMLInputElement).value === "测试群-13800138000"
    );
    expect(groupInputs.length).toBe(0);
  });

  it("列 7（督学话术库）可点击进入编辑（editable=true）", () => {
    // 列 7 script 仍可编辑
    const record = makeRecord({ script: "你好xx同学" });
    renderWithTooltip(
      <ResultTable
        records={[record]}
        scriptGroupMap={makeGroupMap()}
        onRecordChange={vi.fn()}
      />
    );
    const cells = screen.getAllByText("你好xx同学");
    expect(cells.length).toBeGreaterThan(0);
    fireEvent.click(cells[0]);
    // textarea（multiline=true 的 EditableCell 用 textarea）
    const inputs = document.querySelectorAll("textarea, input");
    const scriptInputs = Array.from(inputs).filter(
      (el) => (el as HTMLInputElement | HTMLTextAreaElement).value === "你好xx同学"
    );
    expect(scriptInputs.length).toBeGreaterThan(0);
  });

  it("列 3（授课时间）不可点击进入编辑（只读 td）", () => {
    const record = makeRecord({ date: "2026/07/20" });
    renderWithTooltip(
      <ResultTable
        records={[record]}
        scriptGroupMap={makeGroupMap()}
        onRecordChange={vi.fn()}
        onGroupNameChange={vi.fn()}
      />
    );
    // 日期单元格应为普通 td，不含 input
    const dateCells = screen.getAllByText("2026/07/20");
    expect(dateCells.length).toBeGreaterThan(0);
    // 点击后不出现 input
    fireEvent.click(dateCells[0]);
    const inputs = document.querySelectorAll("input");
    // 没有针对 date 字段的 input
    const dateInputs = Array.from(inputs).filter(
      (i) => (i as HTMLInputElement).value === "2026/07/20"
    );
    expect(dateInputs.length).toBe(0);
  });

  it("督学契约：前 8 列名称正确且顺序不变（V-CR8）", () => {
    renderWithTooltip(
      <ResultTable
        records={[makeRecord()]}
        scriptGroupMap={makeGroupMap()}
        onRecordChange={vi.fn()}
      />
    );
    const headers = screen.getAllByRole("columnheader");
    const expected8 = [
      "学员姓名", "学员群名称", "授课时间", "星期", "时间段",
      "课程名称", "督学话术库", "督学情况",
    ];
    expected8.forEach((name, i) => {
      expect(headers[i].textContent).toBe(name);
    });
  });

  it("第 1 列（COLUMNS[0]）必须是学员姓名（铁律 1）", () => {
    expect(COLUMNS[0].field).toBe("studentName");
    expect(COLUMNS[0].name).toBe("学员姓名");
    expect(COLUMNS[0].index).toBe(1);
  });

  it("列 3/4/5 schema editable 为 false（M4b I5）", () => {
    const col3 = COLUMNS.find((c) => c.index === 3);
    const col4 = COLUMNS.find((c) => c.index === 4);
    const col5 = COLUMNS.find((c) => c.index === 5);
    expect(col3?.editable).toBe(false);
    expect(col4?.editable).toBe(false);
    expect(col5?.editable).toBe(false);
  });

  it("列 1/2/6/9 schema editable 为 false（M4d 反馈1 J21 + J28 列序调整，Step3 只读）", () => {
    // J21：Step3 只读列 = 列1学员姓名 / 列2学员群名称 / 列6课程名称 / 列9手机号
    // J28（schema 2.3.0）：列序调整后，列9=手机号（原列10），列10=考试类型，列11=科目
    const col1 = COLUMNS.find((c) => c.index === 1);
    const col2 = COLUMNS.find((c) => c.index === 2);
    const col6 = COLUMNS.find((c) => c.index === 6);
    const col9 = COLUMNS.find((c) => c.index === 9);
    expect(col1?.editable).toBe(false);
    expect(col2?.editable).toBe(false);
    expect(col6?.editable).toBe(false);
    expect(col9?.editable).toBe(false); // 手机号 Step3 只读（J22）
  });

  it("列 7/8/10/11 schema editable 为 true（Step3 可编辑，J21 + J28 列序调整）", () => {
    // J21：Step3 4 列可编辑 = 列7督学话术库 / 列8督学情况 / 列10考试类型 / 列11科目
    // J28（schema 2.3.0）：列10=考试类型(examType)，列11=科目(subject)
    const col7 = COLUMNS.find((c) => c.index === 7);
    const col8 = COLUMNS.find((c) => c.index === 8);
    const col10 = COLUMNS.find((c) => c.index === 10);
    const col11 = COLUMNS.find((c) => c.index === 11);
    expect(col7?.editable).toBe(true);
    expect(col8?.editable).toBe(true);
    expect(col10?.editable).toBe(true); // 考试类型（examType）可编辑
    expect(col11?.editable).toBe(true); // 科目（subject）可编辑
  });
});
