/**
 * config.ts — COURSE_TYPE_LABELS 全枚举覆盖测试（T3）
 *
 * 规则决策表 T3：每个 CourseType 枚举值都必须有对应的中文名映射，
 * 不允许遗漏（否则 UI 统计行/类型徽章会出现 undefined）。
 */

import { describe, it, expect } from "vitest";
import { COURSE_TYPE_LABELS } from "../src/config.js";
import type { CourseType } from "../src/types.js";

// 全量枚举值（与 types.ts 保持同步）
const ALL_COURSE_TYPES: CourseType[] = [
  "video",
  "live",
  "replay",
  "practice",
  "practice_test",
  "ambiguous",
];

describe("COURSE_TYPE_LABELS（T3 规则决策表）", () => {
  it("覆盖全部 6 个 CourseType，无遗漏", () => {
    const keys = Object.keys(COURSE_TYPE_LABELS) as CourseType[];
    expect(keys.sort()).toEqual([...ALL_COURSE_TYPES].sort());
  });

  it.each(ALL_COURSE_TYPES)(
    "CourseType '%s' 有非空中文名",
    (type) => {
      const label = COURSE_TYPE_LABELS[type];
      expect(label).toBeTruthy();
      expect(typeof label).toBe("string");
      expect(label.length).toBeGreaterThan(0);
    }
  );

  it("各类型中文名符合预期", () => {
    expect(COURSE_TYPE_LABELS.video).toBe("视频课");
    expect(COURSE_TYPE_LABELS.live).toBe("直播课");
    expect(COURSE_TYPE_LABELS.replay).toBe("直播回放");
    expect(COURSE_TYPE_LABELS.practice).toBe("刷题");
    expect(COURSE_TYPE_LABELS.practice_test).toBe("刷题+小考");
    expect(COURSE_TYPE_LABELS.ambiguous).toBe("未识别");
  });
});
