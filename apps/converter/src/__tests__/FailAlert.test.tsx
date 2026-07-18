/**
 * FailAlert — 失败清单横幅单测
 *
 * 覆盖：
 * - 无失败时不渲染
 * - 有失败时展示文件名和错误
 * - 超过 5 条有折叠展开功能
 */

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import FailAlert from "@/components/FailAlert";

describe("FailAlert", () => {
  it("无失败文件时不渲染", () => {
    const { container } = render(<FailAlert failedFiles={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("渲染失败文件名和错误", () => {
    render(
      <FailAlert
        failedFiles={[{ name: "test.xlsx", error: "格式不正确" }]}
      />
    );
    expect(screen.getByText("test.xlsx")).toBeInTheDocument();
    expect(screen.getByText(/格式不正确/)).toBeInTheDocument();
  });

  it("5 条以内不显示折叠按钮", () => {
    const files = Array.from({ length: 5 }, (_, i) => ({
      name: `file${i}.xlsx`,
      error: "err",
    }));
    render(<FailAlert failedFiles={files} />);
    expect(screen.queryByText(/展开查看全部/)).not.toBeInTheDocument();
  });

  it("超过 5 条显示折叠按钮，点击展开", () => {
    const files = Array.from({ length: 8 }, (_, i) => ({
      name: `file${i}.xlsx`,
      error: "err",
    }));
    render(<FailAlert failedFiles={files} />);
    expect(screen.getByText(/展开查看全部 8 条/)).toBeInTheDocument();
    // 初始只显示前 5 条
    expect(screen.queryByText("file7.xlsx")).not.toBeInTheDocument();

    fireEvent.click(screen.getByText(/展开查看全部 8 条/));
    // 展开后显示全部
    expect(screen.getByText("file7.xlsx")).toBeInTheDocument();
    expect(screen.getByText(/收起/)).toBeInTheDocument();
  });
});
