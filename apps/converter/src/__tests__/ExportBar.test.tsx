/**
 * ExportBar — 导出栏单测
 *
 * 覆盖：
 * - 存在 ambiguous 时导出按钮禁用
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
        missingPhone={0}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={vi.fn()}
      />
    );
    const buttons = screen.getAllByRole("button");
    // 全部下载 ZIP 按钮应该 disabled
    const downloadBtn = buttons.find((b) => b.textContent?.includes("全部下载 ZIP"));
    expect(downloadBtn).toBeDisabled();
  });

  it("存在 ambiguous 时显示失败提示文字", () => {
    render(
      <ExportBar
        students={baseStudents}
        totalAmbiguous={3}
        missingPhone={0}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={vi.fn()}
      />
    );
    expect(screen.getByText(/存在 3 条转换失败/)).toBeInTheDocument();
  });

  it("无 ambiguous 无警告时点击全部下载直接触发回调", async () => {
    const onDownloadAll = vi.fn().mockResolvedValue(undefined);
    render(
      <ExportBar
        students={baseStudents}
        totalAmbiguous={0}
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
        missingPhone={2}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /全部下载 ZIP/ }));
    // "确认导出"出现在 Dialog 标题和按钮中，检查至少有一个即可
    expect(screen.getAllByText("确认导出").length).toBeGreaterThan(0);
    // "手机号缺失 2 条"同时出现在 ExportBar 摘要和 Dialog 列表中
    expect(screen.getAllByText(/手机号缺失 2 条/).length).toBeGreaterThan(0);
  });

  it("Dialog 取消后不执行下载", async () => {
    const onDownloadAll = vi.fn().mockResolvedValue(undefined);
    render(
      <ExportBar
        students={baseStudents}
        totalAmbiguous={0}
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
        missingPhone={1}
        missingExamType={0}
        missingSubject={0}
        onDownloadSingle={vi.fn()}
        onDownloadAll={onDownloadAll}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /全部下载 ZIP/ }));
    // Dialog 中的"确认导出"按钮
    const confirmBtn = screen.getAllByText("确认导出").find(
      (el) => el.tagName === "BUTTON" || el.closest("button")
    );
    fireEvent.click(confirmBtn!);
    await waitFor(() => expect(onDownloadAll).toHaveBeenCalledTimes(1));
  });
});
