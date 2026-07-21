/**
 * BulkRowDialog — 行级批量编辑对话框单测（反馈4 / J26）
 *
 * 覆盖：
 * - BulkExamTypeDialog：填值后 onConfirm 被调用，留空不调用
 * - BulkSubjectDialog：填值后 onConfirm 被调用，科目候选来自 STANDARD_SUBJECTS
 * - GAP-03：留空不清空原值（onConfirm 不被调用）
 */

import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { BulkExamTypeDialog, BulkSubjectDialog } from "@/components/BulkRowDialog";
import { STANDARD_SUBJECTS } from "schedule-core";

describe("BulkExamTypeDialog — 行级批量编辑考试类型（反馈4）", () => {
  it("渲染并显示目标行数", () => {
    render(
      <BulkExamTypeDialog
        open={true}
        targetRowCount={3}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByText(/已选 3 行/)).toBeTruthy();
  });

  it("填入考试类型后点确认触发 onConfirm", async () => {
    const onConfirm = vi.fn();
    render(
      <BulkExamTypeDialog
        open={true}
        targetRowCount={2}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />
    );
    const input = screen.getByPlaceholderText("例：国考");
    fireEvent.change(input, { target: { value: "省考" } });
    fireEvent.click(screen.getByText("确认填写"));
    expect(onConfirm).toHaveBeenCalledWith("省考");
  });

  it("GAP-03：留空点确认不触发 onConfirm（改为触发 onCancel）", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <BulkExamTypeDialog
        open={true}
        targetRowCount={2}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );
    fireEvent.click(screen.getByText("确认填写"));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
  });

  it("点取消触发 onCancel", () => {
    const onCancel = vi.fn();
    render(
      <BulkExamTypeDialog
        open={true}
        targetRowCount={2}
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />
    );
    fireEvent.click(screen.getByText("取消"));
    expect(onCancel).toHaveBeenCalled();
  });
});

describe("BulkSubjectDialog — 行级批量编辑科目（反馈4）", () => {
  it("渲染并显示目标行数", () => {
    render(
      <BulkSubjectDialog
        open={true}
        targetRowCount={5}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByText(/已选 5 行/)).toBeTruthy();
  });

  it("填入科目后点确认触发 onConfirm", () => {
    const onConfirm = vi.fn();
    render(
      <BulkSubjectDialog
        open={true}
        targetRowCount={2}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />
    );
    const input = screen.getByPlaceholderText("例：行测文-言语");
    fireEvent.change(input, { target: { value: "申论" } });
    fireEvent.click(screen.getByText("确认填写"));
    expect(onConfirm).toHaveBeenCalledWith("申论");
  });

  it("GAP-03：留空点确认不触发 onConfirm", () => {
    const onConfirm = vi.fn();
    render(
      <BulkSubjectDialog
        open={true}
        targetRowCount={2}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />
    );
    fireEvent.click(screen.getByText("确认填写"));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("STANDARD_SUBJECTS 供候选导入（config 中来源正确）", () => {
    // 验证 STANDARD_SUBJECTS 可从 schedule-core 导入，候选列表有效
    expect(STANDARD_SUBJECTS.length).toBe(33);
    expect(STANDARD_SUBJECTS).toContain("申论");
    expect(STANDARD_SUBJECTS).toContain("行测文-言语");
  });
});
