/**
 * EditableCell — 单元格组件单测（v2.5 更新：空值格改白底 bg-card + 琥珀黄边框）
 *
 * 覆盖：
 * - disabled 列灰底
 * - 可编辑有值：白底 bg-card + hover:bg-editable-hover-bg
 * - 可编辑空值：白底 bg-card + 琥珀黄边框 border-editable-border（v2.5：去掉黄底）
 * - 展示态无 whitespace-pre-wrap（单行截断）
 * - multiline 编辑态用 Textarea
 * - rowFail 行不叠加底色
 */

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import EditableCell from "@/components/EditableCell";

// 包裹 TooltipProvider（Tooltip 需要 Provider 上下文）
function wrap(ui: React.ReactElement) {
  return render(
    <TooltipProvider>
      <table>
        <tbody>
          <tr>{ui}</tr>
        </tbody>
      </table>
    </TooltipProvider>
  );
}

describe("EditableCell", () => {
  it("disabled 列不可编辑，有灰底样式", () => {
    wrap(<EditableCell value="" editable={false} />);
    const cell = screen.getByRole("cell");
    expect(cell).toHaveAttribute("aria-disabled", "true");
    expect(cell.className).toMatch(/bg-disabled-bg/);
  });

  it("可编辑有值时显示值并带白底（v2.3：bg-card，不再是 bg-editable-normal-bg）", () => {
    wrap(<EditableCell value="国考" editable={true} />);
    const cell = screen.getByRole("cell");
    expect(cell).toHaveTextContent("国考");
    // v2.3：有值 → 白底 bg-card，不再用淡青底
    expect(cell.className).toMatch(/bg-card/);
    expect(cell.className).not.toMatch(/bg-editable-normal-bg/);
  });

  it("可编辑有值时包含 hover:bg-editable-hover-bg（v2.3 新增）", () => {
    wrap(<EditableCell value="国考" editable={true} />);
    const cell = screen.getByRole("cell");
    expect(cell.className).toContain("hover:bg-editable-hover-bg");
  });

  it("可编辑有值时展示态无 whitespace-pre-wrap（单行规则，v2.3）", () => {
    wrap(<EditableCell value="国考" editable={true} multiline={true} />);
    const cell = screen.getByRole("cell");
    // 展示态不应有 whitespace-pre-wrap（multiline 只影响编辑态 Textarea）
    expect(cell.className).not.toContain("whitespace-pre-wrap");
  });

  it("可编辑空值时显示提示符号，白底 + 琥珀黄边框（v2.5：去掉黄底）", () => {
    wrap(<EditableCell value="" editable={true} />);
    const cell = screen.getByRole("cell");
    // v2.5：白底（不再是黄底）
    expect(cell.className).not.toMatch(/bg-editable-bg/);
    expect(cell.className).toMatch(/bg-card/);
    // 保留琥珀黄边框传递"待填写"语义
    expect(cell.className).toContain("border-editable-border");
    // 空值时仍显示 ⚠ 提示
    expect(cell.textContent).toContain("⚠");
  });

  it("可编辑空值时含 hover:bg-editable-hover-bg（v2.5 空值格也有 hover 变色）", () => {
    wrap(<EditableCell value="" editable={true} />);
    const cell = screen.getByRole("cell");
    expect(cell.className).toContain("hover:bg-editable-hover-bg");
  });

  it("单击进入编辑态，显示 input", () => {
    wrap(<EditableCell value="行测" editable={true} onChange={vi.fn()} />);
    const cell = screen.getByRole("cell");
    fireEvent.click(cell);
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("编辑后失焦触发 onChange", () => {
    const onChange = vi.fn();
    wrap(<EditableCell value="行测" editable={true} onChange={onChange} />);
    fireEvent.click(screen.getByRole("cell"));
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "申论" } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith("申论");
  });

  it("按 Escape 取消编辑不触发 onChange", () => {
    const onChange = vi.fn();
    wrap(<EditableCell value="行测" editable={true} onChange={onChange} />);
    fireEvent.click(screen.getByRole("cell"));
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "申论" } });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("按 Enter 提交编辑（blur 触发 onChange）", () => {
    const onChange = vi.fn();
    wrap(<EditableCell value="行测" editable={true} onChange={onChange} />);
    fireEvent.click(screen.getByRole("cell"));
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "申论" } });
    fireEvent.keyDown(input, { key: "Enter" });
    // Enter 触发 blur，blur 触发 onChange
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith("申论");
  });

  it("值未改变失焦不触发 onChange", () => {
    const onChange = vi.fn();
    wrap(<EditableCell value="行测" editable={true} onChange={onChange} />);
    fireEvent.click(screen.getByRole("cell"));
    const input = screen.getByRole("textbox");
    fireEvent.blur(input);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("rowFail=true 时继承行级红底，不叠加 bg-card 或 bg-editable-bg", () => {
    wrap(<EditableCell value="" editable={true} rowFail={true} />);
    const cell = screen.getByRole("cell");
    // rowFail 行：cellBg 为空，不叠加 bg-card 或 bg-editable-bg
    expect(cell.className).not.toMatch(/bg-editable-bg/);
    expect(cell.className).not.toMatch(/bg-card/);
  });

  it("disabled 列忽略点击，不进入编辑态", () => {
    wrap(<EditableCell value="123" editable={false} />);
    const cell = screen.getByRole("cell");
    fireEvent.click(cell);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  // VIS-01：失败行（rowFail=true）的置灰列用红底，不用灰底
  it("VIS-01 失败行的置灰列用红底（status-fail-bg），而非灰底（disabled-bg）", () => {
    wrap(<EditableCell value="" editable={false} rowFail={true} />);
    const cell = screen.getByRole("cell");
    expect(cell).toHaveAttribute("aria-disabled", "true");
    expect(cell.className).toMatch(/bg-status-fail-bg/);
    expect(cell.className).not.toMatch(/bg-disabled-bg/);
  });

  // GAP-05：置灰列有 tabIndex={-1}，不在 Tab 焦点序中
  it("GAP-05 置灰列 tabIndex 为 -1", () => {
    wrap(<EditableCell value="123" editable={false} />);
    const cell = screen.getByRole("cell");
    expect(cell).toHaveAttribute("tabindex", "-1");
  });
});
