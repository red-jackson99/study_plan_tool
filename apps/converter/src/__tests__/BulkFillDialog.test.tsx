/**
 * BulkFillDialog — 批量填写 Dialog 单测
 *
 * 覆盖：
 * - 打开后显示学员姓名
 * - 确认后触发 onConfirm 携带正确值
 * - 取消不触发 onConfirm
 * - GAP-03：留空字段返回 undefined（不清空原值）
 */

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import BulkFillDialog from "@/components/BulkFillDialog";

describe("BulkFillDialog", () => {
  it("打开时显示学员姓名", () => {
    render(
      <BulkFillDialog
        open={true}
        studentName="张三"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByText(/批量填写.*张三/)).toBeInTheDocument();
  });

  it("两个字段都填写时 onConfirm 携带两个值", () => {
    const onConfirm = vi.fn();
    render(
      <BulkFillDialog
        open={true}
        studentName="张三"
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />
    );

    const examInput = screen.getByLabelText("考试类型");
    const subjectInput = screen.getByLabelText("科目");

    fireEvent.change(examInput, { target: { value: "省考" } });
    fireEvent.change(subjectInput, { target: { value: "申论" } });

    fireEvent.click(screen.getByText("确认填写"));
    expect(onConfirm).toHaveBeenCalledWith({ examType: "省考", subject: "申论" });
  });

  it("点取消触发 onCancel 不触发 onConfirm", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <BulkFillDialog
        open={true}
        studentName="张三"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );
    fireEvent.click(screen.getByText("取消"));
    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("预填 currentExamType/currentSubject 会显示在输入框", () => {
    render(
      <BulkFillDialog
        open={true}
        studentName="张三"
        currentExamType="国考"
        currentSubject="行测"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect((screen.getByLabelText("考试类型") as HTMLInputElement).value).toBe("国考");
    expect((screen.getByLabelText("科目") as HTMLInputElement).value).toBe("行测");
  });

  it("不显示时（open=false）不渲染内容", () => {
    render(
      <BulkFillDialog
        open={false}
        studentName="张三"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.queryByText(/批量填写/)).not.toBeInTheDocument();
  });

  // GAP-03：留空字段返回 undefined，不清空原值
  it("GAP-03 考试类型留空时 onConfirm.examType 为 undefined", () => {
    const onConfirm = vi.fn();
    render(
      <BulkFillDialog
        open={true}
        studentName="张三"
        currentExamType="国考"
        currentSubject="行测"
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />
    );
    // 清空考试类型，保留科目
    const examInput = screen.getByLabelText("考试类型");
    fireEvent.change(examInput, { target: { value: "" } });
    fireEvent.click(screen.getByText("确认填写"));
    // examType 留空 → undefined（不清除），subject 有值 → "行测"
    expect(onConfirm).toHaveBeenCalledWith({ examType: undefined, subject: "行测" });
  });

  it("GAP-03 科目留空时 onConfirm.subject 为 undefined", () => {
    const onConfirm = vi.fn();
    render(
      <BulkFillDialog
        open={true}
        studentName="张三"
        currentExamType="国考"
        currentSubject="行测"
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />
    );
    // 清空科目，保留考试类型
    const subjectInput = screen.getByLabelText("科目");
    fireEvent.change(subjectInput, { target: { value: "" } });
    fireEvent.click(screen.getByText("确认填写"));
    expect(onConfirm).toHaveBeenCalledWith({ examType: "国考", subject: undefined });
  });

  it("GAP-03 两字段都留空时 onConfirm 两个字段均为 undefined", () => {
    const onConfirm = vi.fn();
    render(
      <BulkFillDialog
        open={true}
        studentName="张三"
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />
    );
    // 初始均为空，直接确认
    fireEvent.click(screen.getByText("确认填写"));
    expect(onConfirm).toHaveBeenCalledWith({ examType: undefined, subject: undefined });
  });
});
