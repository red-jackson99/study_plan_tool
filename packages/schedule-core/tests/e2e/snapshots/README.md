# E2E 快照文件目录

> 状态：空（等待前端导出函数就绪后由测试首次运行自动生成）  
> 维护：qa-engineer  
> 更新：M3 里程碑

---

## 快照文件清单（M3 目标）

| 快照文件 | 来源 fixture | 记录数 | 关键断言 |
|---------|------------|--------|---------|
| `baseline-v1.snapshot.json` | `fixtures/baseline-v1.xlsx` | 37 | 全部旧格式，examType/subject 为空 |
| `baseline-v2.snapshot.json` | `fixtures/baseline-v2.xlsx` | 37 | 3 条新格式字段正确，34 条旧格式为空 |

## 快照更新方式

规则变更时须显式更新快照：

```bash
# 删除需要更新的快照文件（强制重新生成）
rm packages/schedule-core/tests/e2e/snapshots/baseline-v1.snapshot.json

# 或通过环境变量批量更新
VITEST_UPDATE_SNAPSHOTS=1 pnpm --filter schedule-core test tests/e2e
```

更新快照时须在 git commit 中注明规则变更原因，保证可追溯。

## 快照格式

每个快照文件是 `ExportedRow[]` 的 JSON 数组，每个元素对应导出表格的一行（13 列），字段名与 `read-exported-xlsx.ts` 的 `ExportedRow` 接口完全对应。
