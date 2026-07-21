/**
 * ExportBar — 导出栏单测（M4b 更新 + 手机号格式校验）
 *
 * 覆盖：
 * - 存在 ambiguous 时导出按钮禁用
 * - 学员姓名为空时导出按钮禁用（M4b I9 C1）
 * - 手机号格式非法时导出按钮禁用 + 阻断文案（规则决策表 V3 扩展）
 * - 无 ambiguous 无警告时按钮可用且直接触发下载
 * - 有警告时弹出 MissingWarnDialog
 * - MissingWarnDialog 取消不执行下载
 * - MissingWarnDialog 确认执行下载
 */

import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ExportBar from "@/components/ExportBar";
import { makeRecord, makeAmbiguousRecord, makeMissingRecord } from "./helpers";

const baseStudents = [
  { studentName: "张三", records: [makeRecord()] },
];

describe("ExportBar", () => {
  it("存在 ambiguous 时全部导出按钮 disabled", () => {
    render(
      <ExportBar
        students={baseStudents}
        totalAmbiguous={1}
        totalEmptyName={0}
        totalInvalidPhone={0}
        missingPhone={0}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={vi.fn()}
      />
    );
    const buttons = screen.getAllByRole("button");
    const downloadBtn = buttons.find((b) => b.textContent?.includes("全部下载 ZIP"));
    expect(downloadBtn).toBeDisabled();
  });

  it("存在 ambiguous 时显示失败提示文字", () => {
    render(
      <ExportBar
        students={baseStudents}
        totalAmbiguous={3}
        totalEmptyName={0}
        totalInvalidPhone={0}
        missingPhone={0}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={vi.fn()}
      />
    );
    expect(screen.getByText(/存在 3 条转换失败/)).toBeInTheDocument();
  });

  it("学员姓名为空时导出按钮 disabled（M4b I9 C1）", () => {
    render(
      <ExportBar
        students={baseStudents}
        totalAmbiguous={0}
        totalEmptyName={2}
        totalInvalidPhone={0}
        missingPhone={0}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={vi.fn()}
      />
    );
    const buttons = screen.getAllByRole("button");
    const downloadBtn = buttons.find((b) => b.textContent?.includes("全部下载 ZIP"));
    expect(downloadBtn).toBeDisabled();
  });

  it("学员姓名为空时显示空名阻止提示（M4b I9）", () => {
    render(
      <ExportBar
        students={baseStudents}
        totalAmbiguous={0}
        totalEmptyName={1}
        totalInvalidPhone={0}
        missingPhone={0}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={vi.fn()}
      />
    );
    expect(screen.getByText(/学员姓名为空/)).toBeInTheDocument();
  });

  it("手机号格式非法时导出按钮 disabled（规则决策表 V3）", () => {
    render(
      <ExportBar
        students={baseStudents}
        totalAmbiguous={0}
        totalEmptyName={0}
        totalInvalidPhone={2}
        missingPhone={0}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={vi.fn()}
      />
    );
    const buttons = screen.getAllByRole("button");
    const downloadBtn = buttons.find((b) => b.textContent?.includes("全部下载 ZIP"));
    expect(downloadBtn).toBeDisabled();
  });

  it("手机号格式非法时显示阻断文案（规则决策表 V3）", () => {
    render(
      <ExportBar
        students={baseStudents}
        totalAmbiguous={0}
        totalEmptyName={0}
        totalInvalidPhone={2}
        missingPhone={0}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={vi.fn()}
      />
    );
    expect(screen.getByText(/存在 2 条手机号格式错误/)).toBeInTheDocument();
  });

  it("无 ambiguous 无空姓名无非法手机号无警告时点击全部下载直接触发回调", async () => {
    const onDownloadAll = vi.fn().mockResolvedValue(undefined);
    render(
      <ExportBar
        students={baseStudents}
        totalAmbiguous={0}
        totalEmptyName={0}
        totalInvalidPhone={0}
        missingPhone={0}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={onDownloadAll}
      />
    );
    const btn = screen.getByRole("button", { name: /全部下载 ZIP/ });
    expect(btn).not.toBeDisabled();
    fireEvent.click(btn);
    await waitFor(() => expect(onDownloadAll).toHaveBeenCalledTimes(1));
  });

  it("有警告时点击全部下载弹 MissingWarnDialog", () => {
    render(
      <ExportBar
        students={baseStudents}
        totalAmbiguous={0}
        totalEmptyName={0}
        totalInvalidPhone={0}
        missingPhone={2}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /全部下载 ZIP/ }));
    expect(screen.getAllByText("确认导出").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/手机号缺失 2 条/).length).toBeGreaterThan(0);
  });

  it("Dialog 取消后不执行下载", async () => {
    const onDownloadAll = vi.fn().mockResolvedValue(undefined);
    render(
      <ExportBar
        students={baseStudents}
        totalAmbiguous={0}
        totalEmptyName={0}
        totalInvalidPhone={0}
        missingPhone={1}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={onDownloadAll}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /全部下载 ZIP/ }));
    fireEvent.click(screen.getByText("返回修正"));
    await waitFor(() => expect(onDownloadAll).not.toHaveBeenCalled());
  });

  it("Dialog 确认后执行下载", async () => {
    const onDownloadAll = vi.fn().mockResolvedValue(undefined);
    render(
      <ExportBar
        students={baseStudents}
        totalAmbiguous={0}
        totalEmptyName={0}
        totalInvalidPhone={0}
        missingPhone={1}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={onDownloadAll}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /全部下载 ZIP/ }));
    const confirmBtn = screen.getAllByText("确认导出").find(
      (el) => el.tagName === "BUTTON" || el.closest("button")
    );
    fireEvent.click(confirmBtn!);
    await waitFor(() => expect(onDownloadAll).toHaveBeenCalledTimes(1));
  });
});
