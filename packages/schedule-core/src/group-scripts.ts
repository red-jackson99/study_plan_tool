/**
 * 话术分组工具（D8）
 *
 * 设计决策 D8：进入编辑态时调用 groupByScript() 一次性建立不可变分组映射
 * （存 useRef），编辑组长按分组 key 批量同步。
 *
 * 分组基于初始话术值，与当前编辑值分离，避免 App 内混入分组逻辑。
 */

import type { ScheduleRecord } from "./types.js";

// ----------------------------------------------------------------
// 公开类型
// ----------------------------------------------------------------

/**
 * 话术分组映射
 * key：督学话术库（script）文本（相同话术为同一组）
 * value：该分组下所有记录的 index（在原 records 数组中的位置）
 */
export type ScriptGroupMap = Map<string, number[]>;

// ----------------------------------------------------------------
// 公开 API
// ----------------------------------------------------------------

/**
 * 按相同话术对记录列表分组（纯函数）
 *
 * @param records 课程记录列表
 * @returns ScriptGroupMap（key = 话术文本，value = 下标数组）
 *
 * 用途：UI 编辑态调用一次后存 useRef；
 *   编辑某组的话术时，按 key 找到所有下标批量同步更新。
 *
 * 注意：
 * - 话术为空字符串的记录统一归入 key="" 的分组，UI 层可按需过滤。
 * - video 类型 script 恒为空，会全部归入 key="" 组——UI 层通常不对 video 做批量编辑。
 * - 分组基于调用时的 script 快照，不随后续编辑变化（由 useRef 保证不可变性）。
 */
export function groupByScript(records: ScheduleRecord[]): ScriptGroupMap {
  const map: ScriptGroupMap = new Map();

  for (let i = 0; i < records.length; i++) {
    const script = records[i].script;
    const existing = map.get(script);
    if (existing) {
      existing.push(i);
    } else {
      map.set(script, [i]);
    }
  }

  return map;
}
