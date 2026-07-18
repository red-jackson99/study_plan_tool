/**
 * MissingWarnDialog — 缺失字段确认 Dialog 单测
 *
 * 覆盖：
 * - 只展示 > 0 的缺失项
 * - 确认触发 onConfirm
 * - 取消触发 onCancel
 */

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import MissingWarnDialog from "@/components/MissingWarnDialog";

describe("MissingWarnDialog", () => {
  it("open=false 不渲染", () => {
    render(
      <MissingWarnDialog
        open={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        missingPhone={1}
        missingExamType={0}
        missingSubject={0}
      />
    );
    expect(screen.queryByText("确认导出")).not.toBeInTheDocument();
  });

  it("只展示 > 0 的缺失项", () => {
    render(
      <MissingWarnDialog
        open={true}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        missingPhone={3}
        missingExamType={0}
        missingSubject={5}
      />
    );
    expect(screen.getByText(/手机号缺失 3 条/)).toBeInTheDocument();
    expect(screen.queryByText(/考试类型/)).not.toBeInTheDocument();
    expect(screen.getByText(/科目缺失 5 条/)).toBeInTheDocument();
  });

  it("点确认触发 onConfirm", () => {
    const onConfirm = vi.fn();
    render(
      <MissingWarnDialog
        open={true}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
        missingPhone={1}
        missingExamType={0}
        missingSubject={0}
      />
    );
    // "确认导出"同时出现在标题和按钮中，用 role 精准定位按钮
    fireEvent.click(screen.getByRole("button", { name: "确认导出" }));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("点取消触发 onCancel", () => {
    const onCancel = vi.fn();
    render(
      <MissingWarnDialog
        open={true}
        onConfirm={vi.fn()}
        onCancel={onCancel}
        missingPhone={1}
        missingExamType={0}
        missingSubject={0}
      />
    );
    fireEvent.click(screen.getByText("返回修正"));
    expect(onCancel).toHaveBeenCalled();
  });
});
