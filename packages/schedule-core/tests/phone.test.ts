/**
 * 手机号提取单测（V3 / D10）
 */

import { describe, it, expect } from "vitest";
import { extractPhone } from "../src/phone.js";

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
