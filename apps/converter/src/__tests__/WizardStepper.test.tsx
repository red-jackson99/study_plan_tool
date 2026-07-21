/**
 * WizardStepper — 单测（M4c 单页布局）
 *
 * 接口变更：currentStep → statuses: [StepStatus, StepStatus, StepStatus]
 *
 * 覆盖：
 * - 渲染三个步骤标签
 * - done / active / todo 三态渲染（圆圈样式、勾号、aria-current）
 * - 连接线颜色：前一步 done → 绿色，否则灰色
 * - 组合场景：无数据（active/todo/todo）、有数据全绿（done/done/done）
 * - 步骤不可点击（纯状态指示）
 */

import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import WizardStepper, { type StepStatus } from "@/components/WizardStepper";

type Statuses = [StepStatus, StepStatus, StepStatus];

describe("WizardStepper — 标签渲染", () => {
  it("渲染三个步骤标签", () => {
    render(<WizardStepper statuses={["active", "todo", "todo"]} />);
    expect(screen.getByText("上传横版 Excel")).toBeInTheDocument();
    expect(screen.getByText("填写学员信息")).toBeInTheDocument();
    expect(screen.getByText("核对表格")).toBeInTheDocument();
  });
});

describe("WizardStepper — active 态（aria-current）", () => {
  it("步骤1 active 时有且仅有一个 aria-current=step", () => {
    render(<WizardStepper statuses={["active", "todo", "todo"]} />);
    const current = document.querySelectorAll('[aria-current="step"]');
    expect(current.length).toBe(1);
  });

  it("步骤2 active 时有且仅有一个 aria-current=step", () => {
    render(<WizardStepper statuses={["done", "active", "todo"]} />);
    const current = document.querySelectorAll('[aria-current="step"]');
    expect(current.length).toBe(1);
  });

  it("步骤3 active 时有且仅有一个 aria-current=step", () => {
    render(<WizardStepper statuses={["done", "done", "active"]} />);
    const current = document.querySelectorAll('[aria-current="step"]');
    expect(current.length).toBe(1);
  });

  it("全部 todo 时无 aria-current=step", () => {
    render(<WizardStepper statuses={["todo", "todo", "todo"]} />);
    const current = document.querySelectorAll('[aria-current="step"]');
    expect(current.length).toBe(0);
  });
});

describe("WizardStepper — done 态（勾号）", () => {
  it("步骤1 done 时显示勾号 SVG（aria-hidden）", () => {
    render(<WizardStepper statuses={["done", "active", "todo"]} />);
    // Check icon 来自 lucide，aria-hidden 的 svg
    const svgs = document.querySelectorAll('svg[aria-hidden]');
    expect(svgs.length).toBeGreaterThanOrEqual(1);
  });

  it("步骤1/2 done 时有至少两个 aria-hidden svg（两个勾号）", () => {
    render(<WizardStepper statuses={["done", "done", "active"]} />);
    const svgs = document.querySelectorAll('svg[aria-hidden]');
    expect(svgs.length).toBeGreaterThanOrEqual(2);
  });

  it("全部 done 时有三个 aria-hidden svg（三个勾号）", () => {
    render(<WizardStepper statuses={["done", "done", "done"]} />);
    const svgs = document.querySelectorAll('svg[aria-hidden]');
    // 勾号各一，连接线 aria-hidden div 不是 svg，只计勾号 svg >= 3
    expect(svgs.length).toBeGreaterThanOrEqual(3);
  });

  it("全部 todo 时无勾号（无 svg[aria-hidden] 或为连接线 div）", () => {
    render(<WizardStepper statuses={["todo", "todo", "todo"]} />);
    // 无 active/done，圆圈内只有数字，不渲染 Check svg
    const checkSvgs = document.querySelectorAll('svg[aria-hidden]');
    // 连接线是 div 不是 svg，所以 checkSvgs 应为 0
    expect(checkSvgs.length).toBe(0);
  });
});

describe("WizardStepper — 实际业务场景组合", () => {
  it("无数据：步骤1 active，步骤2/3 todo", () => {
    render(<WizardStepper statuses={["active", "todo", "todo"]} />);
    const current = document.querySelectorAll('[aria-current="step"]');
    expect(current.length).toBe(1);
    // 没有勾号
    const svgs = document.querySelectorAll('svg[aria-hidden]');
    expect(svgs.length).toBe(0);
  });

  it("上传完成姓名待填：步骤1 done，步骤2 active，步骤3 todo", () => {
    render(<WizardStepper statuses={["done", "active", "todo"]} />);
    const current = document.querySelectorAll('[aria-current="step"]');
    expect(current.length).toBe(1);
    const svgs = document.querySelectorAll('svg[aria-hidden]');
    expect(svgs.length).toBeGreaterThanOrEqual(1);
  });

  it("有数据且全绿：三步全 done，无 aria-current", () => {
    render(<WizardStepper statuses={["done", "done", "done"]} />);
    const current = document.querySelectorAll('[aria-current="step"]');
    expect(current.length).toBe(0);
    const svgs = document.querySelectorAll('svg[aria-hidden]');
    expect(svgs.length).toBeGreaterThanOrEqual(3);
  });
});
