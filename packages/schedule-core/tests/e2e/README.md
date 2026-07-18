# E2E 快照测试

> 状态：**骨架就位（M3），测试套件 skip 中，等待前端 exportToExcel 函数实现后接入**
> 维护人：qa-engineer
> 更新日期：2026-07-18（M3 骨架完成）

---

## 目录结构（M3 实际状态）

```
tests/e2e/
├── README.md                          # 本文件
├── read-exported-xlsx.ts              # 读回工具：ExcelJS 读取导出文件 + 规格断言辅助
├── e2e-pipeline.test.ts              # 端到端管线测试（Vitest，套件 skip 中）
└── snapshots/
    ├── README.md                      # 快照更新说明
    ├── baseline-v1.snapshot.json      # 首次运行自动生成（当前为空）
    └── baseline-v2.snapshot.json      # 首次运行自动生成（当前为空）
```

---

## 接入说明（前端实现 exportToExcel 后操作步骤）

1. 打开 `e2e-pipeline.test.ts`，找到 TODO 注释（共 3 处）；
2. 将占位的 `exportToExcel` 替换为真实导出函数（路径待前端确认）；
3. 在 setup 函数中补充 `parseSchedule` 调用（TODO 标注处）；
4. 将各 `describe.skip` 改为 `describe`（去掉 `.skip`）；
5. 运行 `pnpm --filter schedule-core test tests/e2e` — 首次运行会自动生成快照文件；
6. 检查快照内容是否符合 `baseline-analysis.md` 的期望，若有误则修复导出函数；
7. 提交快照文件 + 测试通过记录，报告 G3 审计结论。

## 快照更新方式

规则变更后须显式更新快照（防止静默回归）：

```bash
# 方式 1：删除快照文件，重新运行自动生成
del packages\schedule-core\tests\e2e\snapshots\baseline-v1.snapshot.json

# 方式 2：设置环境变量批量更新
VITEST_UPDATE_SNAPSHOTS=1 pnpm --filter schedule-core test tests/e2e
```

更新快照时须在 git commit message 中注明规则变更原因，确保可追溯。

## G3 规格断言说明

`read-exported-xlsx.ts` 提供的 `assertExportSpec()` 函数实现了 `G3-导出规格比对基准.md` 中全部 39 条断言：
- 13 条列名断言（COL-01~13-NAME）
- 13 条列宽断言（COL-01~13-WIDTH）
- 4 条单元格属性断言（COL-06-WRAP / DAT-09-EMPTY / DAT-13-EMPTY / DAT-03-DATE）
- 9 条全局结构断言（C-01~09）

在 `e2e-pipeline.test.ts` 套件 A 中一次性调用 `assertExportSpec(result)` 即可完成全部规格比对。

## 触发时机

- M3 里程碑前：测试 skip 中（骨架就位，仅 SP1 体积测试非 skip）；
- M3 导出完成：取消 skip，首次运行建立快照；
- 规则变更：更新快照 + git 注明原因；
- G3 审计：套件 A + 套件 B + SP1 三项全通过 → G3 通过。

---

## 与 Vitest 单测的边界

| 层级 | 位置 | 测试内容 |
|------|------|---------|
| 单元测试 | `tests/*.test.ts` | 函数级：classifier、scripts、phone、parser（各模块单独测试，mock 边界） |
| E2E 快照 | `tests/e2e/e2e-pipeline.test.ts` | 管线级：真实 xlsx → 完整输出，端到端断言 13 列全部字段 |

E2E 快照不替代单测，两者互补：单测覆盖所有分支逻辑，E2E 保证集成管线不漂移。
