/**
 * 手机号提取 + 格式校验单测（V3 / D10）
 */

import { describe, it, expect } from "vitest";
import { extractPhone, isValidPhone } from "../src/phone.js";

describe("extractPhone", () => {
  // --- 正常提取 ---
  it("从群名末尾正确提取手机号", () => {
    const result = extractPhone("*袁之格-全流程就业服务领航~26届-18221662816");
    expect(result.success).toBe(true);
    expect(result.phone).toBe("18221662816");
    expect(result.note).toBe("");
  });

  it("提取 13 开头手机号", () => {
    const result = extractPhone("张三-国考班-13812345678");
    expect(result.success).toBe(true);
    expect(result.phone).toBe("13812345678");
  });

  it("提取 19 开头手机号", () => {
    const result = extractPhone("李四群-19912341234");
    expect(result.success).toBe(true);
    expect(result.phone).toBe("19912341234");
  });

  // --- 多手机号取最后一个 ---
  it("多个手机号时取最后一个并提示", () => {
    const result = extractPhone("15011112222-某班-18033334444");
    expect(result.success).toBe(true);
    expect(result.phone).toBe("18033334444");
    expect(result.note).toContain("2 个手机号");
    expect(result.note).toContain("最后一个");
  });

  // --- 提取失败 ---
  it("群名中无手机号时返回空字符串并提示", () => {
    const result = extractPhone("王五-国考速通班");
    expect(result.success).toBe(false);
    expect(result.phone).toBe("");
    expect(result.note).toContain("未在学员群名称");
  });

  it("空字符串输入返回失败", () => {
    const result = extractPhone("");
    expect(result.success).toBe(false);
    expect(result.phone).toBe("");
    expect(result.note).toContain("为空");
  });

  // --- 边界：非手机号数字不误匹配 ---
  it("10 位数字不应匹配", () => {
    const result = extractPhone("班级-2026010101");
    expect(result.success).toBe(false);
  });

  it("12 位数字不应匹配", () => {
    const result = extractPhone("班级-202601010101");
    expect(result.success).toBe(false);
  });

  // --- 开头不合法的 11 位数字 ---
  it("11 开头的 11 位数字不应匹配", () => {
    const result = extractPhone("班级-11012345678");
    expect(result.success).toBe(false);
  });

  it("12 开头的 11 位数字不应匹配", () => {
    const result = extractPhone("班级-12012345678");
    expect(result.success).toBe(false);
  });

  // --- J10：数字词边界，防止从 12+ 位连续数字串中误截 ---
  it("J10：群名末尾是 12 位纯数字（末尾多一位）不应误截出手机号", () => {
    // 182216628160 = 11 位手机号 + 1 位尾部数字，不应截出 18221662816
    const result = extractPhone("*袁之格-全流程就业服务领航~26届-182216628160");
    expect(result.success).toBe(false);
    expect(result.phone).toBe("");
  });

  it("J10：手机号前紧邻数字不应误匹配", () => {
    // 0182216628160：前面多一位 0，整体 12 位，不应截出任何有效手机号
    const result = extractPhone("班级-0182216628160");
    expect(result.success).toBe(false);
    expect(result.phone).toBe("");
  });

  it("J10：手机号两侧有非数字分隔符时正常提取", () => {
    // 用连字符分隔，非数字边界，正常提取
    const result = extractPhone("群名-18221662816-备注");
    expect(result.success).toBe(true);
    expect(result.phone).toBe("18221662816");
  });
});

// ----------------------------------------------------------------
// isValidPhone — 格式校验（规则决策表 V3 扩展）
// ----------------------------------------------------------------

describe("isValidPhone", () => {
  // --- 合法手机号 ---
  it("合法 13 开头 11 位 → true", () => {
    expect(isValidPhone("13800138000")).toBe(true);
  });

  it("合法 15 开头 11 位 → true", () => {
    expect(isValidPhone("15012345678")).toBe(true);
  });

  it("合法 18 开头 11 位 → true", () => {
    expect(isValidPhone("18221662816")).toBe(true);
  });

  it("合法 19 开头 11 位 → true", () => {
    expect(isValidPhone("19912341234")).toBe(true);
  });

  it("合法 17 开头 11 位 → true", () => {
    expect(isValidPhone("17700000000")).toBe(true);
  });

  // --- 首尾空格 ---
  it("首尾有空格时 trim 后合法 → true", () => {
    expect(isValidPhone("  13800138000  ")).toBe(true);
  });

  // --- 位数不足 ---
  it("10 位号码 → false", () => {
    expect(isValidPhone("1380013800")).toBe(false);
  });

  it("9 位号码 → false", () => {
    expect(isValidPhone("138001380")).toBe(false);
  });

  // --- 位数超长 ---
  it("12 位号码 → false", () => {
    expect(isValidPhone("138001380001")).toBe(false);
  });

  it("13 位号码 → false", () => {
    expect(isValidPhone("1380013800012")).toBe(false);
  });

  // --- 非 1[3-9] 开头 ---
  it("10 开头 11 位 → false", () => {
    expect(isValidPhone("10012345678")).toBe(false);
  });

  it("11 开头 11 位 → false", () => {
    expect(isValidPhone("11012345678")).toBe(false);
  });

  it("12 开头 11 位 → false", () => {
    expect(isValidPhone("12012345678")).toBe(false);
  });

  it("20 开头 11 位 → false", () => {
    expect(isValidPhone("20012345678")).toBe(false);
  });

  // --- 含非数字字符 ---
  it("含连字符 → false", () => {
    expect(isValidPhone("138-0013-8000")).toBe(false);
  });

  it("含字母 → false", () => {
    expect(isValidPhone("1380013800a")).toBe(false);
  });

  it("含空格（中间）→ false", () => {
    expect(isValidPhone("138 00138000")).toBe(false);
  });

  // --- 空串 ---
  it("空字符串 → false", () => {
    expect(isValidPhone("")).toBe(false);
  });

  it("纯空格 → false", () => {
    expect(isValidPhone("   ")).toBe(false);
  });
});
