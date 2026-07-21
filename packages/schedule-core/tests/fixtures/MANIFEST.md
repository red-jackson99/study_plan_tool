# Fixtures 清单（M1 基线 + M2 边界补充）

> 目录：`packages/schedule-core/tests/fixtures/`
> 维护人：qa-engineer
> 更新日期：2026-07-21（M4d Wave2 补充 synthetic-19：V6/V7 科目识别全场景）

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
| （无 xlsx，纯 JSON）| `synthetic-09-t1-priority.expected.json` | T1 优先级 | T1 命中后不进 T2：T1.1（含刷题关键词的 replay）/T1.2（含直播关键词的 practice_test）/T1.3（多类型关键词 live）/T1.4（video）/T1.5（practice），验证 T1 阻止 T2 冲突检测 |
| （无 xlsx，纯 JSON）| `synthetic-10-t23-combos.expected.json` | T2.3 ≥2 类组合 | 补充 T2.3 未覆盖组合：题】+模考、题/天+小考、5000题+强度检测、三组全命中、「考」+题库、直播+习题 |
| （无 xlsx，纯 JSON）| `synthetic-11-j6-kao.expected.json` | J6 | 「考」带括号 → KW_PT 命中；普通"考"/"备考"/"考试" → 不命中 → video |
| （无 xlsx，纯 JSON）| `synthetic-12-m5-dead.expected.json` | M5 弃用（J1 顺序修正） | live 含刷题/练习 → 命中 M4；M5 死规则永不触发；同时验证 M2>M1、M3>M1 |
| （无 xlsx，纯 JSON）| `synthetic-13-j12-skip.expected.json` | P3/J12 | 含跳过关键词的复合单元格（"休息+刷题"/"不安排+直播"/"知识点巩固-复习行测"）→ 命中即整体跳过 |
| （无 xlsx，纯 JSON）| `synthetic-14-v1-boundary.expected.json` | V1 边界 | 补充白名单（视频课/刷题/刷题+小考）、特征词（精析/精讲/直播/视频/刷题）、双【】不连续、第 1 个【】为空等旧格式边界；含事业单位新格式正例 |
| （无 xlsx，纯 JSON）| `synthetic-15-j10-phone-boundary.expected.json` | V3/J10 | 12/16/20 位数字串词边界防误截；10 位不足不匹配；多号取最后（V3 不变）|
| （无 xlsx，纯 JSON）| `synthetic-16-j11-live-boundary.expected.json` | J11 | 精讲/专项/理论不属于 T2 KW_LIVE：含精讲的纯习题 → practice；含精讲+直播 → ambiguous |
| （无 xlsx，纯 JSON）| `synthetic-17-filename-irregular.expected.json` | V-CR9/C3/M4b | 文件名不规范 6 种场景：无 `-`（姓名空）、`-` 开头（姓名空）、手机号在最前（姓名退化）、多 `-`（姓名仍取第一 `-` 前）、纯数字（姓名空+手机号无）、含括号特殊字符（正常切分）；含 Step2 预期行为说明 |
| （无 xlsx，纯 JSON）| `synthetic-18-groupname-phone-retrigger.expected.json` | V-CR4/V3/J10/C2/M4b | 群名改后手机号重提 9 个场景：无号→有号、有号→无号、单号→多号、多号→单号、中间→末尾、词边界超长数字不误截×2、批量行独立不串扰、Step3 联动重提（C2 决策）|
| `synthetic-19-subject-kw.xlsx` + `.expected.json` | `synthetic-19-subject-kw.expected.json` | V6/V7/J23/J24/J25 | V6 关键词识别：细分科目命中（行测文-言语/数量关系/判断推理等）/ 短写命中（行政法 / 刑法 / 民法等）/ 粗兜底行测 / V6 未命中留空（J25）/ 5 危险词不误伤 / 裸"资料"(Q1 不落) / 通信类补充；V7 归一化成功（标准科目全集）/ V7 归一化失败（保留原文，BUG-1 场景）；J23 字面优先 / J24 子串冲突防护；共 49 条记录，测试文件：tests/e2e/synthetic-19-subject.test.ts（54 个用例）|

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
| P3/J12（复合跳过）| synthetic-13 |
| P4 | baseline（A 列"日期"/"时间"行不产生记录）|
| P5 | synthetic-02 |
| P6 | baseline（实测序列号 46223→2026/07/20 等）|
| V1/V2（主干）| synthetic-07（全分支），baseline-v2（实测新旧混存）|
| V1/V2（边界补充）| synthetic-14（白名单全 5 项、特征词 7 种、结构边界）|
| V3 | synthetic-03 |
| V3/J10（词边界）| synthetic-15 |
| V4 | synthetic-04（ambiguous 阻止）|
| T1（优先级）| synthetic-09 |
| T1 | synthetic-05/06（显式前缀保证类型）|
| T2 | synthetic-04（多类型冲突 5 种）、synthetic-10（补充 6 种）|
| T2/J6 | synthetic-11（「考」带括号正反例）|
| S1–S4 | synthetic-05（话术模板）|
| M1–M4（J1 顺序）| synthetic-05 |
| M2>M1/M3>M1/M5 弃用（J1 深度验证）| synthetic-12 |
| X1–X6（J4 优先级）| synthetic-06 |
| J11（KW_LIVE = 仅直播）| synthetic-16 |
| V-CR9/C3（文件名不规范容错）| synthetic-17 |
| V-CR4/V3/J10/C2（群名改后手机号重提）| synthetic-18 |
| V6（关键词识别全场景 + 危险词防护）| synthetic-19 |
| V7（归一化成功 / 失败保留原文）| synthetic-19 |
| J23（字面优先）| synthetic-19 |
| J24（最长优先命中即止 / 子串冲突防护）| synthetic-19 |
| J25（未命中留空警告放行）| synthetic-19 |
| Q1（裸"资料"不落）| synthetic-19 |
| BUG-1 回归（V7 归一化失败警告静默，warnings 死代码）| synthetic-19（S19-F 套件）|
