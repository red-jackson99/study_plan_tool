# 课表转换工具 — 完整 PRD（自包含）

| 项 | 值 |
|----|----|
| 文档版本 | 1.0 |
| 日期 | 2026-07-21 |
| 基准 commit | e6990f8 |
| SCHEMA_VERSION | 2.3.0 |
| 定位 | 从零重建本工具的唯一开发依据 |

> **本文档目标**：一名从未见过本项目的 AI 开发者，只读这一份文档（外加文中明确点名的样例文件与快照 JSON），即可重建出与现有实现**行为一致**的整套工具——解析、识别、话术、导出、页面交互全部齐备。凡本文出现的规则条文（编号 T/S/M/X/P/V/R）均按代码当前行为（HEAD e6990f8，559 测试全绿）写死到"可执行可判定"精度。
>
> **允许的外部引用仅两类**：① 数据文件（黄金基线 xlsx 与快照 JSON），路径见第 10 章；② 完整视觉规范 `../design/design.md`（本文只收录与交互语义绑定的最小 token 集，见 8.10）。除此之外全文自包含，不依赖任何 v1/v2 文档。
>
> **关于"基线行为" vs "已批准待实现需求"**：本文绝大部分条文描述的是 **基线行为**——与基准 commit e6990f8 的代码行为一致，也是与黄金样例快照、导出规格断言比对时的判定依据。**全文唯一例外**是 7.3 节文件命名净化的三条子规则（控制字符净化 / 尾点号处理 / 空名兜底），它们属 **已批准待实现需求**：业务已拍板、重建时必须实现，但**不在** e6990f8 基线行为与快照/断言基准范围内。读者在拿本文与基准比对时，只需将该三条子规则视为例外即可，其余条文均可按基线严格对照。

---

## 目录

