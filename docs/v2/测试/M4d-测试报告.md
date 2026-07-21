# M4d 需求优化测试报告

> 报告编号：M4d-QA-Report-v1.0
> 报告日期：2026-07-21
> 测试工程师：qa-engineer
> 报告范围：M4d 5 条需求优化反馈（反馈1–5，J21–J27/V6/V7）的自动化测试全量验证
> 被测版本：schedule-core 7 个测试文件 / converter 12 个测试文件（截至 2026-07-21 06:26）

---

## 一、执行总结

### 全量测试结果

| 包 | 测试文件数 | 总用例数 | 通过 | 失败 | 状态 |
|----|-----------|---------|------|------|------|
| `packages/schedule-core` | 7 | 371 | 371 | 0 | 全绿 |
| `apps/converter` | 12 | 134 | 134 | 0 | 全绿 |
| **合计** | **19** | **505** | **505** | **0** | **全绿** |

### G2 门禁（单测全绿 + 分支全覆盖）

**结论：G2 条件性通过**

- 单测全绿：schedule-core 371/371，converter 134/134，通过
- 分支覆盖：见第二节"分支覆盖状态"
- 重要例外：**V6/V7 科目关键词识别（J23/J24）已由产品/主会话标注为暂缓（代码已回退）**，相应分支覆盖用例（synthetic-19 矩阵）处于"待实现后启用"状态；此部分不阻断 G2，但须在 V6/V7 实现后补充执行

### G3 门禁（13 列导出规格 + 单文件体积）

**结论：G3 通过**

- 13 列规格：assertExportSpec 39 条断言全绿（e2e-pipeline.test.ts 套件 A）
- SP1 体积：dist/横竖转换.html 1.63 MB（实测值），< 3 MB 硬限
- 快照比对：baseline-v1（37 条）+ baseline-v2（37 条）快照全量比对通过

### Go/No-Go 建议

**本轮 M4d：条件性 Go**

前提条件：
1. BUG-01（ResultTableM4b 列号错误）已由 QA 在本轮修正，converter 134/134 全绿
2. V6/V7（J23/J24）暂缓状态已由产品确认，不阻断本次发布
3. BUG-02（subject 字面值非标准化）已记录为待 V6/V7 落地后处理

---

## 二、分支覆盖状态

### 2.1 已覆盖分支（M4d 反馈1–5 核心路径）

| 分支 | 规则 | 测试文件 | 状态 |
|------|------|---------|------|
| Step3 只读列 1/2/6/9（J21） | vertical-schema.ts editable=false | ResultTableM4b.test.tsx | 通过 |
| Step3 可编辑列 7/8/10/11（J21） | vertical-schema.ts editable=true | ResultTableM4b.test.tsx | 通过 |
| Step2 学员信息填写（J22） | StudentInfoStep 组件 | StudentInfoStep.test.tsx | 通过 |
| 新格式 examType/subject 字面提取 | parser.ts extractLabels | parser.test.ts | 通过 |
| 旧格式 examType/subject 均空 | parser.ts | e2e-pipeline.test.ts | 通过 |
| 快照 baseline-v1（37 条旧格式）| 全量字段比对 | e2e-pipeline.test.ts | 通过 |
| 快照 baseline-v2（37 条混存）| 全量字段比对 | e2e-pipeline.test.ts | 通过 |
| 13 列规格全量断言（G3，39 条）| exporter.ts | e2e-pipeline.test.ts | 通过 |
| ambiguous 阻止导出（V4）| validateExport | e2e-pipeline.test.ts | 通过 |
| 手机号缺失警告放行 | validateExport | e2e-pipeline.test.ts | 通过 |
| SP1 体积 < 3MB | dist/ 构建产物 | e2e-pipeline.test.ts | 通过 |

### 2.2 暂缓分支（V6/V7 科目识别，J23/J24）

| 分支 | 规则 | 暂缓原因 | 状态 |
|------|------|---------|------|
| V6 关键词识别（45 条映射表）| J24/J25 | 业务确认中，代码已回退 | 暂缓 |
| V7 归一化成功/失败（33 项白名单）| V7 | 同上 | 暂缓 |
| J23 字面优先 | J23 | 同上 | 暂缓 |
| J24 最长优先命中即止 | J24 | 同上 | 暂缓 |
| Q1 裸"资料"不落 | Q1 | 同上 | 暂缓 |

synthetic-19 fixture（xlsx + expected JSON + 测试文件）规划已完成（TC-M4d-需求优化.md 含 48 条矩阵，G4-M4d-分支覆盖核对表.md 含全分支清单），待 V6/V7 实现后执行。

---

