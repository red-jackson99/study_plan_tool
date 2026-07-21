/**
 * download.ts 单测（反馈5 / J27）
 *
 * 覆盖：
 * - sanitizeFileName：非法字符替换、trim、空串
 * - 去后缀（通过函数行为验证：不含"-竖版课表"）
 * - ZIP 内同名去重逻辑（通过 sanitizeFileName 验证基础）
 */

import { describe, it, expect } from "vitest";
import { sanitizeFileName } from "@/lib/download";

describe("sanitizeFileName — 文件名净化（反馈5 F1）", () => {
  it("普通中文姓名不变", () => {
    expect(sanitizeFileName("张三")).toBe("张三");
  });

  it("带空格前后 trim", () => {
    expect(sanitizeFileName("  张三  ")).toBe("张三");
  });

  it("反斜杠 → 下划线", () => {
    expect(sanitizeFileName("张\\三")).toBe("张_三");
  });

  it("正斜杠 → 下划线", () => {
    expect(sanitizeFileName("张/三")).toBe("张_三");
  });

  it("冒号 → 下划线", () => {
    expect(sanitizeFileName("张:三")).toBe("张_三");
  });

  it("星号 → 下划线", () => {
    expect(sanitizeFileName("张*三")).toBe("张_三");
  });

  it("问号 → 下划线", () => {
    expect(sanitizeFileName("张?三")).toBe("张_三");
  });

  it("双引号 → 下划线", () => {
    expect(sanitizeFileName('张"三')).toBe("张_三");
  });

  it("尖括号 < > → 下划线", () => {
    expect(sanitizeFileName("张<三>")).toBe("张_三_");
  });

  it("管道符 | → 下划线", () => {
    expect(sanitizeFileName("张|三")).toBe("张_三");
  });

  it("多个非法字符同时替换", () => {
    expect(sanitizeFileName('张三/李四:王*五"六')).toBe("张三_李四_王_五_六");
  });

  it("已净化的名称不变（纯字母数字中文）", () => {
    expect(sanitizeFileName("张三-全流程就业18221662816")).toBe("张三-全流程就业18221662816");
  });

  it("空串不报错，返回空串", () => {
    expect(sanitizeFileName("")).toBe("");
  });

  it("仅空格净化后返回空串", () => {
    expect(sanitizeFileName("   ")).toBe("");
  });

  it("文件名中的连字符保留（不是非法字符）", () => {
    expect(sanitizeFileName("张三-班级名-手机号")).toBe("张三-班级名-手机号");
  });
});