1. [产品概述](#1-产品概述)
2. [术语表](#2-术语表)
3. [输入规格](#3-输入规格)
4. [识别规则](#4-识别规则)
5. [督学话术（S/M/X 系列）](#5-督学话术smx-系列)
6. [校验分级](#6-校验分级)
7. [输出规格](#7-输出规格)
8. [页面交互规格](#8-页面交互规格)
9. [非功能需求](#9-非功能需求)
10. [验收标准与黄金样例](#10-验收标准与黄金样例)

---

## 1. 产品概述

### 1.1 一句话定位

一个**纯前端、单文件、可离线运行**的工具：把督学老师手上的**横版 Excel 课表**（日期 × 时间段的二维矩阵）转换为**竖版 Excel**（每行一条课程记录、共 13 列），过程中自动完成课程类型识别、督学话术生成、科目/手机号提取，供人工核对后一键导出。导出文件同时上传到两个**外部系统**（督学系统、学习计划系统）。

### 1.2 使用者

督学运营人员。单人、内部工具，无多用户/权限/后端。典型批量：一次上传一个班级的多名学员文件（每个文件对应一名学员）。

### 1.3 核心流程

```
横版 Excel（1 个或多个文件，每文件=1 名学员）
        │
        ▼
  [解析] 定位日期行/星期行/时段行 → 逐单元格提取课程 → 手拼 yyyy/mm/dd 日期
        │
        ▼
  [识别] 新旧格式判定 → 剥离【】标记 → 课程类型识别（T）→ 考试类型/科目提取 → 手机号提取
        │
        ▼
  [话术] 按课程类型生成督学话术库(列7)与督学情况(列8)（S/M/X）
        │
        ▼
  [人工核对/编辑] 单页三区：上传区 / 学员信息区 / 核对表格区（可编辑 4 列 + 批量编辑）
        │
        ▼
  [导出] 校验分级（3 类阻止 / 4 类警告）→ ExcelJS 写竖版 13 列 → 单文件或多文件 ZIP 下载
        │
        ▼
  上传到两个外部系统（督学系统 + 学习计划系统）
```

### 1.4 外部系统契约边界

两个下游系统均为**外部系统，不在本项目开发范围内**。本工具唯一职责是让导出的竖版 Excel 满足两者的上传契约：

- **督学系统**：只读导出表格的**前 8 列**，且**按列位置**读取（不读列名、不读 Sheet 名）。因此前 8 列的列序、列名、列数是**硬契约红线**（见 7.1、10.1）。
- **学习计划系统**：**按列名**取自己需要的列，忽略不需要的列。列名映射见 7.1「双系统契约」。

本工具不调用、不感知这两个系统的任何 API；上传由人工完成。

---

## 2. 术语表

| 术语 | 含义 |
|------|------|
| **横版 Excel** | 输入格式。日期在横向、时间段在纵向的二维矩阵课表。一张表由若干"行组"构成（日期行 + 星期行 + 若干时段行）。 |
| **竖版 Excel** | 输出格式。每行一条课程记录，固定 13 列（见第 7 章）。 |
| **行组（RowGroup）** | 横版表中一段连续行：1 个日期行 + 1 个星期行 + ≥1 个时段行（典型 5 行 = 1+1+3）。 |
| **新格式** | 课程单元格内容以**连续双【】**起头且通过双重排除判定（见 3.6）。前两个【】分别是考试类型、科目。 |
| **旧格式** | 不满足新格式判定的一切课程单元格。无【】标记语义，课程名 = 原文。 |
| **【】标记** | 全角方括号 `【` `】`。新格式下第 1 对 = 考试类型，第 2 对 = 科目。 |
| **cleanName（净课程名）** | 剥离新格式前两个【】标记后的课程名文本；旧格式下 = 原文。分类与话术均基于它。 |
| **rawName** | 课程单元格原文（含标记），保留在记录内部，不入导出列。 |
| **课程类型（CourseType）** | 6 值枚举：video / live / replay / practice / practice_test / ambiguous。 |
| **ambiguous（转换失败）** | 课程类型无法唯一确定（命中 ≥2 类关键词）。**阻止导出**，须人工修正原始课表后重新上传。 |
| **督学话术库** | 导出第 7 列（`script`）。发给学员群的话术文本。 |
| **督学情况** | 导出第 8 列（`status`）。督学人员的发送时机说明文本（如"课前30分钟发送、课后30分钟后发送"）。 |
| **V6 / V7** | 科目识别（V6，关键词映射）与科目归一化（V7，新格式字面科目归一到标准科目）。 |
| **T / S / M / X / P / V 编号** | 规则编号体系（沿用现行）：T=课程类型识别、S=话术模板、M=直播课特殊模式、X=跨类型话术覆盖、P=解析、V=校验/字段提取。**R-* 为本文行为规格条文编号；J* 为已裁决结论编号（仅作追溯，规则本身已融入正文）。** |

---

## 3. 输入规格

### 3.1 Excel 读取与 Sheet 选择

**R-1.1 读取方式**：用 SheetJS（`xlsx`）读 `ArrayBuffer`：`XLSX.read(buffer, { type: "array" })`。
- **不开 `cellDates`**（禁 Date 路径，见 3.2 原因）；
- **不开 `cellStyles`**（不做任何底色/样式识别，格式判定纯看内容）；
- 输入必须是 `ArrayBuffer`，parser 不依赖 Node `fs`，双端（浏览器/Node）可用；
- 读取抛异常 → 返回文件级失败 `{ ok: false, error: "Excel 文件读取失败：<异常串>" }`。

**R-1.2 Sheet 选择（P1）**：固定取**第一个** Sheet；若第一个为空则顺延到第一个非空 Sheet，并置 `sheetFallback: true`（供 UI 提示）。全部 Sheet 为空 → `{ ok: false, error: "未找到可用的 Sheet（所有 Sheet 均为空）" }`。
- **"空 Sheet"判定**：无 `!ref`，**或 `!ref` 范围只有一个单元格**（实测某些文件 Sheet1 只有 A1 占位符，也算空）。

**R-1.3 单元格取文本**：优先取格式化文本 `cell.w`，其次原始值 `cell.v`，转 string 后 `trim()`；无单元格返回 `""`。多行单元格的 `\n` 保留在文本中（首尾 trim 不影响内部换行）。

### 3.2 日期解析（禁 Date 路径）

**R-1.4 日期转换（P6）**：日期只走 `XLSX.SSF.parse_date_code(serial)`，取其返回的 `{ y, m, d }` 手拼字符串：

```
`${y}/${String(m).padStart(2,"0")}/${String(d).padStart(2,"0")}`   →  yyyy/mm/dd（含前导零）
```

parse 失败返回 `""`。

**禁用 `Date` / `cellDates` 路径的原因**：Excel 序列号→Date 的转换在 UTC+8 时区下会产生跨天偏移（如把 `2026/01/05` 偏成 `2026/01/04`）。手拼 `yyyy/mm/dd` 字符串规避此坑。导出列 3 也直接写此字符串，不重走 Date 路径。

> **实现注记（xlsx 导入方式，重建者必读）**：`xlsx@0.18.5` 是 CommonJS 包。在 Vite/bundler 环境下 `import * as XLSX from "xlsx"` 能拿到含 `SSF` 的完整对象；但在**纯 Node ESM 环境**下，命名空间导入的互操作层只映射部分顶层导出（`read`/`utils`），**`XLSX.SSF` 会是 `undefined`**，导致 `parse_date_code` 抛错、日期全空、所有课程单元格因"该列无日期"被静默跳过（全表 0 记录且无报错）。若在 Node/ESM 下重建，须用 **default 导入 `import XLSX from "xlsx"`** 或 `const XLSX = require("xlsx")` 才能访问 `XLSX.SSF`。此为构建环境细节，不影响业务规则，但会整表阻塞。

### 3.3 横版表结构定位与单元格遍历（P 系列）

**R-1.5 横版表结构（P2）**：每张表由若干"行组"构成，按 **A 列内容精确匹配**定位（内容识别，不看底色）：

- A 列 trim 后 **精确等于** `"日期"`（常量 `A_COL_DATE_MARKER`）→ **组首行（日期行）**，遇到即开新组；
- A 列 trim 后 **精确等于** `"时间"`（常量 `A_COL_WEEK_MARKER`）→ **星期行**；
- A 列 trim 后 ∈ `TIMESLOTS`（`"9:00-11:30"` / `"14:00-16:30"` / `"19:00-21:30"`，用 `isTimeslotCell` 判定，精确匹配）→ **时段行**，追加进当前组。

一个**完整组** = 1 个日期行 + 1 个星期行 + ≥1 个时段行（典型 5 行 = 1+1+3）。不完整的组整组丢弃。遇到下一个"日期"行或表尾时保存当前组。未进入任何组前出现的星期/时段行被忽略。

> **行为如实说明**：A 列必须**精确等于**"日期"/"时间"才被识别。若真实文件把日期与时间写成同一合并单元格（如 A 列内容为 `日期\n时间`），则该行既不等于"日期"也不等于"时间"，整组不被识别、静默丢弃。当前基线样例均为分离写法。

**列索引基准约定（全文统一）**：本文所有"列索引"均为 **0-based**——A 列 = 0、B 列 = 1、……、H 列 = 7。`range` = `XLSX.utils.decode_range(sheet["!ref"])`，其 `range.e.c` 是该 Sheet 的**最大列索引（0-based，含）**（不是列数）。`WEEKDAY_MAP` 的键、下文"列 1–7"等均按此基准。

**R-1.6 日期行解析**：对日期行从 B 列（列索引 1）起逐列读取，循环上界为 `Math.min(range.e.c, 7)`（含）——即 `for (col = 1; col <= Math.min(range.e.c, 7); col++)`，最多遍历到列索引 7（H 列）。逐列判定：
- 单元格**数字型（`cell.t === "n"`）且值 > 0** 视为日期序列号，按 R-1.4 转 `yyyy/mm/dd`；
- **非数字/空单元格（含按周合并的合并格）继承左侧最近一个已识别日期**；
- **文本型日期不被识别**：单元格内容若是字符串（如 `"2026/7/20"`）而非 Excel 数字序列号，则该列无日期。该列后续所有课程单元格会被静默跳过（无记录、无警告，见 R-1.8）。

> 注：R-1.6 日期行上界是 `min(range.e.c, 7)`（受实际表宽收窄），而 R-1.8 课程遍历固定为列 1–7。表宽 ≥ 8 列（即 `range.e.c ≥ 7`）时两者等价；窄表（`range.e.c < 7`）时日期行上界更小，但超出表宽的列本就无日期、课程遍历时也会因"该列无日期"而跳过，二者行为自洽。

**R-1.7 星期行解析**：对星期行取 B–H 列（列索引 1–7）文本；某列为空时**降级用 `WEEKDAY_MAP` 兜底**（列索引 1→周一 …… 列索引 7→周日，见 3.5 常量表）。

> **已知格式差异（B1）**：正常路径直接取星期行单元格文本，基线文件里该文本为三字写法"星期六/星期日…"（导出列 4 与黄金样例即此形式）；而 `WEEKDAY_MAP` 兜底产出的是简称"周六/周日…"（"周X"，与 config.ts 一致，**不要改成"星期X"**）。两种写法作用于不同分支：只有星期行某列为空触发兜底时才出现"周X"。基线文件星期行齐全，兜底分支几乎不触发，故黄金样例中只见"星期X"。此差异按现状如实保留，不做统一。

**R-1.8 课程单元格遍历**：对每个时段行固定遍历列 1–7（B–H，对应周一～周日）。每个非跳过单元格产出**一条**记录：
- 该列无日期（date 为 `""`）时**跳过该单元格**（不产记录、无警告）；
- 不做"多课程单元格拆分"——一个单元格内的多行内容保留在同一条记录的课程名内，**分类只看第一行**（见 R-5.1），导出时去换行（见 R-1.9）。

**R-1.8b 记录（导出行）顺序**：竖版记录数组的顺序 = **解析遍历自然产出序**，即三层嵌套的字典序：
1. **行组顺序**（从上到下，先遇到的日期行所属行组在前）；
2. 组内**时段行顺序**（该行组内时段行在表中的自上而下出现序）；
3. 每个时段行内**列顺序**（列 1→7，即 B→H，周一→周日）。

**全程不做任何二次排序**（不按日期、不按学员、不按课程类型排序）。P5 同天练习合并（见 3.5）是**过滤/删除**操作，只移除记录、不改变保留记录的相对顺序。导出（`buildWorkbook`）按数组现有顺序逐行写出。

**R-1.9 课程名换行的导出清洗**：仅在**导出写单元格**时对课程名称做 `replace(/[\r\n]+/g, "").trim()` 并设 `wrapText: false`；记录内部的 `courseName`（= cleanName）本身不变，分类与话术输入不受影响。

**R-2.2 合并单元格**：SheetJS 读合并区只有左上角单元格有值。日期行靠 R-1.6 的"继承左侧日期"处理按周/多列合并；课程单元格**无继承逻辑**——合并的课程格只在左上列产 1 条记录，其余被合并列按空格跳过。

**R-2.4 记录提取失败**：提取阶段抛异常 → `{ ok: false, error: "解析课程记录失败：<异常串>" }`（保留 `sheetName` / `sheetFallback`）。空 `ArrayBuffer` 走 R-1.1 失败路径。

### 3.4 单元格跳过规则（P3）

**R-2.1 单元格跳过**：`shouldSkipCell(text)` 为 true 即整格跳过（不产记录）：
1. 空（`null` / `undefined` / trim 后 `""`）；
2. trim 后**包含**任一跳过关键词。

**`SKIP_KEYWORDS`（3 项全量）**：`["休息", "不安排", "知识点巩固"]`

判定语义为**包含即整体跳过，不做部分保留**：
- `"休息+刷题"`、`"今日不安排，改为视频课"`、`"知识点巩固-行测言语"` → 均整格跳过；
- `"刷题+小考"` 不含任一跳过词 → 不跳过。

### 3.5 同天练习合并（P5）

**R-2.3 同天练习合并**：分类完成后做两遍过滤，用于删除"当天已有正式课时的多余刷题行"：

1. **收集**存在**正式课程**的 `(studentName, date)` 键。**正式课程 = courseType ∈ 白名单** `{ video, live, replay, practice_test }`（注意：必须用**白名单正向判定**，`ambiguous` 与 `practice` 都**不算**正式课程）；
2. **过滤**：`courseType === "practice"` 且同 `(学员, 日期)` 存在正式课程的记录**删除**；其余保留。

推论：
- 同天仅 `practice` → 保留；
- 同天 `ambiguous + practice` → practice 保留（ambiguous 不算正式课）；
- 跨天不合并；
- 同天任一时段有正式课，则删除当天**全部** practice 行（不分时段）。

### 3.6 新旧格式判定（V1）

**R-3.1 判定算法**（`extractLabels(rawName)`，按序执行；任一步不满足即判为**旧格式**，返回 `{ isNewFormat: false, examType: "", subject: "", cleanName: 原文 }`）。**调用方须先对输入 trim**（parser 内部传入的是已 trim 文本；若 UI 直接传未 trim 字符串，前导空格会使新格式漏判为旧格式）：

1. 输入必须以 `【` 开头；
2. 用 `indexOf("】")` 找**第一个** `】`（找不到 → 旧格式）；第 1 个【】内容 = 两者之间子串 `firstLabel`；
3. 第一个 `】` 之后必须**紧接** `【`（连续双【】起头）。不连续的（如 `【国考】直播课程【…】`）→ 旧格式；单【】起头（如 `【阶段模考】-「测」`）→ 旧格式；
4. **排除零**：`firstLabel === ""`（即形如 `【】【…】`）→ 旧格式；
5. **排除一（白名单）**：`firstLabel` **完全等于** `COURSE_LABEL_WHITELIST` 任一项 → 旧格式；
6. **排除二（特征关键词）**：`firstLabel` **包含** `COURSE_FEATURE_KEYWORDS` 任一项 → 旧格式；
7. 第 2 个【】必须闭合（从第 2 个 `【` 之后找不到 `】` → 旧格式，如 `【国考】【行测`）；
8. 全部通过 → **新格式**。

**铁律**：不得按字面"第 1 个【】即考试类型"实现——判定必须是"连续双【】起头 + 双重排除"。

**`COURSE_LABEL_WHITELIST`（5 项全量，业务明令不可改的课程标签，命中即旧格式）**：
```
["直播回放", "直播课程", "视频课", "刷题", "刷题+小考"]
```

**`COURSE_FEATURE_KEYWORDS`（12 项全量，firstLabel 包含任一即旧格式）**：
```
["模考", "小考", "精析", "精讲", "直播", "视频", "刷题", "回放", "专项", "理论", "练习", "阶段"]
```

### 3.7 【】标记剥离（V2）

**R-4.1 新格式**：
- `examType` = 第 1 个【】内容字面（原样）；
- `subject` = 第 2 个【】内容字面（后续走 V7 归一化，见 4.3）；
- `cleanName` = 第 2 个 `】` 之后的**全部剩余内容**（可能仍以旧格式标签开头，如 `【直播课程】【题型精析】-「学」-…`）。

**R-4.2 旧格式**：`examType` / `subject` 为空串；`cleanName` = 原文一字不动。

**R-4.3 取值下游**：
- 导出**列 6 课程名称** = `cleanName`；`rawName`（含标记原文）保留在记录内部，不入导出列；
- 课程类型识别与话术生成一律基于 `cleanName`（保证话术里的 `{课程名}` 不带新标记）。

### 3.8 领域模型（数据结构）

**R-8.1 CourseType**（6 值）：`"video" | "live" | "replay" | "practice" | "practice_test" | "ambiguous"`（`ambiguous` = 转换失败）。

**R-8.2 ScheduleRecord**（竖版一行）：
- v1 原 8 字段：`studentName`、`groupName`、`date`（yyyy/mm/dd）、`weekday`、`timeslot`、`courseName`（= cleanName）、`script`（督学话术库）、`status`（督学情况）；
- v2 新增 5 字段：`studyRecordId`（恒空）、`phone`、`examType`、`subject`、`docRecordId`（恒空）；
- 内部标记（不入导出列）：`rawName`、`ambiguous: boolean`、`courseType: CourseType`、`isNewFormat: boolean`、`subjectUnstandardized?: boolean`；
- `sourceRow?` / `sourceCol?`：当前 parser **从不赋值**（死字段）。重建时**可直接省略这两个字段**（不影响任何行为）；若为对齐现有类型定义而保留，则须声明为可选（`?`）。

**R-8.3 其余模型**：
- `LabelExtractResult { isNewFormat, examType, subject, cleanName }`；
- `Student { name, groupName, phone, phoneNote, records, parseError? }`（一个文件对应一名学员；`parseError` 当前无人赋值）；
- `PhoneExtractResult { phone, note, success }`；
- `ParseResult { ok, error?, sheetName?, sheetFallback?, student? }`；
- `RowGroup { dateRowIdx, weekRowIdx, timeslotRows: {rowIdx, timeslot}[] }`（内部，0-based 行号）；
- `MissingFieldStats { missingPhone, missingExamType, missingSubject, unstandardizedSubject, hasWarning }`（见第 6 章）。

**R-8.6 公开 API 面**：UI 只经 `index.ts` 导入。解析识别域导出：`parseSchedule`、`extractLabels`、`extractPhone`、`isValidPhone`、`classify`、`parseFileName`、`groupByScript`（话术分组纯函数，见 5.1/8.5.5）、`ScriptGroupMap`（分组返回类型 `Map<string, number[]>`）、全部类型、全部 config 常量（`COURSE_TYPE_LABELS` / `SKIP_KEYWORDS` / `shouldSkipCell` / `TIMESLOTS` / `isTimeslotCell` / `COURSE_LABEL_WHITELIST` / `COURSE_FEATURE_KEYWORDS` / `WEEKDAY_MAP` / `KW_LIVE` / `KW_PT` / `KW_PR` / `STANDARD_SUBJECTS` / `SUBJECT_KEYWORD_MAP`）、`validateExport` 与三个 Blocked 错误类。`inferSubjectFromKeywords` / `normalizeSubject` / `normalizeForMatch` 是 parser 内部函数，**不导出**。

### 3.9 输入侧其余常量全量

- `TIMESLOTS = ["9:00-11:30", "14:00-16:30", "19:00-21:30"]`（顺序即时段优先级，A 列匹配用）；
- `WEEKDAY_MAP = { 1:"周一", 2:"周二", 3:"周三", 4:"周四", 5:"周五", 6:"周六", 7:"周日" }`（键 = 列索引，B 列 = 1）；
- `A_COL_DATE_MARKER = "日期"`；`A_COL_WEEK_MARKER = "时间"`；
- `SHEET_STRATEGY = { FIXED_FIRST: "fixed_first" }`。

### 3.10 文件名 → 学员信息派生（R-1.10）

由 `parseFileName` 提供（parser 只填空 phone，phone 由调用方另调 `extractPhone` 填充，见 4.4）：

- **群名 `groupName`** = 文件名去掉扩展名 `/\.(xlsx|xls)$/i` 后 trim 的全文（不猜测切分）；
- **学员姓名 `studentName`** = 群名先去掉**开头所有非 `[a-zA-Z一-龥]` 字符**（如 `*`、空格、数字、`~`），再取**第一个半角 `-` 之前**的一段并 trim；无 `-` 则整串为姓名（注意：只认**半角** `-`，全角 `－` 不切分）；
- 例：`*袁之格-全流程就业服务领航~26届-18221662816.xlsx` → 姓名 `袁之格`，群名 `*袁之格-全流程就业服务领航~26届-18221662816`。

派生值仅为默认值，学员信息区可编辑纠正。

---

## 4. 识别规则

### 4.1 课程类型识别（T 系列）

**R-5.1 输入预处理（T0）**：`classify(cleanName)` 只看 **cleanName 第一行**（`cleanName.split("\n")[0]`）。空字符串输入合法。

> **实现说明（P1-01）**：`classify` 与 `generateScripts` **各自独立**对 cleanName 截取第一行（均调用 `cleanName.split("\n")[0]`），两者**不共享**截取结果——`classify` 的第一行截取只用于类型识别，`generateScripts` 内部另有一次 `firstLine = cleanName.split("\n")[0] ?? ""` 用于 M/X 判定。调用方（UI 层）传给这两个函数的入参**均为完整 cleanName**（含换行），截取发生在函数内部。

**R-5.2 T1 显式前缀**（最高优先，命中即定型，**不做冲突检测**；前缀**不从课程名剥离**）。按下表 `startsWith` 匹配，**全角/半角冒号均可**：

| ID | 前缀（含全角与半角冒号两版） | 类型 |
|----|--------------------------------|------|
| T1.1 | `直播回放：` / `直播回放:` | replay |
| T1.2 | `刷题+小考：` / `刷题+小考:` | practice_test |
| T1.3 | `直播：` / `直播:` | live |
| T1.4 | `视频课：` / `视频课:` | video |
| T1.5 | `刷题：` / `刷题:` | practice |

（五个前缀互不为对方前缀，表序不影响结果——`直播回放：` 不会被 `直播：` 抢先命中，因它不以 `直播：` 开头。）

**R-5.3 T2 关键词自动分类**（无显式前缀时，顺序执行）：

- **T2.1**：第一行 `includes("直播回放")` → **replay**，结束；
- **T2.2**：统计三组关键词的**类型级**命中（同组命中多个关键词只算命中 1 类）：
  - `KW_LIVE = ["直播"]` —— **仅含"直播"**（精讲/专项/理论只用于 M 系列子判定，不参与顶层分类）；
  - `KW_PT = ["模考", "小考", "强度检测", "「考」"]` —— `「考」` 只匹配带全角书名号的原样字面，**不匹配**普通"考"字（"考研/备考/考试"不触发）；
  - `KW_PR = ["习题", "刷题", "题】", "题/天", "5000题", "题库"]`；
  - 匹配方式：普通 `includes` 子串匹配；
- **T2.3**：命中 **≥ 2 类** → **ambiguous**（转换失败，阻止导出，须人工修正）；
- **T2.4**：恰好 **1 类** → 该类；
- **T2.5**：命中 **0 类** → **video**（默认，含空字符串输入）。

**R-5.4 ambiguous 判定条件（唯一来源）**：只有 T2.3（≥2 类关键词命中）产生 ambiguous。**T1 命中即定型**，即使后文含冲突关键词也不产生 ambiguous（如 `直播：模考小考习题刷题` → live）。记录 `ambiguous = (courseType === "ambiguous")`，阻止导出（见 6.1）。

**R-5.5 类型中文名（T3，`COURSE_TYPE_LABELS`，UI 唯一来源，不得内联）**：

| CourseType | 中文名 |
|-----------|--------|
| video | 视频课 |
| live | 直播课 |
| replay | 直播回放 |
| practice | 刷题 |
| practice_test | 刷题+小考 |
| ambiguous | 未识别 |

### 4.2 考试类型与科目字面提取

考试类型与科目的**字面提取**已在 3.7（V2）给出：新格式下 `examType` = 第 1 个【】字面、`subject` = 第 2 个【】字面；旧格式下二者为空串。`subject` 字面随后进入下节的归一化/识别流程。

### 4.3 科目识别与归一化（V6 / V7）

> V6/V7 **已落地生效**（45 条映射 + 三段式识别/归一化 + `unstandardizedSubject` 警告全部在跑）。凡旧文档称"暂缓/未落地/已回退"均为过时表述，一律以本节代码行为为准。

**R-6.1 三段式流程**（parser 内，每条记录一次）：

1. **新格式且字面 subject 非空** → **V7 归一化**（**字面优先，J23**，不被 cleanName 关键词覆盖）：
   - a. 字面**完全等于** `STANDARD_SUBJECTS` 某项 → 直接采用（此步为**原文精确比较**，不做 R-6.2 预处理）；
   - b. 否则把字面跑一遍关键词映射（`inferSubjectFromKeywords(字面)`）→ 命中则写标准名（如 `行测文-言语1` → `行测文-言语`）。该函数内部对传入字面与每个 keyword **均执行 R-6.2 归一化预处理**（`normalizeForMatch`），再做 `includes` 匹配；
   - c. 仍未命中 → **保留字面原文**，打内部标记 `subjectUnstandardized = true`（"科目未标准化"警告，不阻止导出，见 6.2）；
2. **科目为空**（旧格式 / 新格式第 2 个【】为空）→ **V6 关键词识别**：对 `cleanName` 跑映射，命中写标准名；
3. **仍未命中** → `subject = ""`（导出校验计 `missingSubject` 警告，不阻止导出）。

旧格式记录 `isNewFormat` 恒 false（V6 只补科目值，不改格式标记）；旧格式**不会**触发 `subjectUnstandardized`。

**R-6.2 归一化预处理**（`normalizeForMatch`，匹配前对**被匹配文本和 keyword 双方**执行）：
```
trim()  →  全角 ASCII 可打印字符转半角（/[！-～]/g，即 U+FF01–U+FF5E 码点减 0xFEE0，覆盖 Ａ→A、１→1、（→( 等）  →  toLowerCase()
```
**中文不做繁简/同义转换**（宁可漏识别不误伤）。注意：V7 第一步的白名单相等判断（R-6.1-1a）是**原文精确比较**，不做此预处理。

**R-6.3 匹配算法（J24）**：`SUBJECT_KEYWORD_MAP` 是有序列表，从头逐项 `normalize(text).includes(normalize(keyword))`，**命中第一个即返回、不再继续**。顺序语义：按 keyword 长度**降序**（最长优先），同长度按登记序；代码用 `[...RAW].sort((a,b) => b.keyword.length - a.keyword.length)` 稳定排序兜底（登记序本身已按长度降序，排序后顺序不变）。硬约束：`"行测"` 必须是全部 2 字关键词**最末**（粗兜底）；`"铁路常识"` 先于裸 `"常识"`、`"财会"` 先于 `"会计"`。科目识别**不产生 ambiguous**——失败只走警告。**纯本地字符串匹配，绝不调用大模型/任何 API**（业务锁定 J22）。

**R-6.4 `SUBJECT_KEYWORD_MAP` 全量（45 条，运行时顺序 = 下表顺序）**：

| 序 | keyword | → subject | 序 | keyword | → subject |
|----|---------|-----------|----|---------|-----------|
| 1 | 管理学基本原理 | 管理学基本原理 | 24 | 言语 | 行测文-言语 |
| 2 | 行测文-言语 | 行测文-言语 | 25 | 判断 | 行测文-判断 |
| 3 | 行测文-判断 | 行测文-判断 | 26 | 数量 | 行测理-数量 |
| 4 | 行测理-数量 | 行测理-数量 | 27 | 常识 | 公基-常识 |
| 5 | 行测理-资料 | 行测理-资料 | 28 | 法律 | 公基-法律 |
| 6 | 人力资源管理 | 人力资源管理 | 29 | 申论 | 申论 |
| 7 | 公文写作 | 公文写作(写作) | 30 | 写作 | 公文写作(写作) |
| 8 | 市场营销 | 市场营销 | 31 | 教基 | 教基 |
| 9 | 行政管理 | 行政管理 | 32 | 教综 | 教综 |
| 10 | 铁路常识 | 铁路常识 | 33 | 金融 | 金融 |
| 11 | 政治理论 | 政治理论 | 34 | 电气 | 电气类 |
| 12 | 计算机类 | 计算机类 | 35 | 通信 | 通信类 |
| 13 | 人力资源 | 人力资源管理 | 36 | 铁路 | 铁路常识 |
| 14 | 言语理解 | 行测文-言语 | 37 | 营销 | 市场营销 |
| 15 | 判断推理 | 行测文-判断 | 38 | 英语 | 英语 |
| 16 | 数量关系 | 行测理-数量 | 39 | 财会 | 财会 |
| 17 | 资料分析 | 行测理-资料 | 40 | 职测 | 职测 |
| 18 | 教育基础 | 教基 | 41 | 综应 | 综应 |
| 19 | 教育综合 | 教综 | 42 | 新闻 | 新闻学 |
| 20 | 计算机 | 计算机类 | 43 | 会计 | 会计 |
| 21 | 管理学 | 管理学基本原理 | 44 | 机械 | 机械 |
| 22 | 新闻学 | 新闻学 | 45 | **行测** | 行测（**粗兜底，必须最末**） |
| 23 | 政治 | 政治理论 | | | |

- 不入映射表的 5 个标准科目（仅人工/批量填，无对应 keyword，属危险通用词宁可漏识别）：**公基-非法、学科、经济、统计、审计**；
- 裸 `"资料"` 不收（只收 `"资料分析"`）。

**R-6.5 `STANDARD_SUBJECTS` 全量（33 项，顺序同下）**：
```
行测文-言语、行测文-判断、行测理-数量、行测理-资料、行测、职测、综应、公基-常识、公基-法律、
公基-非法、政治理论、申论、公文写作(写作)、教基、教综、学科、管理学基本原理、行政管理、经济、
金融、统计、市场营销、人力资源管理、英语、电气类、通信类、铁路常识、机械、会计、财会、审计、
计算机类、新闻学
```
用途：① V7 归一化白名单；② 批量编辑科目下拉候选（见 8.7）。`SUBJECT_KEYWORD_MAP` 每项 subject 值均 ∈ 此清单。

**R-6.6 "科目未标准化"警告产生条件（完整闭环）**：
```
isNewFormat  且  labelResult.subject !== ""  且  字面不在 STANDARD_SUBJECTS  且  inferSubjectFromKeywords(字面) 未命中
→  记录 subjectUnstandardized = true  →  validateExport 统计入 unstandardizedSubject 计数  →  警告级放行
```

### 4.4 手机号提取与校验（V3 / V5）

**R-7.1 提取来源**：学员群名称。parser 产出的记录 `phone` 为空串，由调用方（UI 层）调 `extractPhone(groupName)` 填充；群名被编辑后重新触发提取（见 8.5）。

**R-7.2 提取正则**：
```
/(?<!\d)1[3-9]\d{9}(?!\d)/g
```
中国大陆 11 位手机号，**前后数字否定环视（J10）**：12+ 位连续数字串（如 `182216628160`、`0182216628160`）**不得**截出 11 位误匹配；非数字分隔（如 `-18221662816-备注`）正常提取。

**R-7.3 多匹配取最后一个（D10）**：`match()` 全部命中后取**最后一个**（样例中手机号在群名末尾）。此时：
```
success = true
note = `群名中发现 ${n} 个手机号（${用「、」连接的列表}），已取最后一个，请确认`
```

**R-7.4 提取失败行为**：
- 群名空/全空白 → `{ phone: "", success: false, note: "学员群名称为空，无法提取手机号" }`；
- 无命中 → `{ phone: "", success: false, note: `未在学员群名称"${groupName}"中找到手机号，请手动填写` }`；
- 单命中成功 → `{ phone, success: true, note: "" }`。

失败仅留空 + UI 高亮，允许手填；**手机号为空是警告级，不阻止导出**。

**R-7.5 格式校验（V5）**：
```
isValidPhone(value) = /^1[3-9]\d{9}$/.test(value.trim())
```
**锚定全串**（语义为"整串是否合法"），首尾空格 trim 后校验，空串返回 false。用于手动输入校验；导出校验中"**非空且非法**"是阻止级（见 6.1-3），空串不进此判定。

---

## 5. 督学话术（S/M/X 系列）

> **本章文本逐字锁定**：以下所有模板全文均从代码常量逐字复制，含标点、全半角、"哦~"（半角波浪号 U+007E）、APP/app 与 XX/xx 大小写不统一处，均为业务原样。**任何"归一化/改错字/统一大小写"都是错误，任何改动需业务确认。** 占位符 `{学员名}`、`{课程名}`、`{时间段}` 的花括号为半角 `{` `}`。

### 5.1 领域分工

- 话术模板常量唯一来源 = config.ts（`S1_TEMPLATES` / `S2_TEMPLATES` / `S3_TEMPLATES` + `matchMSeries()` + `matchXSeries()`）；
- 话术生成器 `generateScripts(courseType, cleanName, studentName, timeslot) → { script, status }` 产出第 7 列（`script`）与第 8 列（`status`），由 parser 在解析每个课程单元格时调用一次；
- `groupByScript(records) → Map<话术文本, 下标数组>` 是"话术分组"UI 辅助纯函数（把 `script` 文本**完全相同**的记录归为一组，供编辑态"改组长同步全组"，空话术统一归入 key=`""` 组）。分组基于进入编辑态时的话术快照，**不随后续编辑变化**。

### 5.2 S1 课前话术模板（`S1_TEMPLATES`，逐字）

| 编号 | 类型 | 模板全文（逐字） |
|------|------|------------------|
| S1-video | video 视频课 | `你好XX同学，您的课程今日是视频课程，请您及时到中公网校APP进行学习` |
| S1-practice | practice 刷题 | `你好xx同学，您今天的任务主要刷题，请及时在中公网校APP中进行刷题或者刷纸质的习题，做完题之后可以分享下刷题记录哦~` |
| S1-practice_test | practice_test 刷题+小考 | `你好xx同学，您今天的任务主要是刷题和模考小考，请您及时到中公网校app中进行学习` |
| S1-replay | replay 直播回放 | `你好{学员名}同学，您今天的任务主要是：{课程名}，请及时到中公网校APP进行学习` |
| S1-live | live 直播课 | `你好xx同学，您的{课程名}将于今天的{时间段}开始，请您及时到中公网校app中进行学习` |

逐字要点（重建时必须保留原样，勿"纠错"）：
- video 用 **XX**（大写）；practice / practice_test / live 用 **xx**（小写）；
- video / practice / replay 用 **APP**（大写）；practice_test / live 用 **app**（小写）；
- S1-practice 是"任务主要刷题"（**无"是"字**），S1-practice_test 是"任务主要是刷题和模考小考"（有"是"字）——原样，不统一；
- S1-practice 句尾 `哦~` 波浪号为**半角** `~`（U+007E）；
- S1-replay 中 `：` 为**全角冒号**（U+FF1A）；
- S1-practice 是"请及时**在**中公网校APP**中**进行刷题"，其余是"请您及时到中公网校APP/app（中）进行学习"——句式不统一，原样保留。

### 5.3 S2 课后话术模板（`S2_TEMPLATES`，逐字）

| 编号 | 类型 | 模板全文（逐字） |
|------|------|------------------|
| S2-video | video | `你好xx同学，请汇总好今天的学习笔记发在群内哦` |
| S2-practice | practice | `你好xx同学，请汇总好今天的学习笔记发在群内哦`（与 S2-video 逐字相同） |
| S2-practice_test | practice_test | `你好xx同学，请汇总好今天的学习笔记发在群内哦`（同上） |
| S2-replay | replay | 空字符串 `""`（J8：replay 无课后话术） |
| S2-live | live | `你好xx同学，{课程名}已经上完，请汇总好今天的课程笔记发在群内` |

逐字要点：
- 非 live 三类句尾是"发在群内**哦**"（有"哦"、无波浪号）；S2-live 句尾"发在群内"（**无"哦"**）——原样保留；
- 非 live 是"**学习**笔记"，live 是"**课程**笔记"——原样保留，不统一。

**S2 非 live 三条常量（S2-video / S2-practice / S2-practice_test）的用途**：它们在 `generateScripts` 的任何输出分支中都**不会被使用**（生成器唯一用到 S2 的分支是 live 的 M2/M3 课前+课后拼接，用的是 S2-live），因此**不进入导出任何列**。它们作为业务参考文本（S3 中"课后30分钟发送"所指、由督学人员手动发送的文本）保留常量，须逐字锁定。**重建注意**：即使这三条常量在生成逻辑中从不被使用、删除它们不影响任何功能行为，重建时仍须保留（业务规范参考文本，与第 5 章话术逐字锁定精神一致）。

### 5.4 S3 督学情况列文本（`S3_TEMPLATES`，写入第 8 列 status，逐字）

| 编号 | 类型 | 文本（逐字） |
|------|------|--------------|
| S3-video | video | `课前30分钟发送-(视频课话术)、课后30分钟发送` |
| S3-practice | practice | `课前30分钟发送-(刷题话术)、课后30分钟发送` |
| S3-practice_test | practice_test | `课前30分钟发送-(刷题+小考话术)、课后30分钟发送` |
| S3-replay | replay | `课前30分钟发送-(督学话术)、课后30分钟发送` |
| S3-live | live（无特殊模式） | `课前30分钟发送、课后30分钟后发送` |
| — | live（命中 M 系列特殊模式） | 按 M 系列 4 条文本，见 5.6 |

逐字要点：
- **仅 live 行**是"课后30分钟**后**发送"（多一个"后"字），其余四行是"课后30分钟发送"——照抄原文不统一；
- 括号为**半角** `(` `)`，连字符为**半角** `-`，顿号为全角 `、`，数字 30 为半角。

### 5.5 模板选择规则（`generateScripts` 分支）

输入：`courseType`（T 系列产出）、`cleanName`（V2 剥离标记后的净课程名，可含 `\n`）、`studentName`、`timeslot`。
输出：`{ script, status }` = 第 7 列、第 8 列。

**通用约定**：M/X 系列关键词判定只看 `cleanName` 的**第一行**（`\n` 之前）；但占位符 `{课程名}` 代入的是**完整 cleanName**（含换行与未剥离的显式前缀，非仅第一行）。显式前缀（如 `直播：`）不剥离，故参与 M/X 判定与 `{课程名}` 代入的文本都含前缀。

| courseType | script（第 7 列） | status（第 8 列） |
|------------|-------------------|-------------------|
| `ambiguous` | `""` | `""`（不生成话术；该行阻止导出） |
| `video` | 无 X 覆盖 → `""`；**有 X 覆盖（X2/X1，X2 优先）→ 覆盖类型的 S1 模板原文** | 恒 = S3-video（X 覆盖不改 status） |
| `practice` | 无 X 覆盖 → `""`；有 X 覆盖（X4/X3）→ 覆盖类型的 S1 模板原文 | 恒 = S3-practice |
| `practice_test` | 无 X 覆盖 → `""`；有 X 覆盖（X5/X6）→ 覆盖类型的 S1 模板原文 | 恒 = S3-practice_test |
| `replay` | S1-replay 代入 `{学员名}`←studentName、`{课程名}`←cleanName | 恒 = S3-replay |
| `live` | 无 M 模式 → `""`；M2/M3（pre_post）→ `S1-live代入 + "\n" + S2-live代入`；M1/M4（pre_only）→ 仅 `S1-live代入` | 无 M 模式 → S3-live；有 M 模式 → M 系列对应文本 |

补充事实：
- replay 无课后话术：S2-replay 为空串，replay 的 script 只含课前定制话术；
- X 覆盖取到的 S1 模板（video / practice / practice_test 三种）本身**无占位符**，故覆盖话术为模板原文、不做任何代入；X 覆盖**只改 script，不改 status、不改 courseType**；
- live 的 M2/M3 拼接分隔符为**单个 LF**（`"\n"`）；导出层对话术列**不做换行清洗**（仅课程名称列清洗 `\r\n` 并设 `wrapText: false`），话术中的 `\n` 原样写入单元格。

**S4 —— video 类型话术库规则**：video 的话术库（script，第 7 列）**并非"恒为空"**。规则是：
- video **未命中** X1/X2 跨类型覆盖 → script = 空字符串 `""`；
- video **命中** X2/X1 跨类型覆盖 → script = **覆盖类型的 S1 模板原文**（非空，无占位符代入，具体规则见 5.7 X 系列）。

无论是否命中 X 覆盖，video 的 status（第 8 列）恒 = S3-video。S4 即上表 video 行所述行为的编号锚定，供代码注释/测试引用（如"S4 video 恒为空"是旧文档的过时说法，实际按本条）。

### 5.6 M 系列：直播课特殊模式

**前提**：`courseType === "live"`（且非 ambiguous），对净课程名**第一行**做关键词判定。
**执行顺序（J1）：M2 → M3 → M1 → M4，命中即止**（M5 为死规则，已弃用，无对应分支）。

辅助判定（均为 `includes` 子串匹配）：
- `hasJingjiang` = 含 `"精讲"` 或 `"专项"`；
- `hasLilun` = 含 `"理论"`；
- `hasVideo` = 含 `"视频"`；
- `hasShuati` = 含 `"刷题"` 或 `"练习"`。

| 执行序 | 模式 | 条件 | status（第 8 列，逐字） | script（第 7 列） |
|--------|------|------|-------------------------|-------------------|
| 1 | M2 | hasJingjiang **且** hasShuati | `课前30分钟发送、课后30分钟后发送-(刷题话术)` | S1-live 代入 + `\n` + S2-live 代入（pre_post） |
| 2 | M3 | hasVideo | `课前30分钟发送、课后30分钟后发送-(视频课话术)` | 同上（pre_post） |
| 3 | M1 | hasJingjiang **或** hasLilun | `课前30分钟发送-(视频课话术)、课后30分钟后发送` | 仅 S1-live 代入（pre_only） |
| 4 | M4 | hasShuati | `课前30分钟发送-(刷题话术)、课后30分钟后发送` | 仅 S1-live 代入（pre_only） |
| — | 无 | 以上均未命中 | S3-live（`课前30分钟发送、课后30分钟后发送`） | `""` |

M 系列 4 条 status 文本**已含最终代入结果**（写死，不做运行时 `{标签}` 代入）：
- **M1 → `(视频课话术)`**；**M2 → `(刷题话术)`**；**M3 → `(视频课话术)`**；**M4 → `(刷题话术)`**。
- 其中 **M2 双命中（既有精讲/专项又有刷题/练习）时，`{标签}` 取"刷题话术"**（刷题侧）——此为业务裁决（J2 未对 M2 双命中明说取哪侧，代码/测试锁定为刷题侧）。
- M 系列四条 status 均含"课后30分钟**后**发送"。

优先级语义（测试锁定）：
- "精讲+刷题"同时满足 M2 与 M1 → 命中 **M2**（M2 先于 M1）；
- "视频精讲专项"（无刷题/练习）同时满足 M3 与 M1 → 命中 **M3**（M3 先于 M1）。

### 5.7 X 系列：跨类型话术覆盖

**前提**：`courseType ∈ { video, practice, practice_test }`，对净课程名**第一行**做关键词判定。**只改 script，不改类型、不改 status。** 典型触发：T1 显式前缀已定型类型，但课程名还含其他类型关键词（无前缀走 T2 时，命中多类会直接落 ambiguous，轮不到 X）。

辅助判定：
- `hasKwPr` = 命中 `KW_PR` 任一关键词（习题 / 刷题 / 题】 / 题/天 / 5000题 / 题库）；
- `hasMoKao` = 含 `"模考"` 或 `"小考"`；
- `hasVideoOrJingjiang` = 含 `"视频"` 或 `"精讲"`；
- `hasShuati` = 含 `"刷题"`（**仅此字面，不用 KW_PR 整组**）。

| 自身类型 | 检查顺序（命中即止） | 规则 | 条件 | script 改按 |
|----------|----------------------|------|------|-------------|
| video | 1 | X2 | hasMoKao | S1-practice_test 原文 |
| video | 2 | X1 | hasKwPr | S1-practice 原文 |
| practice | 1 | X4 | hasMoKao | S1-practice_test 原文 |
| practice | 2 | X3 | hasVideoOrJingjiang | S1-video 原文 |
| practice_test | 1 | X5 | hasVideoOrJingjiang | S1-video 原文 |
| practice_test | 2 | X6 | hasShuati | S1-practice 原文 |

优先级（J4）：practice_test 方向优先——X2 > X1、X4 > X3；practice_test 自身按表序 X5 > X6。
覆盖生效时：`script` = 覆盖类型的 S1 课前话术**模板原文**（无占位符代入），`status` 仍 = 自身类型的 S3 文本。

**约束（重建须遵守）**：X 覆盖目标类型限定 video / practice / practice_test 三类（其 S1 模板无占位符）；如未来扩展指向含占位符的模板（replay/live），须补代入逻辑，否则占位符会原样漏出。

### 5.8 占位符替换规则

| 占位符 | 出现于 | 代入值 |
|--------|--------|--------|
| `{学员名}` | S1-replay | `studentName`（记录的学员姓名） |
| `{课程名}` | S1-replay、S1-live、S2-live | **完整 `cleanName`**（含 `\n` 与未剥离的显式前缀；判定看第一行，代入用全文） |
| `{时间段}` | S1-live | `timeslot`（`9:00-11:30` / `14:00-16:30` / `19:00-21:30` 之一，半角冒号/连字符） |

- 花括号为半角 `{}`；替换后输出不残留任何 `{...}`；
- video / practice / practice_test 的 S1 模板无占位符，X 覆盖时照原文填入；
- `generateScripts` 的 4 个参数中，`studentName` 仅 replay 分支使用，`timeslot` 仅 live 的 M 模式分支使用。

### 5.9 下游关联

- `script` / `status` 即导出第 7 列（督学话术库，列宽 80）、第 8 列（督学情况），属前 8 列硬契约，文本一字不动直入导出；
- 核对表格中列 7 / 列 8 可编辑；列 7 编辑走话术分组批量同步（`groupByScript`，见 8.6）；
- ambiguous 记录 script/status 均空且阻止导出。

---

## 6. 校验分级

导出前调用 `validateExport(records): ValidationResult`。

### 6.1 阻止级（3 类，按固定优先级顺序检查，命中即返回，一次只返回一类）

| 序 | 条件（代码精确语义） | 错误类 | message 原文 | 附带清单字段 |
|----|---------------------|--------|--------------|--------------|
| 1 | 存在 `r.ambiguous === true` | `BlockedByAmbiguousError` | `存在 {N} 条"转换失败"记录，无法导出` | `ambiguousRecords`（全部 ambiguous 记录） |
| 2 | 存在 `!r.studentName \|\| r.studentName.trim() === ""`（纯空格也算空） | `BlockedByEmptyNameError` | `存在 {N} 条学员姓名为空的记录，无法导出` | `emptyNameRecords` |
| 3 | 存在 `r.phone && r.phone.trim() !== "" && !isValidPhone(r.phone)`（**非空且格式非法**） | `BlockedByInvalidPhoneError` | `存在 {N} 条手机号格式错误的记录，无法导出` | `invalidPhoneRecords` |

- 其中 message 里的 `{N}` = 对应清单长度（代码中即 `${清单.length}`）；全文数量占位符统一用大写 `{N}`；引号 `"转换失败"` 为全角引号，原样（message 文本逐字锁定，仅占位符记法统一，不动文本本身）；
- 优先级：ambiguous > 空姓名 > 非法手机号；
- 阻止时返回 `{ ok: false, blockedError }`，**`missingStats` 不存在**；
- 三个错误类均 `extends Error`，`name` 分别为 `"BlockedByAmbiguousError"` / `"BlockedByEmptyNameError"` / `"BlockedByInvalidPhoneError"`；
- `buildWorkbook` **不重复**阻止级校验——契约上要求调用方先过 `validateExport()`。

### 6.2 警告级（4 类，放行；全部通过时统计 `MissingFieldStats`）

| 统计字段 | 计数条件 | 说明 |
|----------|----------|------|
| `missingPhone` | `!r.phone` | 手机号缺失（空串）。边界：`phone = " "`（纯空白）**既不进非法阻断**（trim 后为空）**也不计缺失**（`!r.phone` 对非空字符串 `" "` 为 false）——即纯空格手机号既不阻止导出也不产生警告。**重建须严格用 `!r.phone`，不得改成 `!r.phone.trim()`**（后者会把 `" "` 误计入 missingPhone，与现状不符） |
| `missingExamType` | `!r.examType` | 考试类型缺失 |
| `missingSubject` | `!r.subject` | 科目缺失（V6 未命中留空，警告放行 J25） |
| `unstandardizedSubject` | `r.subjectUnstandardized === true` | V7 科目未标准化（新格式字面科目非空但无法归一化到 33 项标准科目，保留字面原文） |
| `hasWarning` | 上述任一 > 0 | |

- 全部通过：`{ ok: true, missingStats }`；空记录列表同样 `ok=true, hasWarning=false`；
- **无校验项**：学习记录ID / 文档记录id（导出恒空，不参与校验）；
- **学员群名称为空不单独统计/提示**（其后果——手机号无源——已由 `missingPhone` 间接覆盖）。

### 6.3 core 与 UI 两层的校验关系

- **core 层** `validateExport`：阻止级**单类短路返回**（按上述优先级），一次只返回一类；警告级统计**全 4 类**（含 `unstandardizedSubject`）；
- **UI 层**（App/ExportBar）：用与 core 相同的逐条判定**独立汇总**跨学员计数（`totalAmbiguous / totalEmptyName / totalInvalidPhone / missingPhone / missingExamType / missingSubject`），阻止级**三类可同时展示**；任一阻止级 > 0 → 全部导出按钮 `disabled`；仅警告 → 弹确认弹窗（见 8.8）。单学员下载入口会再调 `validateExport` 兜底。
- **已知行为（第 4 类警告不入 UI）**：`unstandardizedSubject`（V7 科目未标准化）**仅在 core `validateExport` 统计，当前 UI 三处（ExportBar 汇总计数、StudentCard 缺失 Badge、MissingWarnDialog 明细）均不单独呈现该项**。UI 的缺失口径固定为手机号/考试类型/科目三类。这是**有意的现状**，重建时**不要**据此去实现"科目未标准化"的 UI 展示（core 层保留该统计即可）。

---

## 7. 输出规格

### 7.1 13 列 Schema 全量（唯一来源）

**常量**：`SCHEMA_VERSION = "2.3.0"`（改列定义必须同步升版本号）；`COLUMN_COUNT` 必须为 13（文件尾部编译期断言 `const _assertColumnCount: 13 = COLUMN_COUNT as 13`，`buildWorkbook` 内亦有同款断言）；辅助查询 `getColumnByField(field)`、`getColumnByIndex(index)`（1-based）。

**架构铁律（固化于 schema 文件头注释）**：13 列定义只存在于 `../../packages/schedule-core/src/vertical-schema.ts` **一处**；**前 8 列一字不动**（督学系统按列位置读取的硬契约）；**第 1 列必须是学员姓名**；新增列只能从第 9 列追加。

`ColumnDef` 结构：`index`（1-based）/ `name`（表头列名）/ `width`（列宽 wch）/ `editable`（是否可编辑，false = UI 置灰）/ `field`（对应 `ScheduleRecord` 字段名）/ `note`（用途说明）。

**13 列逐列定义**：

| 列 | 列名 | 宽(wch) | editable | field | 取值来源与含义 |
|----|------|---------|----------|-------|----------------|
| 1 | 学员姓名 | 12 | false | `studentName` | 文件名派生默认值 + 学员信息区可编辑；核对表格只读；空则阻止导出 |
| 2 | 学员群名称 | 38 | false | `groupName` | 手机号提取来源列；学员信息区可编辑；核对表格只读 |
| 3 | 授课时间 | 13 | false | `date` | `yyyy/mm/dd` 字符串（禁 Date 路径）；= 学习计划[学习日期]；解析派生，只读 |
| 4 | 星期 | 9 | false | `weekday` | 解析派生，只读（快照实测值形如"星期六"） |
| 5 | 时间段 | 15 | false | `timeslot` | 解析派生，只读（如 `9:00-11:30`） |
| 6 | 课程名称 | 50 | false | `courseName` | = 学习计划[课程内容]；= cleanName；核对表格只读；导出时去换行（见 7.2） |
| 7 | 督学话术库 | 80 | **true** | `script` | S/M/X 话术生成结果 |
| 8 | 督学情况 | 38 | **true** | `status` | S3/M 文本 |
| 9 | 学员手机号 | 15 | false | `phone` | 自动从群名提取（V3）；学员信息区可编辑；核对表格只读 |
| 10 | 考试类型 | 10 | **true** | `examType` | 新格式第 1 个【】提取（V1），可编辑 |
| 11 | 科目 | 20 | **true** | `subject` | 新格式第 2 个【】提取 + V7 归一化；空则 V6 关键词识别；可编辑 |
| 12 | 学习记录ID | 12 | false | `studyRecordId` | **导出恒为空**，学习计划系统回填 |
| 13 | 文档记录id | 12 | false | `docRecordId` | **导出恒为空**，学习计划系统回填（注意：**列 13 是"id"小写**，列 12 是"ID"大写，不得混用） |

- `editable=true` 的 4 列（7/8/10/11）恰等于核对表格的可编辑列集合；
- **列宽向量（按列序 wch）**：`12 / 38 / 13 / 9 / 15 / 50 / 80 / 38 / 15 / 10 / 20 / 12 / 12`。

**双系统契约**：
- **督学系统**：只读前 8 列，**按列位置**（不读列名、不读 Sheet 名）；
- **学习计划系统**：按**列名**取需要的列，映射：学习记录ID←列12（恒空）、学员手机号←列9、学员姓名←列1、学习日期←列3、考试类型←列10、课程内容←列6、科目←列11、文档记录id←列13（恒空）；业务已确认"只用需要的列，忽略不需要的列"。

**schedule-core 导出相关公开面**：`SCHEMA_VERSION` / `COLUMNS` / `COLUMN_COUNT` / `getColumnByField` / `getColumnByIndex` / `buildWorkbook` / `workbookToBuffer` / `validateExport` / 三个 Blocked 错误类 / 类型 `MissingFieldStats` / `ValidationResult`。

### 7.2 ExcelJS 写出细节（读写分库：读 SheetJS、写 ExcelJS）

**为何读写分库**：SheetJS 社区版写不出 `wrapText` 等单元格样式，故**读用 SheetJS（xlsx）、写用 ExcelJS**。

**`buildWorkbook(records, sheetName = "竖版课表"): ExcelJS.Workbook`**（纯逻辑，不写文件、不碰 DOM，双端可用）：

1. **Workbook 元数据**：`wb.creator = "课表转换工具"`，`wb.created = new Date()`；
2. **单 Sheet**：`addWorksheet(sheetName)`，默认名 `"竖版课表"`（督学系统不读 Sheet 名；Sheet 名须非空且 ≤ 31 字符）；
3. **列宽 + 表头**：`ws.columns = COLUMNS.map(col => ({ header: col.name, key: col.field, width: col.width }))`；
4. **列宽写出修复（必须复刻）**：ExcelJS 4.x 内部 `DEFAULT_COLUMN_WIDTH = 9`，批量设置后宽度**恰为 9** 的列（列 4 星期，width=9）会被判为 `isCustomWidth=false` 而序列化时跳过 `<col>`，读回 `width=undefined`。修复方法：对**所有列**设置空 `style.font = {}`（truthy，迫使 `isDefault=false` 强制写出 `<col customWidth="1" width="...">`），并再次赋 `excelCol.width = col.width`。空 font 不改变显示格式。**不复刻此修复则列 4 读回宽度为 undefined，规格比对失败。**
5. **表头样式**：第 1 行 `headerRow.font = { bold: true }` 后 `commit()`；
6. **数据行填充**：每条记录构造 `rowValues`（key = field）：
   - `studyRecordId` / `docRecordId` **强制写空串**（即使 record 上有值也清空）；
   - 其余列 `val != null ? String(val) : ""`（undefined/null 置空）；
   - **课程名称去折行**：写入前 `courseName.replace(/[\r\n]+/g, "").trim()`（横版手动断行的 `\r`/`\n` 直接删除、不留空格）。清洗**只在导出层做**，不影响 classifier / generateScripts 所用的 `record.courseName`；
   - 课程名称单元格 `alignment = { wrapText: false, vertical: "top" }`（ExcelJS 把 `wrapText=false` 写盘再读回会**省略该 key、读回 undefined**，故往返后断言口径为 `alignment?.wrapText !== true`）；**断言口径分层（P1-04）**：直接在 `buildWorkbook` 产出的内存 Workbook 上读到的值是 `false`（单元测试 E2 在内存中断言 `toBe(false)`）；经 `workbookToBuffer` 序列化再由 ExcelJS 读回后该 key 被省略、值为 `undefined`（e2e 快照/规格比对在往返后断言 `!== true`）。两种口径各自适用不同测试层级，重建时两者都须能通过；
   - 逐行 `row.commit()`；列 12/13 无特殊样式（置灰只是 UI 行为，导出后是普通空单元格）；
7. **日期**：列 3 直接写入 `record.date` 的 `yyyy/mm/dd` **字符串**（含前导零，如 `2026/01/05`），不重走 Date 路径；
8. **空记录列表**：仍产出 1 个 Sheet、仅表头行（`rowCount === 1`），可正常序列化；
9. `buildWorkbook` 不做阻止级校验（调用方自行保证已过 `validateExport`）。

**`workbookToBuffer(wb): Promise<ArrayBuffer>`**：`wb.xlsx.writeBuffer()`；浏览器返回 ArrayBuffer 直接透传；Node 返回 Buffer（Uint8Array 子类）时做 `buf.buffer.slice(byteOffset, byteOffset + byteLength)` 拷切；其他类型抛 `"workbookToBuffer: 未知的 writeBuffer 返回类型"`。产物可被 ExcelJS 读回。

### 7.3 文件命名与打包（UI 层 `lib/download.ts`）

**`sanitizeFileName(name): string`（当前代码实现）**：
```ts
return name.replace(/[\\/:*?"<>|]/g, "_").trim();
```
- 9 个 Windows 非法字符 `\ / : * ? " < > |` → 逐个替换为 `_`（`张<三>` → `张_三_`）；然后 trim 首尾空白；
- 空串 → 空串；纯空格 → 空串；连字符 `-` 等合法字符保留；无长度截断。

> **⚠️ 已批准待实现需求（超前于基准 commit e6990f8，本文全文唯一"非基线"规范点）**。
>
> 需先厘清两个概念的边界：
> - **基线行为**：上方 `sanitizeFileName` 的当前实现（仅替换 9 个 Windows 非法字符 + trim）。它与 e6990f8 代码一致，也是 `download.test.ts` 断言与快照比对时的判定依据；
> - **已批准待实现需求**：以下三条子规则。业务已拍板、**重建时必须实现**，但**不在** e6990f8 基线行为与既有断言范围内（现有测试仍按基线断言，落地这三条时须同步补测试）。它们是全文唯一属于此类的条文。
>
> 三条子规则（在基线的 `replace(9 非法字符) + trim` 基础上追加）：
> - a. **控制字符净化**：ASCII 控制字符（`\x00-\x1F`）→ `_`；
> - b. **尾点号处理**：去除净化后文件名主体的首尾点号 `.`（Windows 会自动去尾点，避免与 ZIP 去重键不一致）；
> - c. **空名兜底**：净化后主体为空 → 退化为 `未命名.xlsx`。
>
> 重建者取舍：拿本文与 e6990f8 基线/快照严格比对时，按"基线行为"理解 `sanitizeFileName`；实际落地本工具时，按上述三条一并实现。

**单学员下载 `downloadStudent(studentName, records)`**：
`buildWorkbook(records)`（默认 Sheet 名"竖版课表"）→ `workbookToBuffer` → 文件名 `` `${sanitizeFileName(studentName)}.xlsx` ``（**无"-竖版课表"后缀**，J27）→ Blob（MIME `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`）→ 临时 `<a download>` 点击触发下载 → `URL.revokeObjectURL`。净化只作用于文件名，不改导出内容列 1。

**多学员 ZIP `downloadAllZip(students, zipName = "课表导出.zip")`**：
1. `students.length === 0` → 直接 return；
2. `students.length === 1` → **不打 ZIP**，直接走 `downloadStudent`（单文件下载）；
3. 否则 JSZip 打包：逐学员 `buildWorkbook → workbookToBuffer → zip.file(filename, buffer)`；
   - **同名去重**：`Map<净化后姓名, 计数>`，首份 `base.xlsx`，第 n 份（n≥2）`base(n).xlsx`（`count === 0 ? base.xlsx : base(count+1).xlsx`）；去重键 = 净化后文件名主体，大小写敏感；
   - `zip.generateAsync({ type: "arraybuffer", compression: "DEFLATE", compressionOptions: { level: 6 } })` → Blob（`application/zip`）→ `<a download>` 触发；ZIP 包名固定默认 `课表导出.zip`；
4. **降级策略**：JSZip 任一环节抛错（内存不足/浏览器限制等）→ `console.warn` 后降级为**逐个 `downloadStudent`，相邻间隔 400ms**（绕过浏览器连续下载限制）。

依赖：`jszip ^3.10.1`。`download.ts` 只封装下载副作用，不含任何解析/识别/话术/校验逻辑。

---

## 8. 页面交互规格

> 完整视觉规范（全部刻度、暗色模式、课程类型 12 组色值等）见 `../design/design.md`。本章仅收录与交互语义直接绑定的最小 token 集（见 8.10），以及全部 UI 文案逐字。

**本章小节导航**：8.1 整体布局（单页三区常驻 + 三步指示）｜8.2 步骤条 WizardStepper｜8.3 上传区（UploadZone/FailAlert，含 file:// 拖拽）｜8.4 学员信息区 StudentInfoStep｜8.5 核对表格区（含结果表格/EditableCell/行状态色/话术分组）｜8.6 多选与批量编辑｜8.7 批量填写/编辑弹窗｜8.8 导出栏 ExportBar 与下载｜8.9 重新上传｜8.10 交互语义 token 最小集｜8.11 错误兜底。

### 8.1 整体布局：单页三区常驻 + 三步完成度指示

**定性：不是"分页向导"，而是单页三区常驻布局。** 三个区域始终同屏竖排渲染，无"上一步/下一步"按钮、无页面切换；步骤条只做**完成度指示、不可点击**。

**页面结构（自上而下）**：

| 区块 | 内容 | 显示条件 |
|------|------|----------|
| Header（`sticky top-0 z-40`，品牌青底 `bg-app-header`） | 标题 `横竖课表转换工具`（白字）+ 右侧 WizardStepper（chip 版）+ 最右"重新上传"按钮 | 始终显示；"重新上传"仅 `hasData` 时显示 |
| 区1 上传（`section[aria-label="上传横版 Excel"]`） | UploadZone + FailAlert + idle 提示 | 始终渲染 |
| 区2 学员信息（`section#step2-student-info[aria-label="填写学员信息"]`） | StudentInfoStep；无数据时置灰占位卡 | 始终渲染 |
| 区3 核对表格（`section[aria-label="核对表格"]`） | AmbiguousAlert + 空姓名横幅 + StudentCard 列表；无数据时置灰占位卡 | 始终渲染 |
| ExportBar（`sticky bottom-0`） | 状态摘要 + 下载按钮 | 仅 `hasData` 时渲染 |

- 主内容容器：`px-6 py-8 pb-24 max-w-screen-2xl mx-auto space-y-6`；
- 区2 占位文案（逐字）：`上传横版 Excel 后，这里将自动填入学员姓名和群名供你确认`；
- 区3 占位文案（逐字）：`上传并确认学员信息后，这里显示 13 列可核对的课程表格`；
- 占位卡样式：`rounded-lg border border-border bg-muted/40 px-6 py-8 text-center`，文字 `text-sm text-muted-foreground`。

**App 状态机** `AppState = "idle" | "loading" | "ready"`：
- `idle`：无数据，区2/区3 占位；
- `loading`：解析中，UploadZone 进入 loading 态（区2/3 保持占位或旧数据）；
- `ready`：`studentsData.length > 0`，三区可交互实时联动。

**数据流单一真源** `studentsData: StudentData[]`（每项 = `{ student, records, fileName }`）；区2 的 `infos` 用 `useMemo` 从 `studentsData` 派生（取 `records[0]` 的 studentName/groupName/phone）。区2 与区3 编辑共用同一套写回 handler，改动实时反映到步骤条、区3 与 ExportBar。

### 8.2 步骤条（WizardStepper，chip 版）

三步固定标签（逐字）：`上传横版 Excel`、`填写学员信息`、`核对表格`。每步三态 `done | active | todo`，由 App 根据数据自动计算，**不可点击**，无独立"警示"态：

| 步骤 | done | active | todo |
|------|------|--------|------|
| 步骤1 上传 | `hasData` | `!hasData` | — |
| 步骤2 学员信息 | 有数据 且 无空姓名 且 无非法手机号 | 有数据 且（空姓名数 > 0 或 非法手机号数 > 0） | `!hasData` |
| 步骤3 核对 | 有数据 且 步骤2 done 且 无 ambiguous | 有数据 且 步骤2 done 且 ambiguous 数 > 0 | `!hasData` 或 步骤2 未完成 |

其中：空姓名 = 任一记录 `studentName` 为空/全空白；非法手机号 = 任一记录 phone **非空**且 `!isValidPhone(phone)`。

视觉（chip 位于品牌青顶栏内）：
- `active`：`bg-white text-app-bar-fg font-semibold` + 序号数字 + 标签，`aria-current="step"`；
- `done`：`bg-white/90 text-app-bar-fg` + Check 勾号图标（替代序号）+ 标签；
- `todo`：`bg-white/15 text-white/70` + 序号 + 标签；
- 容器：`nav[aria-label="向导步骤"]`，chip 为 `inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs`。

**步骤间"跳转"入口**（单页布局下仅两类导航）：
1. **锚点滚动**：区3 空姓名横幅内按钮 `去填写学员信息 →`，点击执行 `document.getElementById("step2-student-info")?.scrollIntoView({ behavior: "smooth" })`；
2. **重新上传**（清空重来）：见 8.9。

### 8.3 上传区（UploadZone + FailAlert）

**三种上传方式**：
1. **点击"选择文件"**：隐藏 `<input type="file" multiple accept=".xlsx,.xls">`；按钮 `variant="default"`（主色）+ FileSpreadsheet 图标，文字 `选择文件`；
2. **点击"选择文件夹"**：隐藏 `<input type="file" webkitdirectory multiple>`（无 accept，靠后置过滤）；按钮 `variant="outline"` + FolderOpen 图标，文字 `选择文件夹`；
3. **拖拽**：单文件 / 多文件 / 文件夹均支持（处理见下）。

两个 input 在 `onChange` 后立即 `e.target.value = ""` 清空，允许重复选择同一文件。

**文件类型过滤（统一入口 `handleFiles`）**：仅保留文件名（小写化后）以 `.xlsx` / `.xls` 结尾的文件；被过滤数量记入提示（逐字）：`已忽略 {N} 个非 Excel 文件（仅接受 .xlsx / .xls）`（`text-xs text-status-warn-fg`）。过滤后无 Excel 文件则不触发解析。

**拖拽处理（file:// 兼容的关键实现，必须照此重建）** —— `onDrop` 内强制顺序：
1. **在任何 `await` 之前同步取出** `plainFiles = Array.from(e.dataTransfer.files)` 与 `entries = items.map(webkitGetAsEntry)`（dataTransfer 在事件处理结束后即失效）；
2. 判断 `entries` 是否含目录（`entry.isDirectory`）：
   - **不含目录**（拖普通文件）：**直接用 `dataTransfer.files` 读取**，完全绕开 `entry.file()`——因为在 `file://` 协议下 `webkitGetAsEntry().file()` 会抛 `EncodingError`，`dataTransfer.files` 是唯一可靠来源；
   - **含目录**：走 `FileSystemDirectoryEntry` 递归读取（`createReader().readEntries` 每次最多返回 100 条，须循环调用直到返回空数组；子目录递归；只收集 Excel 文件）。整个递归包在 try-catch，抛错（file:// 场景）时不崩、不静默，置 `folderDropUnsupported = true`，显示提示（逐字）：`file:// 下暂不支持文件夹拖拽，请点"选择文件夹"按钮`（该按钮走 `input[webkitdirectory]`，file:// 下可用）；
3. `loading` 中的 drop 直接忽略。

拖拽视觉：dragEnter 高亮 `border-primary bg-primary/5 shadow-sm cursor-copy`（默认 `border-2 border-dashed border-border/60 rounded-lg p-8 bg-card`）；dragOver 设 `dropEffect = "copy"`；dragLeave 仅在离开最外层容器时取消高亮（`!currentTarget.contains(relatedTarget)`）。

**文案与 loading 态**：
- 默认主文案（逐字）：`拖拽 .xlsx / .xls 文件或文件夹到这里`；辅助文案：`文件夹上传支持 Chrome / Edge 最新版`；图标 Upload `w-12 h-12 text-primary/50`；
- loading 态：主文案 `正在解析文件，请稍候…`，图标换 Loader2 旋转，整个区域 `pointer-events-none opacity-60`，两按钮隐藏；
- idle 且无数据且无失败文件时，上传区下方居中提示（逐字）：`支持批量上传，每个文件对应一名学员`。

**多文件解析行为（`handleFiles`）**：
- 置 `loading`，清空 `failedFiles`；**逐文件独立 try-catch**（一个文件失败不影响其他）；
- 每个文件：`file.arrayBuffer()` → `parseSchedule(buffer, file.name)`；成功则以群名跑 `extractPhone` 预填全部记录 phone，并按记录建立话术分组快照（`groupByScript`，存 `useRef`，**解析时一次性建立、不随后续编辑变化**）；`fileName` = 文件名去 `.xlsx/.xls` 扩展名后 trim；
- 失败（`ok=false` 或抛异常）：记入 `failedFiles`，error 取 `result.error`，兜底文案 `解析失败（未知原因）`；
- 结束后：有任一成功 → `ready`；全部失败 → `idle`；
- **再次上传会整体替换 `studentsData`（覆盖，不追加、不合并、无二次确认）**。

**解析失败横幅（FailAlert，文件级）**（`Alert variant="destructive"`，`border-status-fail-border bg-status-fail-bg`）：
- 标题（逐字）：`文件解析失败 — 以下 {N} 个文件无法读取，请确认格式正确后重新上传`；
- 每条：`{文件名}` 加粗 + ` — {错误信息}`（`text-sm font-mono`）；
- 超过 5 条折叠：默认显示前 5 条 + link 按钮 `展开查看全部 {N} 条`（ChevronDown）/ 展开后 `收起`（ChevronUp）。

### 8.4 学员信息区（StudentInfoStep）

**布局**：始终为**表格布局**（单文件 = 单行同款表格）。卡片容器 `rounded-lg border bg-card shadow-card`，头部标题（逐字）：`✏️ 填写学员信息`；**仅当 `infos.length > 1`（多文件）时**标题追加后缀 `（共 {N} 个文件）` 并显示副文案（逐字）：`请确认每行的学员姓名和群名，群名修改后手机号将自动更新`；**单文件（`infos.length === 1`）时标题不带该后缀、也不显示该副文案**（即"共 N 个文件"字样在单文件下完全不渲染）。

表头 4 列（逐字，姓名列带红色 `*`）：`文件名`｜`学员姓名 *`｜`学员群名称`｜`手机号（可编辑）`。表头 `bg-secondary text-muted-foreground`，行间 `border-b border-border`，行 hover `bg-secondary/40`。

每行（一行 = 一个上传文件 = 一名学员）：

| 字段 | 控件 | 默认值来源 | 可编辑 |
|------|------|-----------|--------|
| 文件名 | 只读文本（truncate，max-w-[200px]，title 悬停全名） | 上传文件名去扩展名 | 否 |
| 学员姓名 | Input，placeholder `请填写学员姓名（必填）`，aria-label `学员姓名（{文件名}）` | 文件名派生（3.10） | 是 |
| 学员群名称 | Input，placeholder `学员群名称（可选）`，aria-label `学员群名称（{文件名}）` | 文件名派生 | 是 |
| 手机号 | Input（`font-mono`），placeholder 见下，aria-label `手机号（{文件名}）` | 从群名自动提取 | 是 |

**默认值派生链**（文件名 → 姓名/群名 → 手机号）：由 `parseFileName` + `extractPhone` 提供（UI 不内联规则）。算法见 3.10 与 R-7.2。样例：`*袁之格-...-18221662816.xlsx` → 姓名 `袁之格`、群名（含前缀星号）、手机号 `18221662816`。

**编辑联动规则（写回单一真源，逐键触发，无防抖、无失焦等待）**——写回该学员**全部课程记录行**：
1. **改姓名** → 该学员所有 `records[].studentName` 与 `student.name` 同步为新值；
2. **改群名** → 该学员所有 `records[].groupName` 同步为新值，同时对新群名重跑 `extractPhone`：
   - **仅提取成功（success）时**覆盖所有行的 phone；
   - **提取失败时保留原值**（保护手填手机号不被清空）；
3. **手填手机号** → 原样写回该学员所有 `records[].phone`（**不做提取、不做变换**）。

批量模式各行独立（以 idx 定位），互不串扰。

**校验与视觉状态**：
- **姓名为空**（空/全空白）：Input 红框（`border-destructive focus-visible:ring-destructive`）+ 红色提示（逐字）：`姓名不能为空`；同时全局进入"空姓名阻断"（步骤2 active、区3 横幅、ExportBar 阻断）；
- **手机号非空且非法**（`!isValidPhone`）：Input 红框 + 红色提示（逐字）：`手机号格式不正确（应为11位手机号）`；同时全局进入"非法手机号阻断"；
- **手机号为空**（警告级，黄字 `text-status-warn-fg`）：群名非空时提示 `未提取到手机号`；群名为空时提示 `群名为空`；
- 手机号 placeholder：提取失败且值为空时 `识别失败，请手动填写11位手机号`，否则 `自动识别，可修改`。

### 8.5 核对表格区（区3）

#### 8.5.1 区3 顶部横幅

1. **AmbiguousAlert**（跨学员汇总 ambiguous 记录，存在才显示；`bg-status-fail-bg border-status-fail-border`）：
   - 标题（逐字）：`转换失败 — 以下 {N} 条课程无法识别类型，请修正原始课表后重新上传`；
   - 每条：`{学员姓名}`（加粗）` · {日期} {时间段} · {rawName 或 courseName 或 "(空)"}`（`font-mono`）；
   - 超 5 条折叠，按钮文案 `展开查看全部 {N} 条` / `收起`；
2. **空姓名横幅**（`totalEmptyName > 0` 才显示；`border-status-fail-border bg-status-fail-bg text-status-fail-fg`）：
   - 文案（逐字）：`存在 {N} 条学员姓名为空的记录（第 1 列）——无法导出，请补填学员姓名`；
   - 右侧 ghost 按钮（逐字）：`去填写学员信息 →`，点击平滑滚动到区2。

#### 8.5.2 学员卡片（StudentCard，每个上传文件一张，纵向 gap-6）

卡片容器 `rounded-xl border border-border/50 bg-card shadow-card-hover`。

**卡片头**（一行）：Users 图标 + 学员姓名（`text-base font-semibold`）+ 文件名（`text-xs text-muted-foreground opacity-70` truncate，title 全名）；右侧依次：
- Badge `{N} 条课程`（secondary）；
- 失败数 > 0 时 Badge `{N} 条失败`（`bg-status-fail-badge` 白字）；
- 缺失数 > 0 时 Badge `{N} 条缺失`（`bg-status-warn-badge text-editable-fg`；缺失行定义 = 该行 phone/examType/subject 任一为空）；
- 按钮 `批量填写考试类型/科目`（outline sm）→ 打开 BulkFillDialog（整学员覆盖，见 8.7）；
- 按钮 `下载本学员`（outline sm + Download 图标）：**条件渲染——仅当父组件传入 `onDownloadSingle` 回调且 `studentIdx !== undefined` 时才渲染该按钮**（`onDownloadSingle !== undefined && studentIdx !== undefined`）；未传入则整个按钮不出现（StudentCard 支持"不含下载入口"的复用上下文）。渲染时：**该学员存在 ambiguous 记录时 disabled**，title 分别为 `存在转换失败记录，无法导出` / `下载本学员课程表`；点击走 App 单学员下载（含校验，见 8.8）。

**课程类型统计行**（卡片头下方）：`共 {N} 条` + 按固定顺序 `video → live → replay → practice → practice_test → ambiguous` 列出各类型彩色小徽章（中文名用 T3 映射：视频课/直播课/直播回放/刷题/刷题+小考/未识别）+ 数量，`·` 分隔；count=0 的类型不渲染。徽章配色为**静态查找表**（禁止动态拼接类名）：五类深实心底白字（`bg-course-{type}-badge text-white`），`practice_test` 为浅底深字（`bg-course-practice_test-badge text-course-practice_test-fg`）。

**行多选操作栏**（`selectedCount > 0` 时浮现，`animate-in slide-in-from-top-1`，`bg-secondary border rounded-md`）：
- 左侧文案（逐字）：`已选 {N} 行`；
- 右侧两个 outline sm 按钮（逐字）：`批量编辑考试类型`、`批量编辑科目`（分别打开对应 Dialog，见 8.7）。

多选状态 `selectedRows: Set<rowIdx>` 为**单卡片本地状态**（不跨学员卡片）。

#### 8.5.3 结果表格（ResultTable）：列与可编辑矩阵

列定义**唯一来源** = `vertical-schema.ts` 的 `COLUMNS`（UI 不复制列定义）。列前额外渲染一个 **checkbox 纯 UI 列**（不进 schema）。

| 表格列 | 列名 | 交互 | 视觉 |
|--------|------|------|------|
| ☑ | （checkbox，w-10） | 表头三态全选（全选 / 部分 indeterminate / 无），aria `全选/取消全选`；行 checkbox aria `选择第 {N} 行`；**ambiguous 行 checkbox 可勾选**（仅 `opacity-70`，不禁用） | — |
| 1 | 学员姓名 | 只读 | 普通白底只读 td |
| 2 | 学员群名称 | 只读 | 同上 |
| 3 | 授课时间 | 只读 | 同上 |
| 4 | 星期 | 只读 | 同上 |
| 5 | 时间段 | 只读 | 同上 |
| 6 | 课程名称 | 只读 | 前缀课程类型彩色徽章 + 净课程名 truncate（title 全文） |
| 7 | 督学话术库 | **可编辑**（多行编辑态） | 表头带铅笔图标 |
| 8 | 督学情况 | **可编辑** | 表头带铅笔图标 |
| 9 | 学员手机号 | 只读（纠正统一回学员信息区） | 普通白底只读 td |
| 10 | 考试类型 | **可编辑** | 表头带铅笔图标 |
| 11 | 科目 | **可编辑** | 表头带铅笔图标 |
| 12 | 学习记录ID | 置灰禁用 | `bg-disabled-bg text-disabled-fg cursor-not-allowed`，`aria-disabled="true"`（恒空） |
| 13 | 文档记录id | 置灰禁用 | 同上 |

- **可编辑列固定 4 列**：督学话术库 / 督学情况 / 考试类型 / 科目（字段 `script/status/examType/subject`），表头名右侧加 `Pencil` 铅笔图标（`w-3 h-3 text-primary opacity-80`）暗示可编辑；
- "只读展示"（白底，列 1–6/9）与"置灰禁用"（灰底，列 12/13）是两种不同视觉，靠 `DISABLED_FIELDS = { studyRecordId, docRecordId }` 区分；
- 表头行 `bg-table-header-bg text-table-header-fg`；列最小宽 `max(col.width * 7, 60)px`，课程名称列 160px；表格容器 `rounded-xl border overflow-hidden` + 内层 `overflow-x-auto`。

#### 8.5.4 行状态色（优先级从高到低）

1. **ambiguous（转换失败）**：整行 `bg-status-fail-bg`（红底），行内只读文字 `text-status-fail-fg`；hover 不变色；**置灰列也继承红底**（红底优先于灰底）；ambiguous 行的可编辑列**仍可编辑**（用户可手填）；
2. **选中（checkbox 勾选）**：`bg-selected-row-bg`（中淡青）；
3. **默认**：`bg-card hover:bg-editable-hover-bg`（白底，hover 极淡浅青）。

无行级"警告黄底"；字段级缺失只通过单元格空值样式 + ExportBar 汇总提示表达。

#### 8.5.5 单元格编辑（EditableCell，四态）

- **disabled**（列 12/13）：灰底、`cursor-not-allowed`、`select-none`、`tabIndex=-1`、`aria-disabled`，点击无反应；rowFail 时改红底红字；
- **展示态-有值**：白底 `bg-card`、`cursor-text`、hover 极淡浅青、单行截断（`whitespace-nowrap overflow-hidden` + truncate）、title 悬停显示全文；
- **展示态-空值**：白底 + **琥珀黄边框** `border-editable-border` + 内容为 `⚠ 空`（`text-status-warn-badge`），hover 极淡浅青；悬停 Tooltip（逐字）：`自动解析失败，请手动填写`；rowFail 行的空值格不加黄框不加 Tooltip（继承红底）；
- **编辑态**：单击进入（`editable=true` 才可），下一帧自动聚焦；
  - 普通列：单行 Input（`h-8 border-0 bg-background focus-visible:ring-2`）；**Enter = 提交（触发 blur）**，**Escape = 还原草稿并退出（不触发 onChange）**，**blur = 保存**（仅 `draft !== value` 时触发 onChange）；
  - 话术列（`multiline`）：Textarea `rows=4`（`whitespace-pre-wrap resize-none`）展开编辑，**仅 blur 保存**（无 Enter 提交 / Escape 取消）；展示态仍单行截断（multiline 只影响编辑态）。

**话术分组批量编辑**：编辑话术列（script）时，若该单元格当前话术在解析时建立的分组快照（`scriptGroupMap`）中对应组 size > 1，则**同组全部行的话术一起改为新值**；分组快照解析时一次建立、不随编辑重算。其他可编辑列单行独立更新。

### 8.6 多选与批量编辑弹窗

见 8.5.2 行多选操作栏与下节两个 Dialog。多选是单卡片本地状态；两个批量编辑 Dialog 只作用于**当前卡片内选中的行**，确认后清空选中集合。

### 8.7 批量填写/编辑弹窗

**整学员批量填写（BulkFillDialog）**：
- 入口：卡片头 `批量填写考试类型/科目` 按钮；
- 标题（逐字）：`批量填写 — {学员姓名}`；描述（逐字）：`填写后将覆盖该学员所有行的考试类型和科目，已手动修改的行同样覆盖。`；
- 字段：`考试类型` Input（placeholder `例：国考`，autoFocus）、`科目` Input（placeholder `例：行测文-言语1`，Enter=确认）；每次打开时预填该学员**第一行**现有 examType/subject；
- 按钮：`取消`（ghost）/ `确认填写`（default）；
- **语义**：某字段 trim 后为空 → 该字段不应用（保留各行原值）；非空 → 覆盖该学员**全部行**（含已手动修改的行）；
- **回调接口（P1-F-02，重建须严格照此）**：点"确认填写"调 `onConfirm(result: BulkFillResult)`，**参数为对象**（非位置参数）：
  ```ts
  interface BulkFillResult { examType: string | undefined; subject: string | undefined; }
  ```
  字段 trim 后**非空 → 该字段为 trim 后的字符串**；trim 后**为空 → 该字段为 `undefined`**（注意是 `undefined`，**不是空字符串 `""`**——父组件据 `undefined` 判断"跳过覆盖、保留原值"；若误传 `""` 会把原值覆盖为空）。StudentCard 的 `onBulkFill` 直接转发此 `BulkFillResult` 对象给父组件。点"取消"或从遮罩关闭调 `onCancel()`。

**行级批量编辑（BulkRowDialog，两个 Dialog，只作用于选中行；ambiguous 行可被选中并一同应用）**：
- **批量编辑考试类型**：标题 `批量编辑考试类型`；描述（逐字）：`将填写的考试类型应用到已选 {N} 行，其余行不受影响。 留空则不修改。`；Input placeholder `例：国考`（autoFocus，Enter=确认）；
- **批量编辑科目**：标题 `批量编辑科目`；描述同款（"科目"替换"考试类型"）；Input placeholder `例：行测文-言语`；**候选下拉**：输入非空时按"包含子串"过滤 `STANDARD_SUBJECTS`（33 项，来自 schedule-core config），列表 `max-h-40` 滚动，`onMouseDown` 选中回填（blur 延迟 150ms 收起，保证点击可命中）；输入框下方提示（逐字）：`标准科目共 33 项，输入可筛选候选`；
- 两者按钮均 `取消`（ghost）/ `确认填写`（default）；打开时输入框清空（不预填）；
- **回调接口（P1-F-01，重建须严格照此）**：这两个行级 Dialog 的 `onConfirm` 是**单个 `string` 位置参数**（`onConfirm(examType: string)` / `onConfirm(subject: string)`），**与整学员 BulkFillDialog 的对象签名不同**。点"确认填写"时的分支：输入 **trim 后非空 → 调 `onConfirm(trim 后的值)`**；输入 **trim 后为空 → 不调 `onConfirm`，改调 `onCancel()`**（走取消关闭路径，与点"取消"按钮等价——即"留空点确认"不是"仅静默不触发 onConfirm"，而是**必须触发 onCancel** 让弹窗按取消逻辑关闭）。Enter 键与点"确认填写"走同一 `handleConfirm` 分支。从遮罩关闭亦调 `onCancel()`。

### 8.8 导出栏（ExportBar）与下载行为

**阻断条件（三类阻止级，任一存在即全部导出按钮 disabled）**，统计口径为**跨全部学员所有记录行**：
1. `totalAmbiguous > 0`（转换失败）；
2. `totalEmptyName > 0`（学员姓名为空）；
3. `totalInvalidPhone > 0`（手机号**非空且**格式非法；为空不算）。

容器配色：阻断时红（`bg-status-fail-bg border-status-fail-border`）；无阻断但有警告时黄（`bg-status-warn-bg border-status-warn-border`）；正常 `bg-white/95 backdrop-blur-sm`。

**状态摘要文案（逐字，可多条同时显示）**：
- `存在 {N} 条转换失败，请修正后再导出`
- `存在 {N} 条学员姓名为空，请在"填写学员信息"步骤补填后再导出`
- `存在 {N} 条手机号格式错误，请在"填写学员信息"步骤修正后再导出`
- 无阻断时：`转换完成：共 {N} 个学员，{M} 条课程记录`；若有警告追加黄字后缀：`（手机号缺失 {a} 条，考试类型缺失 {b} 条，科目缺失 {c} 条）`——仅列出 >0 的项，以中文逗号 `，` 连接。

**按钮**：
- `全部下载 ZIP`（default + Archive 图标）：disabled = 阻断中 或 下载中 或 无学员；下载中文字变 `导出中…`。

**警告确认弹窗（MissingWarnDialog）**：无阻断但存在缺失（手机号/考试类型/科目任一缺失数 > 0）时，点击下载**不直接导出**，先弹 Dialog：
- 标题：`确认导出`（前置警告三角图标 `text-status-warn-badge`）；
- 正文（逐字）：`以下字段存在缺失，导出后需在学习计划系统手动补填：`；
- 明细（仅 >0 的项，逐字）：`· 手机号缺失 {N} 条`、`· 考试类型缺失 {N} 条`、`· 科目缺失 {N} 条`；
- 尾注（逐字）：`缺失字段不影响督学系统功能，仅影响学习计划系统的上传完整性。`；
- 按钮：`返回修正`（ghost，关闭且不下载）/ `确认导出`（default，关闭并执行下载）。

**单学员下载（StudentCard "下载本学员" → App.handleDownloadSingle）**：先对该学员记录跑 `validateExport`，未通过时以原生 `alert()` 提示（逐字）：
- 姓名空：`无法导出：学员姓名为空，请在"填写学员信息"区补填`
- 手机号非法：`无法导出：存在手机号格式错误，请在"填写学员信息"区修正`
- 其他（ambiguous 等）：`无法导出：{blockedError.message}`（如 `存在 {N} 条"转换失败"记录，无法导出`）；

通过则直接下载，**不弹 MissingWarnDialog**（警告确认仅覆盖 ExportBar 全部下载入口）。

**下载与文件命名**：详见 7.3。单学员 → `{sanitizeFileName(姓名)}.xlsx`；全部下载在学员数 = 1 时直接单文件下载不打 ZIP，≥2 时 JSZip 打包（DEFLATE level 6，ZIP 名固定 `课表导出.zip`，同名去重 `姓名(2).xlsx`…）；ZIP 失败降级逐个下载（间隔 400ms）。

### 8.9 重新上传

- **按钮位置**：Header 最右端（步骤条右侧），仅 `hasData` 时显示；`variant="outline" size="sm"` + RotateCcw 图标，文字 `重新上传`；顶栏样式 `bg-transparent border-white/50 text-white hover:bg-white/15`；
- **二次确认弹窗**（破坏性操作，点击按钮先弹 Dialog `max-w-sm`）：
  - 标题（逐字，前置 AlertTriangle 红色图标）：`重新上传将清空当前所有数据`；
  - 描述（逐字）：`已解析的课表、填写的学员信息和所有编辑内容将全部清除，此操作不可撤销。`；
  - 按钮：`取消`（outline）/ `确认重新上传`（destructive 红色）；
- 确认后 `handleReset`：状态回 `idle`、清空 `studentsData` / `failedFiles` / 话术分组快照，页面回初始占位态；
- **"去填写学员信息"返回入口**：区3 空姓名横幅内的 `去填写学员信息 →` 按钮（见 8.5.1），平滑滚动到区2 锚点 `#step2-student-info`（非破坏性，不清数据）。

### 8.10 交互语义绑定的最小 token 集

完整视觉规范（全部刻度、暗色模式、课程类型 12 组色值等）见 `../design/design.md`（含 `.dark` 全量覆盖）。下表仅列与交互状态直接绑定的最小集（明亮模式 HSL，`hsl(var(--x))` 经 `tailwind.config.ts` 映射为语义类名）：

| 语义 | CSS 变量 | 值（明亮） | 绑定交互 |
|------|----------|-----------|----------|
| 主色（品牌青） | `--primary` | `180 40% 42%`（≈#409595） | 主按钮、拖拽高亮边框、铅笔图标、focus ring（`--ring` 同值） |
| 破坏性红 | `--destructive` | `0 72% 51%` | 重新上传确认按钮、学员信息区姓名/手机号红框与错误提示 |
| 失败红-底/边/字/Badge | `--status-fail-bg/-border/-fg/-badge` | `0 86% 97%` / `0 65% 68%` / `0 60% 36%` / `0 65% 48%` | ambiguous 行红底、失败横幅、ExportBar 阻断态、失败 Badge |
| 警告黄-底/边/字/Badge | `--status-warn-bg/-border/-fg/-badge` | `45 100% 95%` / `38 85% 55%` / `30 75% 26%` / `38 85% 46%` | ExportBar 警告态、缺失提示文字、⚠ 空标记、缺失 Badge |
| 可编辑空值边框/字 | `--editable-border` / `--editable-fg` | `38 85% 55%` / `30 75% 26%` | 空值可编辑格琥珀黄边框与文字 |
| 可编辑 hover 底 | `--editable-hover-bg` | `180 18% 97%`（≈#f3f9f9） | 可编辑/默认单元格 hover |
| 选中行-底/边 | `--selected-row-bg/-border` | `180 42% 88%` / `180 40% 60%` | checkbox 选中行底色 |
| 置灰禁用-底/字/边 | `--disabled-bg/-fg/-border` | `180 8% 93%` / `180 6% 56%` / `180 8% 84%` | 列 12/13 置灰格 |
| 顶栏底 / 顶栏 chip 深字 | `--app-bar-bg` / `--app-bar-fg-strong` | `180 40% 42%` / `180 52% 24%` | Header 与步骤条 chip |
| 表头-底/字 | `--table-header-bg/-fg` | `180 10% 91%` / `220 8% 28%` | 结果表表头行 |
| 课程类型 6 组 badge | `--course-{video,live,replay,practice,practice_test,ambiguous}-badge`（各配 bg/border/fg） | 蓝 210 / 红 0 / 绿 133 / 紫 270 / 橙 25（浅底深字） / 灰 220 | 课程名称列前缀徽章、卡片统计行徽章 |

补充：`darkMode: ["class"]`；圆角基准 `--radius: 0.5rem`（另有 `rounded-xl = radius+4px` 用于卡片/表格容器）；阴影 `shadow-card`（`0 2px 6px rgba(19,31,35,0.04)`）/ `shadow-card-hover`；徽章字号档 `text-2xs`（11px/16px）；顶栏渐变 `bg-app-header`（当前 from/to 同值渲染为纯色品牌青）。

**类名 ↔ 变量映射说明（P2-4）**：8.2 步骤条 chip 的 Tailwind 类名 `text-app-bar-fg` 在 `tailwind.config.ts` 中映射到 CSS 变量 `--app-bar-fg-strong`（即 `"app-bar-fg": "hsl(var(--app-bar-fg-strong))"`）。故上表用变量名 `--app-bar-fg-strong`、组件用类名 `text-app-bar-fg`，二者指同一深青字色，不是两个值——重建时 chip 深字用类名 `text-app-bar-fg`。

**"12 组"与"6 组"辨析（P2-5）**：本文引用 `../design/design.md` 时提到"课程类型 **12 组**色值"，指的是 6 个 CourseType **各配一套明亮+暗色**（`.dark`）值 = 6×2 = 12 组（完整明暗两套在 design.md）；本节 token 表只列**明亮模式的 6 组 badge**（每组含 bg/border/fg 三个变量）。两处数字不矛盾：12 = 明暗两套下的 6 类，6 = 单套明亮下的 6 类。

### 8.11 错误兜底

顶层 `ErrorBoundary` 捕获渲染异常，展示红色错误卡：标题 `页面发生意外错误` + 错误 message（无则 `未知错误`）+ `重试` 按钮（重置边界重渲染），并 `console.error` 记录组件栈。

---

## 9. 非功能需求

- **单文件 HTML 交付**：`apps/converter` 用 `vite-plugin-singlefile ^2.0.2`（`viteSingleFile()` 插件）+ `cssCodeSplit: false` + `assetsInlineLimit: 100000000` + `rollupOptions.output.inlineDynamicImports: true`（不分块、资源全内联）；build 脚本 `tsc -b && vite build && node scripts/rename-output.mjs` 产出 `dist/横竖转换.html`；后置脚本把 `dist/index.html` 重命名为 `dist/横竖转换.html`、打印体积，**超过 3MB 直接 exit 1（构建失败）**；
- **体积 < 3MB**：e2e 断言 `dist/横竖转换.html` < 3,145,728 字节；**当前实际产物 ≈ 1,713,795 字节 ≈ 1.63 MB**，达标；
- **断网可用、无 CDN**：无外链字体/图片/CDN，依赖全部打进单文件；下载用 Blob + `<a download>`，无网络请求；`file://` 兼容依赖 8.3 的 `dataTransfer.files` 路径与文件夹拖拽降级；
- **纯前端无后端**：无服务端、无持久化后端；数据只在内存中（`studentsData`），刷新即丢；
- **技术栈约束**：
  - **读用 SheetJS（xlsx ^0.18.5），写用 ExcelJS（^4.4.0）**——原因：SheetJS 社区版写不出 `wrapText`；
  - `schedule-core` 是**纯 TS 领域包**：不 import React、不碰 DOM、不用 Node 专属 API（xlsx/ExcelJS 双端库除外）；`main: ./src/index.ts` 源码直出，无构建产物；
  - UI（apps/converter）**不得内联任何解析/识别/话术/校验规则**，全部经 `schedule-core` 公开 API；
  - **13 列定义单一来源**：只在 `vertical-schema.ts` 一处；
  - `jszip ^3.10.1`（converter 侧 ZIP 打包）；
- **入口**：`index.html`（`lang="zh-CN"`，`<title>横竖课表转换工具</title>`）→ `main.tsx`（React 18 `createRoot` + `StrictMode`）→ `App`；
- 技术栈：pnpm workspaces（`packages/schedule-core` + `apps/converter`）+ Vite + React 18 + TypeScript + Tailwind CSS + shadcn/ui + Vitest。

---

## 10. 验收标准与黄金样例

### 10.1 硬性验收项（架构铁律式，违反即错误）

1. **前 8 列一字不动**：导出前 8 列（学员姓名/学员群名称/授课时间/星期/时间段/课程名称/督学话术库/督学情况）的列序、列名、列数不可改；第 1 列必须是学员姓名；新增列只能从第 9 列追加；
2. **13 列定义单一来源**：只存在于 `vertical-schema.ts`，`SCHEMA_VERSION = "2.3.0"`，`COLUMN_COUNT === 13`；
3. **话术逐字**：S/M/X 系列所有模板文本逐字（含 XX/xx、APP/app、"哦~"半角波浪号、全角冒号、"课后30分钟后发送"多"后"字等）；
4. **ambiguous 阻止导出**：任一 ambiguous 记录存在即禁止导出，无绕过；姓名空、非空非法手机号同为阻止级；手机号/考试类型/科目缺失、科目未标准化仅警告放行；
5. **日期禁 Date 路径**：只走 `XLSX.SSF.parse_date_code` 手拼 `yyyy/mm/dd`；导出列 3 为该字符串（含前导零）；
6. **课程名称列 = cleanName**：剥离新格式前两个【】后的内容；新格式判定 = 连续双【】起头 + 白名单/特征关键词双重排除（不得按字面"第 1 个【】即考试类型"实现）；导出时去换行且 `wrapText != true`；
7. **读写分库**：读 SheetJS、写 ExcelJS；列宽写出修复（空 font 强制写 `<col>`）必须复刻；
8. **schedule-core 纯 TS 领域包**：不碰 React/DOM/Node 专属 API；UI 不内联任何规则；
9. **单文件交付**：产物 `横竖转换.html` < 3MB，断网可用，无 CDN。

### 10.2 黄金样例表（代表性"输入 → 13 列期望输出"，摘自快照）

以下 11 行覆盖新/旧格式、各类型话术、V6/V7 科目、practice_test 文案、live 无特殊模式等代表场景。完整基准以快照 JSON 为准（见 10.3）。

**来自基线一 `../v1/横版.xlsx`（旧格式），文件名 `测试学员-旧格式班级-13800138000.xlsx`** → 全 37 行 `studentName=测试学员`、`groupName=测试学员-旧格式班级-13800138000`、`phone=13800138000`、`examType=""`、`studyRecordId=docRecordId=""`：

| # | 输入单元格原文（含换行 `\n`） | 授课时间/星期/时间段 | 课程名称(列6，去`\n`) | 督学话术库(列7) | 督学情况(列8) | 科目(列11) |
|---|------------------------------|---------------------|------------------------|------------------|----------------|-------------|
| 0 | `【直播课程】【题型精析】-「学」\n-行测-言语理解-4` | 2026/07/25 星期六 9:00-11:30 | `【直播课程】【题型精析】-「学」-行测-言语理解-4` | 空（live 无特殊模式） | `课前30分钟发送、课后30分钟后发送` | `行测文-言语`（V6"言语理解"命中） |
| 1 | `小考-言语理解模块小考` | 2026/07/26 星期日 9:00-11:30 | 原文不变 | 空 | `课前30分钟发送-(刷题+小考话术)、课后30分钟发送` | `行测文-言语` |
| 7 | `小考-概括模块小考` | 2026/07/31 星期五 9:00-11:30 | 原文不变 | 空 | 同上 practice_test 文案 | **空**（V6 未命中 → missingSubject 警告） |
| 8 | `【直播课程】【题型精析】-「学」\n-申论-提出对策1` | 2026/08/01 星期六 9:00-11:30 | 去 `\n` 后原文 | 空 | live 文案 | `申论` |
| 31 | `【阶段模考】-「测」\n-强度检测卷①-行测` | 2026/08/23 星期日 9:00-11:30 | `【阶段模考】-「测」-强度检测卷①-行测` | 空 | practice_test 文案 | `行测`（V6 二字粗兜底） |
| 34 | `【直播课程】\n-模考卷①讲解-行测理` | 2026/08/23 星期日 19:00-21:30 | `【直播课程】-模考卷①讲解-行测理` | 空 | live 文案 | `行测`（"行测文-言语"不匹配"行测理"，落二字兜底） |

**来自基线二 `../v2/横版v2.xlsx`（新旧混存），文件名 `测试学员-新格式班级-18800188000.xlsx`** → 全 37 行 `phone=18800188000`；新格式仅 3 格（快照序 0/2/3），其余旧格式行与基线一同值：

| # | 输入单元格原文 | 格式判定 | 课程名称(列6) | 考试类型(列10) | 科目(列11) |
|---|----------------|----------|----------------|-----------------|-------------|
| 0 | `【国考】【行测文-言语1】【直播课程】【题型精析】-「学」\n-行测-言语理解-4` | **新格式**（连续双【】+"国考"不在白名单/无特征词） | `【直播课程】【题型精析】-「学」-行测-言语理解-4`（剥离前两个【】+ 去 `\n`） | `国考` | `行测文-言语`（**V7 归一化**：字面 `行测文-言语1` → 标准名） |
| 1 | `小考-言语理解模块小考` | 旧格式（同文件混存） | 原文 | 空 | `行测文-言语`（V6） |
| 3 | `【国考】【行测文-言语1】【直播课程】【题型精析】-「学」\n-行测-言语理解-1` | 新格式 | 剥离 + 去 `\n` | `国考` | `行测文-言语` |
| 31 | `【阶段模考】-「测」\n-强度检测卷①-行测` | **旧格式**（单【】起头，含"模考"特征词，不误判） | `【阶段模考】-「测」-强度检测卷①-行测` | **空** | `行测` |
| 32 | `【阶段模考】-「测」\n-强度检测卷①-申论` | 旧格式 | 去 `\n` 原文 | 空 | `申论` |

> 说明：两份快照全部 74 行 `script=""` 是**真实行为**——基线内所有行均为 live 无特殊模式或 practice_test 无跨类型覆盖，按规则督学话术库为空；`status` 由 S3 填充。

### 10.3 完整基准指引（重建后必须逐字段一致）

**输入基线**（数据文件，无法内嵌）：
- `../v1/横版.xlsx`（旧格式，37 行）
- `../v2/横版v2.xlsx`（新旧混存，37 行）

**期望输出全量快照**（各 37 行、共 74 行，逐字段比对；键名以快照 JSON 为准，如 `timeSlot`）：
- `../../packages/schedule-core/tests/e2e/snapshots/baseline-v1.snapshot.json`
- `../../packages/schedule-core/tests/e2e/snapshots/baseline-v2.snapshot.json`

**端到端管线**：fixture xlsx → `parseSchedule(buffer, fileName)`（含标记剥离/分类/话术）→ `extractPhone(groupName)` 回填列 9 → `buildWorkbook(records, "竖版课表")` → `workbookToBuffer` → 读回。学员姓名/群名由测试文件名派生（姓名=首段、群名=去扩展名全名）。

**导出规格断言基准（39 条，一次性验证）**：13 条列名 + 13 条列宽 + 4 条单元格属性（课程名称不折行 / **列 12 恒空**（学习记录ID，断言 ID `DAT-09-EMPTY`——其中"09"是断言编号非列号） / **列 13 恒空**（文档记录id，断言 ID `DAT-13-EMPTY`） / 列 3 日期格式 `/^\d{4}\/\d{2}\/\d{2}$/`）+ 9 条全局结构（列数 13、首列学员姓名、前 8 列整体有序、日期格式、不折行、列 12/13 恒空、可被 ExcelJS 读回、Sheet 名合法）。**列 9（学员手机号）正常写入 phone 值，不恒空。**

**校验分级样例**：全 ambiguous 输入 → `validateExport` `ok=false` + `BlockedByAmbiguousError`，清单含各条姓名/日期/时段；基线记录（无手机号提取前）→ `ok=true` + `missingPhone/missingExamType/missingSubject` 均 > 0，警告放行。