## 三、快照审计报告（审计点 A）

### 3.1 审计方法

逐条核对 `packages/schedule-core/tests/e2e/snapshots/baseline-v1.snapshot.json`（37 条）和 `baseline-v2.snapshot.json`（37 条）中所有 subject/examType 字段值，与当前代码实际行为比对。

### 3.2 baseline-v1 审计结论

- 总记录：37 条，全部旧格式
- subject 分布：全部为空字符串 `""`
- examType 分布：全部为空字符串 `""`
- 判定：**符合** —— 旧格式无字面科目，V6 暂缓，subject 留空是当前正确行为
- 盲刷风险：**无** —— 快照值与代码实际输出一致

### 3.3 baseline-v2 审计结论

- 总记录：37 条，3 条新格式（rows[0/2/3]），34 条旧格式
- subject 分布：
  - 新格式 3 条：subject = `"行测文-言语1"`（字面值，从第2个【】直接提取）
  - 旧格式 34 条：subject = `""`
- examType 分布：
  - 新格式 3 条：examType = `"国考"`
  - 旧格式 34 条：examType = `""`
- 判定：**当前代码行为一致**，但存在一个值得注意的问题（见 BUG-02）
- 盲刷风险评估：无数据错误，但 `"行测文-言语1"` 不在 STANDARD_SUBJECTS 白名单，是 V7 未实现的正常表现

---

## 四、Bug 列表

### BUG-01（P2）：ResultTableM4b.test.tsx 列号基于旧列序（J28 前）

- **编号**：BUG-01
- **定级**：P2（QA 测试文件本身的错误，不影响生产代码）
- **归属**：qa-engineer（QA 名下文件，本轮已修正）
- **文件**：`apps/converter/src/__tests__/ResultTableM4b.test.tsx`
- **现象**：测试套件"列 1/2/6/10 只读、列 7/8/11/12 可编辑"中，`col10.editable` 期望 `false` 实际 `true`；`col12.editable` 期望 `true` 实际 `false`。2 个用例失败
- **根因**：J28（schema 2.3.0）调整列序后，列10=考试类型（可编辑），列11=科目（可编辑），列12=学习记录ID（只读）；测试文件写的是 J28 前的旧列序（那时列10=手机号=只读，列12=文档记录id=只读）
- **修正**：QA 已在本轮修正，将测试套件改为"列 1/2/6/9 只读、列 7/8/10/11 可编辑"，与 J21+J28 规格一致。修正后 converter 134/134 全绿

---

### BUG-02（P3）：baseline-v2 新格式 subject 字面值 "行测文-言语1" 未归一化

- **编号**：BUG-02
- **定级**：P3（待 V6/V7 实现后处理，不阻断当前发布）
- **归属**：前端 frontend-engineer（V7 归一化实现）
- **文件**：快照 `packages/schedule-core/tests/e2e/snapshots/baseline-v2.snapshot.json`；根因在 `packages/schedule-core/src/parser.ts`
- **现象**：baseline-v2.xlsx 中 3 条新格式记录的字面 subject 为 `"行测文-言语1"`；STANDARD_SUBJECTS 白名单中仅有 `"行测文-言语"`（无后缀"1"）；当前无 V7 归一化，字面值直接存入 subject 列
- **规格要求**：V7 规则要求新格式有字面 subject 时先跑白名单校验再跑映射表归一化；"行测文-言语1" 不在白名单，无法归一化，应保留原文并给出警告（V7 降级行为）
- **当前实际**：保留原文（正确），但无警告（V7 未实现，警告通道不存在）
- **修复建议**：V6/V7 实现时：在 validateExport 中将"新格式 subject 不在 STANDARD_SUBJECTS 且无法归一化"纳入警告统计（与手机号缺失并列，不阻断导出）；同步更新快照

---

### BUG-03（P3）：parser.test.ts 中旧格式 subject 断言被弱化（覆盖回退）

- **编号**：BUG-03
- **定级**：P3（测试覆盖缺失，不影响当前生产代码行为）
- **归属**：前端 frontend-engineer（前端同位测试文件，QA 不可修改）
- **文件**：`packages/schedule-core/tests/parser.test.ts`
- **现象**：前端在 M4d 实现过程中弱化了"旧格式 subject 全为空"的断言，未恢复
- **影响**：降低了旧格式解析的 subject 字段断言强度，若将来实现 V6 时旧格式 subject 被错误填值，此处不会捕获
- **建议**：前端 Wave 2b 恢复"旧格式 subject 全空"强约束断言（或在 V6 实现时同步加正向断言）

---

## 五、e2e-pipeline.test.ts 断言状态

### 5.1 rows[31]/[32] 断言（审计点 B）

