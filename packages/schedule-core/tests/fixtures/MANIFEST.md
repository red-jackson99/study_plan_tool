# Fixtures 清单（M1 基线）

> 目录：`packages/schedule-core/tests/fixtures/`
> 维护人：qa-engineer
> 更新日期：2026-07-18

---

## 基线样例（来自业务真实课表）

| 文件 | 来源 | 格式 | 记录数 | 用途 |
|------|------|------|-------|------|
| `baseline-v1.xlsx` | 拷贝自 `docs/v1/横版.xlsx` | 旧格式（无【】前缀标记） | 37 条 | M1 验收：解析正确、examType/subject 全空、日期格式正确 |
| `baseline-v2.xlsx` | 拷贝自 `docs/v2/横版v2.xlsx` | 新旧混存 | 37 条（3 条新格式） | M1 验收：新格式标记正确解析、旧格式不误判、混存单元格验证 |

期望输出：见 `docs/v2/测试/baseline-analysis.md`

---

## 合成样例（针对边界分支）

| 文件 | 期望 JSON | 覆盖规则 | 场景说明 |
|------|-----------|---------|---------|
| `synthetic-01-skip-keywords.xlsx` | `synthetic-01-skip-keywords.expected.json` | P3 | 休息/不安排/知识点巩固三类跳过关键词，周四有 1 条正常直播课 |
| `synthetic-02-merge-practice.xlsx` | `synthetic-02-merge-practice.expected.json` | P5 | 同天正式课+刷题（live+practice、practice_test+practice），刷题被合并跳过；周二仅有刷题无正式课，刷题保留 |
| （无 xlsx）| `synthetic-03-phone.expected.json` | V3 | 手机号提取三类（正常/无号/多号）及边界值，纯 JSON，供 phone.ts 单测直接引用 |
| `synthetic-04-ambiguous.xlsx` | `synthetic-04-ambiguous.expected.json` | T2.3 | 5 种跨类型冲突：KW_LIVE+KW_PR、KW_PT+KW_PR、KW_PT(强度检测)+KW_PR(习题)、「考」+KW_PR（J6 验证）、KW_LIVE+KW_PT |
| `synthetic-05-m-series.xlsx` | `synthetic-05-m-series.expected.json` | M1/M2/M3/M4（J1 顺序） | M2（精讲+刷题）/M3（视频）/M1（精讲单独）/M4（练习单独）各 1 条，类型均为 live（显式前缀） |
| `synthetic-06-x-series.xlsx` | `synthetic-06-x-series.expected.json` | X1~X6（J4 优先级） | X1 video+KW_PR、X2 video+模考（优先 X1）、X3 practice+精讲、X4 practice+模考（优先 X3）、X5 practice_test+精讲、X6 practice_test+刷题 |
| `synthetic-07-new-old-mixed.xlsx` | `synthetic-07-new-old-mixed.expected.json` | V1（新格式判定全分支） | 同一文件 7 种情形：新格式成功、白名单拦截×2、特征词拦截、单【】拦截×2、省考新格式 |
| `synthetic-08-empty-first-sheet.xlsx` | `synthetic-08-empty-first-sheet.expected.json` | P1 | Sheet1 为空，降级使用 Sheet2，UI 应提示 |

---

## 合成样例生成脚本

`generate-synthetic.mjs`：ESM 脚本，依赖 `xlsx` 包，执行后重新生成上述所有合成样例文件。

```bash
# 在 packages/schedule-core 目录执行（依赖 schedule-core 的 xlsx 依赖安装后）
node tests/fixtures/generate-synthetic.mjs
```

规则变更时需同步更新脚本和 expected JSON，重新执行脚本覆盖旧文件。

---

## 规则覆盖索引

| 规则 ID | 对应 fixture |
|---------|-------------|
| P1 | synthetic-08 |
| P2 | baseline-v1, baseline-v2（验证 6 组 5 行结构定位）|
| P3 | synthetic-01 |
| P4 | baseline（A 列"日期"/"时间"行不产生记录）|
| P5 | synthetic-02 |
| P6 | baseline（实测序列号 46223→2026/07/20 等）|
| V1/V2 | synthetic-07（全分支），baseline-v2（实测新旧混存）|
| V3 | synthetic-03 |
| V4 | synthetic-04（ambiguous 阻止）|
| T1 | synthetic-05/06（显式前缀保证类型）|
| T2 | synthetic-04（多类型冲突）、synthetic-06（单类型命中）|
| S1–S4 | synthetic-05（话术模板）|
| M1–M4（J1 顺序）| synthetic-05 |
| X1–X6（J4 优先级）| synthetic-06 |
