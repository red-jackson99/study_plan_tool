# E2E 快照测试 — 占位骨架（M1）

> 状态：**占位，M3 里程碑补充真实快照**
> 维护人：qa-engineer
> 更新日期：2026-07-18

---

## 目录结构规划

```
tests/e2e/
├── README.md                          # 本文件（占位说明）
├── snapshots/                         # M3 补充：导出 xlsx 二进制快照或列值 JSON 快照
│   ├── baseline-v1.snapshot.json      # v1 基线样例完整转换输出快照
│   ├── baseline-v2.snapshot.json      # v2 基线样例完整转换输出快照
│   └── synthetic-*.snapshot.json     # 各合成样例转换输出快照
└── e2e-pipeline.test.ts              # M3 补充：端到端管线测试（Vitest）
```

---

## 接入点说明（M3 实现时补充）

### 快照内容

每个快照记录完整管线输出的 13 列数据（JSON 格式，不含二进制 xlsx），以便：

- 文本 diff 可读（git 可跟踪变更）；
- 改规则时显式更新快照（`vitest --update-snapshots`），避免静默回归。

快照字段：

```typescript
interface SnapshotRecord {
  studentName: string;       // 列 1（来自文件名/学员信息）
  groupName: string;         // 列 2
  date: string;              // 列 3，格式 yyyy/mm/dd
  weekday: string;           // 列 4
  timeSlot: string;          // 列 5
  courseName: string;        // 列 6（cleanName）
  script: string;            // 列 7（督学话术库）
  status: string;            // 列 8（督学情况）
  recordId: string;          // 列 9（恒为空）
  phone: string;             // 列 10
  examType: string;          // 列 11
  subject: string;           // 列 12
  docId: string;             // 列 13（恒为空）
  // 元数据
  _type: string;             // 课程类型
  _specialMode?: string;     // M 系列特殊模式（若有）
  _crossCover?: string;      // X 系列跨类型覆盖（若有）
  _ambiguous: boolean;       // 是否转换失败
}
```

### 测试文件结构（e2e-pipeline.test.ts）

```typescript
// M3 里程碑补充实现，此处仅列框架
import { describe, it, expect } from 'vitest';

describe('端到端管线快照', () => {
  it('baseline-v1: 旧格式 37 条记录全量比对', async () => {
    // 1. 读取 fixtures/baseline-v1.xlsx
    // 2. 调用 parser → classifier → scripts → phone 管线
    // 3. 与 snapshots/baseline-v1.snapshot.json 做快照比对
  });

  it('baseline-v2: 新旧混存 37 条，3 条新格式字段正确', async () => {
    // 重点断言：
    // - 记录 #1/#3/#4（7/25 Sat 9:00, 14:00; 7/21 Tue 19:00）examType="国考", subject="行测文-言语1"
    // - cleanName 已剥离前两个标记
    // - 其余 34 条 examType/subject 为空
    // - 混存旧格式单元格（【阶段模考】等）不误判
  });

  it('synthetic-04: ambiguous 条目阻止导出', async () => {
    // 断言所有 5 条记录均为 ambiguous=true
    // 断言 validateExport() 返回 { blocked: true, ambiguousList: [...] }
  });

  // ... 其余合成样例快照
});
```

### 触发时机

- M2 门禁（G2）：单测覆盖率已满足，此 e2e 目录存在但测试为 skip 状态；
- M3 里程碑：ExcelJS 导出实现后，取消 skip，补充真实快照文件；
- 规则变更：更新快照文件 + 在 git commit 中注明变更原因。

---

## 与 Vitest 单测的边界

| 层级 | 位置 | 测试内容 |
|------|------|---------|
| 单元测试 | `tests/*.test.ts` | 函数级：classifier、scripts、phone、parser（各模块单独测试，mock 边界） |
| E2E 快照 | `tests/e2e/e2e-pipeline.test.ts` | 管线级：真实 xlsx → 完整输出，端到端断言 13 列全部字段 |

E2E 快照不替代单测，两者互补：单测覆盖所有分支逻辑，E2E 保证集成管线不漂移。