当前 e2e-pipeline.test.ts 中 rows[31]/[32] 断言为 subject="" 和 examType=""，与当前代码行为一致（旧格式，V6 未实现）：

```typescript
it("baseline-v2: rows[31]（8/23 Sun 9:00，【阶段模考】旧格式）examType 为空，subject 为空", () => {
  expect(exportResult.rows[31].examType).toBe("");
  expect(exportResult.rows[31].subject).toBe("");  // V6 未实现，旧格式 subject 留空
});
```

按规格（V6 实现后）rows[31] 的 courseName 含"行测"关键词，subject 应识别为 `"行测"`；rows[32] 含"申论"，subject 应识别为 `"申论"`。待 V6 实现后由前端将这两条断言更新为正向值。

### 5.2 "旧格式 subject 全空" 断言

e2e-pipeline.test.ts 第423行存在 `baseline-v2: 全部旧格式记录 subject 均为空` 的完整断言。该断言当前通过（V6 未实现），符合现状。V6 实现后需要更新为"旧格式 subject 由 V6 推导"的正向断言。

---

## 六、V6/V7 暂缓状态记录

### 6.1 暂缓决策来源

规则决策表 J23/J24 注记（2026-07-21）：
> J23/J24（反馈3 科目关键词识别）**暂缓、未落地**——「关键词→科目」映射待业务确认后再实现，代码已回退（`SUBJECT_KEYWORD_MAP` 未生效），方案草案保留供日后确认；J25 仍生效（未命中留空警告放行=当前实际行为）。

### 6.2 设计产出（已完成，待实现）

| 产出物 | 文件路径 | 状态 |
|--------|---------|------|
| 60 条正式用例 | `docs/v2/测试/TC-M4d-需求优化.md` | 已完成 |
| 分支覆盖核对表 | `docs/v2/测试/G4-M4d-分支覆盖核对表.md` | 已完成 |
| synthetic-19 矩阵（48 条）| TC-M4d-需求优化.md §四 | 已设计，待落地 |
| synthetic-19 fixture xlsx | 待创建 | 暂缓 |
| synthetic-19 expected JSON | 待创建 | 暂缓 |
| synthetic-19 测试文件 | 待创建 | 暂缓 |

### 6.3 V6/V7 实现后的 QA 行动计划

1. 落地 `synthetic-19-subject-kw.xlsx` + `.expected.json`（按 G4-M4d-分支覆盖核对表.md 矩阵）
2. 创建 `packages/schedule-core/tests/e2e/synthetic-19-subject.test.ts`（54 条用例）
3. 更新 e2e-pipeline.test.ts rows[31]/[32] 为正向 subject 断言
4. 更新快照 baseline-v1（全部旧格式记录 subject 由 V6 推导填值）+ baseline-v2（含旧格式记录的 V6 推导值）
5. 补充 parser.test.ts 旧格式 subject 正向断言（联合前端 Wave 2b）

---

## 七、本轮 QA 新增产出物

| 产出物 | 文件路径 | 说明 |
|--------|---------|------|
| 修正 ResultTableM4b 测试 | `apps/converter/src/__tests__/ResultTableM4b.test.tsx` | 修正 J28 后的列号错误（col10/col12 → col9/col10/col11），2 条失败 → 全绿 |
| 更新 fixtures MANIFEST | `packages/schedule-core/tests/fixtures/MANIFEST.md` | 添加 synthetic-19 规划记录 |
| 本报告 | `docs/v2/测试/M4d-测试报告.md` | 本文件 |

---

## 八、G2/G3 门禁最终结论

### G2 门禁

| 判定维度 | 结论 | 说明 |
|---------|------|------|
| 单测全绿 | **通过** | schedule-core 371/371，converter 134/134 |
| 已实现分支覆盖 | **通过** | J21/J22/J26/J27 覆盖完整 |
| V6/V7 分支覆盖 | **暂缓（不阻断）** | 产品确认暂缓，待业务拍板 V6/V7 映射表后补 |
| **G2 综合结论** | **通过（附条件）** | 条件：V6/V7 落地前不发布依赖科目识别的功能 |

### G3 门禁

| 判定维度 | 结论 | 说明 |
|---------|------|------|
| 13 列规格（39 条断言）| **通过** | assertExportSpec 全绿 |
| 基线快照比对 | **通过** | baseline-v1 + baseline-v2 快照全量比对通过 |
| SP1 体积 < 3 MB | **通过** | 1.63 MB（< 3 MB 硬限） |
| **G3 综合结论** | **通过** | 无条件通过 |

---

*报告撰写：qa-engineer，2026-07-21*
