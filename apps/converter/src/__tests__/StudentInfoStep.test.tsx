/**
 * StudentInfoStep — Step2 学员信息填写单测（M4b I7 + 手机号可编辑升级）
 *
 * 覆盖：
 * - 单文件模式：表格单行布局，姓名/群名默认值正确回显
 * - 批量模式：每文件一行，互不串扰
 * - 姓名为空时显示必填提示
 * - 群名变更触发 onGroupNameChange 回调
 * - 手机号 Input 回显（getByDisplayValue）
 * - 手机号输入触发 onPhoneChange(idx, value)
 * - 非法手机号显示格式错误提示（阻止级）
 * - 空手机号显示 muted 警告（非阻止级）
 * - 批量模式各行手机号 idx 正确
 */

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import StudentInfoStep, { type StudentInfo } from "@/components/StudentInfoStep";

function makeInfo(overrides: Partial<StudentInfo> = {}): StudentInfo {
  return {
    fileName: "张三-全流程就业服务领航~26届-13800138000",
    studentName: "张三",
    groupName: "张三-全流程就业服务领航~26届-13800138000",
    phone: "13800138000",
    phoneSuccess: true,
    ...overrides,
  };
}

describe("StudentInfoStep — 单文件模式", () => {
  it("显示学员姓名默认值", () => {
    render(
      <StudentInfoStep
        infos={[makeInfo()]}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    const input = screen.getByDisplayValue("张三");
    expect(input).toBeInTheDocument();
  });

  it("显示群名默认值", () => {
    render(
      <StudentInfoStep
        infos={[makeInfo()]}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    expect(screen.getByDisplayValue("张三-全流程就业服务领航~26届-13800138000")).toBeInTheDocument();
  });

  it("手机号以 Input 形式回显（getByDisplayValue）", () => {
    render(
      <StudentInfoStep
        infos={[makeInfo()]}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    // 手机号现为 Input，需用 getByDisplayValue 而非 getByText
    expect(screen.getByDisplayValue("13800138000")).toBeInTheDocument();
  });

  it("姓名为空时显示必填提示", () => {
    render(
      <StudentInfoStep
        infos={[makeInfo({ studentName: "" })]}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    expect(screen.getByText(/姓名不能为空/)).toBeInTheDocument();
  });

  it("手机号为空且识别失败时 placeholder 提示识别失败", () => {
    render(
      <StudentInfoStep
        infos={[makeInfo({ phone: "", phoneSuccess: false })]}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    // placeholder 中应包含"识别失败"
    const phoneInput = screen.getByPlaceholderText(/识别失败/);
    expect(phoneInput).toBeInTheDocument();
  });

  it("手机号为空且识别失败时显示 muted 警告文案（非红框）", () => {
    render(
      <StudentInfoStep
        infos={[makeInfo({ phone: "", phoneSuccess: false })]}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    // 空手机号 + 有群名 → 显示"未提取到手机号"（与多文件模式一致）
    expect(screen.getByText(/未提取到手机号/)).toBeInTheDocument();
  });

  it("非法手机号显示格式错误提示", () => {
    render(
      <StudentInfoStep
        infos={[makeInfo({ phone: "138001380", phoneSuccess: true })]}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    expect(screen.getByText(/手机号格式不正确/)).toBeInTheDocument();
  });

  it("合法手机号不显示格式错误提示", () => {
    render(
      <StudentInfoStep
        infos={[makeInfo({ phone: "13800138000", phoneSuccess: true })]}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    expect(screen.queryByText(/手机号格式不正确/)).not.toBeInTheDocument();
  });

  it("姓名输入变更触发 onStudentNameChange", () => {
    const onStudentNameChange = vi.fn();
    render(
      <StudentInfoStep
        infos={[makeInfo()]}
        onStudentNameChange={onStudentNameChange}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    const input = screen.getByDisplayValue("张三");
    fireEvent.change(input, { target: { value: "李四" } });
    expect(onStudentNameChange).toHaveBeenCalledWith(0, "李四");
  });

  it("群名输入变更触发 onGroupNameChange", () => {
    const onGroupNameChange = vi.fn();
    render(
      <StudentInfoStep
        infos={[makeInfo()]}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={onGroupNameChange}
        onPhoneChange={vi.fn()}
      />
    );
    const input = screen.getByDisplayValue("张三-全流程就业服务领航~26届-13800138000");
    fireEvent.change(input, { target: { value: "新群名-13900139000" } });
    expect(onGroupNameChange).toHaveBeenCalledWith(0, "新群名-13900139000");
  });

  it("手机号 Input 变更触发 onPhoneChange(0, value)", () => {
    const onPhoneChange = vi.fn();
    render(
      <StudentInfoStep
        infos={[makeInfo()]}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={onPhoneChange}
      />
    );
    const phoneInput = screen.getByDisplayValue("13800138000");
    fireEvent.change(phoneInput, { target: { value: "13900139000" } });
    expect(onPhoneChange).toHaveBeenCalledWith(0, "13900139000");
  });

  it("单文件模式头部不显示「共 N 个文件」计数", () => {
    render(
      <StudentInfoStep
        infos={[makeInfo()]}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    expect(screen.queryByText(/共 \d+ 个文件/)).not.toBeInTheDocument();
  });

  it("单文件模式以表格布局渲染，文件名显示在表格行中", () => {
    render(
      <StudentInfoStep
        infos={[makeInfo()]}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    // 文件名应出现在 td 中（表格布局）
    expect(screen.getByText("张三-全流程就业服务领航~26届-13800138000")).toBeInTheDocument();
  });

  it("空手机号且群名为空时显示「群名为空」警告", () => {
    render(
      <StudentInfoStep
        infos={[makeInfo({ phone: "", phoneSuccess: false, groupName: "" })]}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    expect(screen.getByText(/群名为空/)).toBeInTheDocument();
  });
});

describe("StudentInfoStep — 批量模式", () => {
  const infos = [
    makeInfo({ fileName: "张三课表", studentName: "张三", groupName: "群A-13800138000", phone: "13800138000" }),
    makeInfo({ fileName: "李四课表", studentName: "李四", groupName: "群B-13900139000", phone: "13900139000" }),
  ];

  it("每文件一行，文件名只读显示", () => {
    render(
      <StudentInfoStep
        infos={infos}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    expect(screen.getByText("张三课表")).toBeInTheDocument();
    expect(screen.getByText("李四课表")).toBeInTheDocument();
  });

  it("两行姓名分别显示", () => {
    render(
      <StudentInfoStep
        infos={infos}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    expect(screen.getByDisplayValue("张三")).toBeInTheDocument();
    expect(screen.getByDisplayValue("李四")).toBeInTheDocument();
  });

  it("两行手机号分别以 Input 回显", () => {
    render(
      <StudentInfoStep
        infos={infos}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    expect(screen.getByDisplayValue("13800138000")).toBeInTheDocument();
    expect(screen.getByDisplayValue("13900139000")).toBeInTheDocument();
  });

  it("修改第 1 行姓名不影响第 2 行（idx 正确传递）", () => {
    const onStudentNameChange = vi.fn();
    render(
      <StudentInfoStep
        infos={infos}
        onStudentNameChange={onStudentNameChange}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    const inputs = screen.getAllByDisplayValue(/张三|李四/);
    // 修改第一个姓名输入
    fireEvent.change(inputs[0], { target: { value: "王五" } });
    expect(onStudentNameChange).toHaveBeenCalledWith(0, "王五");
    // 第二行不受影响
    expect(onStudentNameChange).not.toHaveBeenCalledWith(1, expect.anything());
  });

  it("修改第 2 行群名传 idx=1", () => {
    const onGroupNameChange = vi.fn();
    render(
      <StudentInfoStep
        infos={infos}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={onGroupNameChange}
        onPhoneChange={vi.fn()}
      />
    );
    const groupInputs = screen.getAllByDisplayValue(/群A|群B/);
    fireEvent.change(groupInputs[1], { target: { value: "新群B-13900139000" } });
    expect(onGroupNameChange).toHaveBeenCalledWith(1, "新群B-13900139000");
  });

  it("修改第 1 行手机号触发 onPhoneChange(0, value)", () => {
    const onPhoneChange = vi.fn();
    render(
      <StudentInfoStep
        infos={infos}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={onPhoneChange}
      />
    );
    // 精确用 aria-label 定位手机号输入框，避免误匹配群名框
    const phoneInput0 = screen.getByRole("textbox", { name: /手机号（张三课表）/ });
    fireEvent.change(phoneInput0, { target: { value: "13700137000" } });
    expect(onPhoneChange).toHaveBeenCalledWith(0, "13700137000");
  });

  it("修改第 2 行手机号触发 onPhoneChange(1, value)", () => {
    const onPhoneChange = vi.fn();
    render(
      <StudentInfoStep
        infos={infos}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={onPhoneChange}
      />
    );
    // 精确用 aria-label 定位手机号输入框，避免误匹配群名框
    const phoneInput1 = screen.getByRole("textbox", { name: /手机号（李四课表）/ });
    fireEvent.change(phoneInput1, { target: { value: "13700137001" } });
    expect(onPhoneChange).toHaveBeenCalledWith(1, "13700137001");
  });

  it("批量模式非法手机号显示格式错误提示", () => {
    const batchWithBadPhone = [
      makeInfo({ fileName: "张三课表", phone: "138001380", phoneSuccess: true }),
      makeInfo({ fileName: "李四课表", phone: "13900139000", phoneSuccess: true }),
    ];
    render(
      <StudentInfoStep
        infos={batchWithBadPhone}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    expect(screen.getByText(/手机号格式不正确/)).toBeInTheDocument();
  });

  it("显示批量文件数量提示", () => {
    render(
      <StudentInfoStep
        infos={infos}
        onStudentNameChange={vi.fn()}
        onGroupNameChange={vi.fn()}
        onPhoneChange={vi.fn()}
      />
    );
    expect(screen.getByText(/共 2 个文件/)).toBeInTheDocument();
  });
});
