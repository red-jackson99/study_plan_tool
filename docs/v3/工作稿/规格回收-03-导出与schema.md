# 规格回收-03：导出与 Schema（reverse-spec 工作稿）

> **事实基准 = 代码 + 测试**（HEAD `e6990f8`，559 个测试全绿，2026-07-21）。文档与代码不一致处一律以代码为准，差异登记在第二节。
>
> 覆盖范围：
> - 代码：`packages/schedule-core/src/vertical-schema.ts`、`exporter.ts`、`index.ts`、`apps/converter/src/lib/download.ts`（文件命名/打包在 UI 层实现）
> - 测试：`packages/schedule-core/tests/exporter.test.ts`（E1–E15）、`tests/e2e/e2e-pipeline.test.ts`、`tests/e2e/read-exported-xlsx.ts`、`tests/e2e/snapshots/baseline-v1.snapshot.json` / `baseline-v2.snapshot.json`、`apps/converter/src/__tests__/download.test.ts`
> - 比对文档：PRD 3.1/3.2/3.5、规则决策表 V3–V7/J15/J25/J27/第八节、技术方案 D1/D3/一、G3-导出规格比对基准、验收清单、需求优化 反馈5

---

## 一、行为规格（PRD 素材）

### 1. 13 列 Schema 全量（唯一来源：`vertical-schema.ts`）

**常量**：

- `SCHEMA_VERSION = "2.3.0"`（改列定义必须同步升版本号）
- `COLUMN_COUNT = COLUMNS.length`，必须为 13（文件尾部有编译期断言 `const _assertColumnCount: 13 = COLUMN_COUNT as 13`；`buildWorkbook` 内亦有同款断言）
- 辅助查询：`getColumnByField(field)`、`getColumnByIndex(index)`（1-based）

**架构铁律（文件头注释固化）**：13 列定义只存在于此文件一处；前 8 列一字不动（督学系统**按列位置**读取的硬契约）；第 1 列必须是学员姓名；新增列只能从第 9 列追加。

**`ColumnDef` 结构**：`index`（1-based 列序）/ `name`（表头列名）/ `width`（列宽，wch）/ `editable`（是否可编辑，false = UI 置灰）/ `field`（对应 `ScheduleRecord` 字段名）/ `note`（文档用途说明）。

**13 列逐列定义（照抄代码）**：

| 列 | 列名 | 宽 | editable | field | 取值来源与含义 / 可编辑性备注（note 原文要点） |
|----|------|----|----------|-------|-----------------------------------------------|
| 1 | 学员姓名 | 12 | false | `studentName` | 硬约束：必须是第 1 列；数据来源 = 文件名派生默认值 + Step2 可编辑；Step3 只读（反馈1/J21）；空则阻止导出 |
| 2 | 学员群名称 | 38 | false | `groupName` | 手机号提取的来源列；Step2 可编辑；Step3 只读（反馈1/J21） |
| 3 | 授课时间 | 13 | false | `date` | 日期格式 `yyyy/mm/dd`（字符串，D3 禁 Date 路径）；= 学习计划[学习日期]；解析派生，只读 |
| 4 | 星期 | 9 | false | `weekday` | 解析派生，只读（快照实测值形如"星期六"） |
| 5 | 时间段 | 15 | false | `timeslot` | 解析派生，只读（如 `9:00-11:30`） |
| 6 | 课程名称 | 50 | false | `courseName` | = 学习计划[课程内容]；剥离新格式前两个【】标记后的 `cleanName`；Step3 只读（反馈1/J21）；导出时另做去换行处理（见 §2） |
| 7 | 督学话术库 | 80 | **true** | `script` | S 系列话术生成结果（多数类型按 S4 规则为空） |
| 8 | 督学情况 | 38 | **true** | `status` | S3 文本（如"课前30分钟发送、课后30分钟后发送"） |
| 9 | 学员手机号 | 15 | false | `phone` | 自动从群名提取（V3）；Step2 可编辑；Step3 只读（反馈1/J21） |
| 10 | 考试类型 | 10 | **true** | `examType` | 新格式第 1 个【】提取（V1），可编辑 |
| 11 | 科目 | 20 | **true** | `subject` | 新格式第 2 个【】提取 + V7 归一化；空则 V6 关键词识别（详见规格回收-解析领域稿），可编辑 |
| 12 | 学习记录ID | 12 | false | `studyRecordId` | **导出时恒为空**，学习计划系统回填 |
| 13 | 文档记录id | 12 | false | `docRecordId` | **导出时恒为空**，学习计划系统回填（注意 **id 小写**，列 12 是 **ID 大写**，不得混用） |

> `editable=true` 的 4 列（7/8/10/11）恰等于 Step3「核对表格」可编辑列集合（J16/J21 收窄后口径）。Step2「填写学员信息」另可编辑列 1/2/9 的数据源（schema 的 `editable` 字段描述的是 Step3 表格语义，Step2 语义见各列 note）。

**列宽汇总（按列序，wch）**：12 / 38 / 13 / 9 / 15 / 50 / 80 / 38 / 15 / 10 / 20 / 12 / 12（e2e 侧 `EXPECTED_WIDTHS` 常量与之逐一相等，测试 COL-01~13-WIDTH 精确 `===` 比对）。

**双系统契约**：
- 督学系统：只读前 8 列，**按列位置**（不读列名、不读 Sheet 名）；
- 学习计划系统：按**列名**取需要的列（映射：学习记录ID←列12恒空、学员手机号←列9、学员姓名←列1、学习日期←列3、考试类型←列10、课程内容←列6、科目←列11、文档记录id←列13恒空；业务已确认"只用需要的列，忽略不需要的列"，PRD 3.2/R1）。

**schedule-core 公开导出面（`index.ts` 中导出相关部分）**：`SCHEMA_VERSION` / `COLUMNS` / `COLUMN_COUNT` / `getColumnByField` / `getColumnByIndex`（`export * from "./vertical-schema.js"`）、`buildWorkbook`、`workbookToBuffer`、`validateExport`、`BlockedByAmbiguousError`、`BlockedByEmptyNameError`、`BlockedByInvalidPhoneError`、类型 `MissingFieldStats` / `ValidationResult`。

### 2. ExcelJS 写出细节（`exporter.ts`，读写分库决策 D1：读 SheetJS、写 ExcelJS）

**`buildWorkbook(records: ScheduleRecord[], sheetName = "竖版课表"): ExcelJS.Workbook`**（纯逻辑，不写文件不碰 DOM，Node/浏览器双端可用）：

1. **Workbook 元数据**：`wb.creator = "课表转换工具"`，`wb.created = new Date()`；
2. **单 Sheet**：`addWorksheet(sheetName)`，默认名 `"竖版课表"`（J15 决议：督学系统不读 Sheet 名，学习计划系统要求未知留 M5 复核）。e2e C-09 约束 Sheet 名非空且 ≤ 31 字符；
3. **列宽 + 表头**：`ws.columns = COLUMNS.map(col => ({ header: col.name, key: col.field, width: col.width }))`；
4. **列宽写出修复（GAP-G3-01，代码注释固化）**：ExcelJS 4.x 内部 `DEFAULT_COLUMN_WIDTH = 9`，批量设置后宽度恰为 9 的列（列 4 星期）`isCustomWidth=false` → 序列化跳过 `<col>` → 读回 `width=undefined`。修复：对**所有列**设置空 `style.font = {}`（truthy，迫使 `isDefault=false` 强制写出 `<col customWidth="1" width="...">`），并再次赋 `excelCol.width = col.width`。空 font 不改变显示格式；
5. **表头样式**：第 1 行 `headerRow.font = { bold: true }` + `commit()`（测试 E5.1）；
6. **数据行填充**：每条记录构造 `rowValues`（key = field）：
   - `studyRecordId` / `docRecordId` **强制写空串**（即使 record 上有值也清空——测试 E3.1/E3.2 锁定）；
   - 其余列 `val != null ? String(val) : ""`（undefined/null 置空）；
   - **课程名称去折行**：写入前 `courseName.replace(/[\r\n]+/g, "").trim()`（横版单元格手动断行带入的 `\r`/`\n` 直接删除、不留空格，测试 E2.3 锁定 `"…「学」\n-行测…"` → `"…「学」-行测…"`）。清洗**只在导出层做**，不影响 classifier / generateScripts 所用的 `record.courseName`；
   - 课程名称单元格 `alignment = { wrapText: false, vertical: "top" }`（不折行；ExcelJS 把 `wrapText=false` 写盘再读回会**省略该 key 读回 undefined**，故一切断言口径为 `alignment?.wrapText !== true`，G3 C-05/COL-06-WRAP）；
   - 逐行 `row.commit()`；列 12/13 无特殊样式（置灰只是 UI 层行为，导出后是普通空单元格）；
7. **日期**：列 3 直接写入 `record.date` 的 `yyyy/mm/dd` **字符串**（含前导零，如 `2026/01/05`），不重走 Date 路径（D3）；G3 断言正则 `/^\d{4}\/\d{2}\/\d{2}$/`；
8. **空记录列表**：仍产出 1 个 Sheet、仅表头行（`rowCount === 1`，E12.1），可正常序列化（E10.2）；
9. `buildWorkbook` **不做阻止级校验**——契约上要求调用方先过 `validateExport()`（代码注释明示"调用方自行保证"）。

**`workbookToBuffer(wb): Promise<ArrayBuffer>`**：`wb.xlsx.writeBuffer()`；浏览器返回 ArrayBuffer 直接透传；Node 返回 Buffer（Uint8Array 子类）时做 `buf.buffer.slice(byteOffset, byteOffset+byteLength)` 拷切；其他类型抛 `"workbookToBuffer: 未知的 writeBuffer 返回类型"`。产物可被 ExcelJS 读回（E10.3、G3 C-08）。

**G3 规格断言基准（39 条，`read-exported-xlsx.ts` 的 `assertExportSpec` 一次性验证）**：13 条列名 + 13 条列宽 + 4 条单元格属性（COL-06-WRAP / DAT-09-EMPTY / DAT-13-EMPTY / DAT-03-DATE）+ 9 条全局结构（C-01 列数 13、C-02 首列学员姓名、C-03 前 8 列整体有序、C-04 日期格式、C-05 不折行、C-06/07 恒空、C-08 可读回、C-09 Sheet 名合法）。

### 3. 校验分级完整清单（`validateExport(records): ValidationResult`）

**阻止级三类，按固定优先级顺序检查、命中即返回（一次只返回一类）**：

| 序 | 条件（代码精确语义） | 抛出/返回错误 | message 原文 | 附带清单字段 |
|----|---------------------|--------------|--------------|--------------|
| 1 | 存在 `r.ambiguous === true` | `BlockedByAmbiguousError` | `存在 {n} 条"转换失败"记录，无法导出` | `ambiguousRecords: ScheduleRecord[]`（全部 ambiguous 记录） |
| 2 | 存在 `!r.studentName \|\| r.studentName.trim() === ""`（纯空格也算空，E14.3） | `BlockedByEmptyNameError` | `存在 {n} 条学员姓名为空的记录，无法导出` | `emptyNameRecords: ScheduleRecord[]`（M4b C1/I9） |
| 3 | 存在 `r.phone && r.phone.trim() !== "" && !isValidPhone(r.phone)`（**非空且格式非法**；`isValidPhone = /^1[3-9]\d{9}$/.test(value.trim())`，锚定全串） | `BlockedByInvalidPhoneError` | `存在 {n} 条手机号格式错误的记录，无法导出` | `invalidPhoneRecords: ScheduleRecord[]`（V5/M4c） |

- 优先级测试锁定：ambiguous > 空姓名 > 非法手机号（E14.5、E15.6、E15.7）；
- 阻止时返回 `{ ok: false, blockedError }`，**`missingStats` 不存在**（E6.4/E14.8/E15.9）；
- 三个错误类均 `extends Error`，`name` 分别为 `"BlockedByAmbiguousError"` / `"BlockedByEmptyNameError"` / `"BlockedByInvalidPhoneError"`。

**警告级（放行），全部通过时统计 `MissingFieldStats`**：

| 统计字段 | 计数条件 | 说明 |
|----------|----------|------|
| `missingPhone` | `!r.phone` | 手机号缺失（空串）。注意：`phone = " "`（纯空白）既不进非法阻断（trim 后为空）也不计缺失（`!r.phone` 为 false）——E15.5 测试锁定此边界 |
| `missingExamType` | `!r.examType` | 考试类型缺失 |
| `missingSubject` | `!r.subject` | 科目缺失（V6 未命中留空，J25：警告放行不阻止） |
| `unstandardizedSubject` | `r.subjectUnstandardized === true` | **V7 科目未标准化**：新格式字面科目非空但无法归一化到 `STANDARD_SUBJECTS`（33 项），保留字面原文 + 警告放行 |
| `hasWarning` | 上述任一 > 0 | |

- 全部通过且无缺失：`{ ok: true, missingStats: { …全 0, hasWarning: false } }`（E8.1）；
- 空记录列表：`ok=true, hasWarning=false`（E8.2/E14.7）；
- **无校验项**：学习记录ID / 文档记录id（恒为空，不参与校验）。

**UI 层落地（`App.tsx` + `ExportBar.tsx`，与 core 规则一致但独立汇总）**：`App.validationSummary` 用与 core 相同的判定逐条汇总跨学员的 `totalAmbiguous / totalEmptyName / invalidPhone / missingPhone / missingExamType / missingSubject`；ExportBar 任一阻止级 > 0 时红底 + 全部导出按钮 `disabled`（**三类可同时展示**，与 core 单类返回互补）；仅警告时黄底 + 弹 `MissingWarnDialog`（列出三类缺失计数）确认后继续。单学员下载入口 `handleDownloadSingle` 会再调 `validateExport` 兜底；"全部下载 ZIP" `handleDownloadAll` 不再调（依赖按钮 disabled 门禁，见三-2）。

### 4. 文件命名与打包（UI 层 `apps/converter/src/lib/download.ts`，反馈5 / J27 / 决策表八 F1–F4）

**`sanitizeFileName(name): string`（代码实际实现）**：

```ts
return name.replace(/[\\/:*?"<>|]/g, "_").trim();
```

- 9 个 Windows 非法字符 `\ / : * ? " < > |` → 逐个替换为 `_`（`张<三>` → `张_三_`）；然后 trim 首尾空白；
- 空串 → 空串、纯空格 → 空串（download.test.ts 锁定）；连字符 `-` 等合法字符保留；
- **注意**：决策表八 F2 中的"控制字符 → `_`、去首尾点号、净化后为空退化 `未命名.xlsx`"三条**代码未实现**（差异 2）。F4（超长不截断）与代码一致（无截断逻辑）。

**单学员下载 `downloadStudent(studentName, records)`**：`buildWorkbook(records)`（默认 Sheet 名"竖版课表"）→ `workbookToBuffer` → 文件名 `` `${sanitizeFileName(studentName)}.xlsx` ``（**无"-竖版课表"后缀**，J27/F1）→ Blob（MIME `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`）→ 临时 `<a download>` 点击触发下载 → `URL.revokeObjectURL`。净化只作用于文件名，不改导出内容列 1。

**多学员 ZIP `downloadAllZip(students, zipName = "课表导出.zip")`**：

1. `students.length === 0` → 直接 return；
2. `students.length === 1` → **不打 ZIP**，直接走 `downloadStudent`（代码行为，文档未写，差异 6d）；
3. 否则 JSZip 打包：逐学员 `buildWorkbook → workbookToBuffer → zip.file(filename, buffer)`；
   - **同名去重（F3）**：`Map<净化后姓名, 计数>`，首份 `base.xlsx`，第 n 份（n≥2）`base(n).xlsx`（`count === 0 ? base.xlsx : base(count+1).xlsx`）；去重键 = 净化后文件名主体，大小写敏感；
   - `zip.generateAsync({ type: "arraybuffer", compression: "DEFLATE", compressionOptions: { level: 6 } })` → Blob（`application/zip`）→ `<a download>` 触发；ZIP 包名固定默认 `课表导出.zip`（F1：业务未要求改）；
4. **降级策略**：JSZip 任一环节抛错（内存不足/浏览器限制等）→ `console.warn` 后降级为**逐个 `downloadStudent`，相邻间隔 400ms**（浏览器连续下载限制）。

依赖：`jszip ^3.10.1`（converter dependencies）。download.ts 只封装下载副作用，不含任何解析/识别/话术/校验逻辑（分层铁律）。

### 5. 黄金样例（输入基线 → 期望 13 列输出）

**完整基准以 `packages/schedule-core/tests/e2e/snapshots/baseline-v1.snapshot.json` 与 `baseline-v2.snapshot.json` 为准（各 37 条全量，逐字段快照比对；更新须显式 `VITEST_UPDATE_SNAPSHOTS=1`）。**

管线（e2e `runPipeline`）：fixture xlsx → `parseSchedule(buffer, fileName)`（含标记剥离/分类/话术）→ `extractPhone(groupName)` 回填列 9 → `buildWorkbook(records, "竖版课表")` → `workbookToBuffer` → 读回。学员姓名/群名由测试文件名派生（姓名=首段、群名=去扩展名全名）。

**基线一 `docs/v1/横版.xlsx`（旧格式），文件名 `测试学员-旧格式班级-13800138000.xlsx`** → 全 37 行：`studentName=测试学员`、`groupName=测试学员-旧格式班级-13800138000`、`phone=13800138000`、`examType=""`（旧格式无标记）、`studyRecordId=docRecordId=""`。代表行（快照序 0 起）：

| # | 输入单元格原文（含换行 `\n`） | 授课时间/星期/时段 | 课程名称（列 6，去 `\n`） | 督学话术库（列 7） | 督学情况（列 8） | 科目（列 11） |
|---|------------------------------|---------------------|---------------------------|--------------------|------------------|----------------|
| 0 | `【直播课程】【题型精析】-「学」\n-行测-言语理解-4` | 2026/07/25 星期六 9:00-11:30 | `【直播课程】【题型精析】-「学」-行测-言语理解-4` | 空（live 无特殊模式，S4） | `课前30分钟发送、课后30分钟后发送` | `行测文-言语`（V6"言语理解"命中） |
| 1 | `小考-言语理解模块小考` | 2026/07/26 星期日 9:00-11:30 | 原文不变 | 空 | `课前30分钟发送-(刷题+小考话术)、课后30分钟发送` | `行测文-言语` |
| 7 | `小考-概括模块小考` | 2026/07/31 星期五 9:00-11:30 | 原文不变 | 空 | 同上 practice_test 文案 | **空**（V6 未命中 → missingSubject 警告） |
| 8 | `【直播课程】【题型精析】-「学」\n-申论-提出对策1` | 2026/08/01 星期六 9:00-11:30 | 去 `\n` 后原文 | 空 | live 文案 | `申论` |
| 31 | `【阶段模考】-「测」\n-强度检测卷①-行测` | 2026/08/23 星期日 9:00-11:30 | `【阶段模考】-「测」-强度检测卷①-行测` | 空 | practice_test 文案 | `行测`（V6 二字粗兜底） |
| 34 | `【直播课程】\n-模考卷①讲解-行测理` | 2026/08/23 星期日 19:00-21:30 | `【直播课程】-模考卷①讲解-行测理` | 空 | live 文案 | `行测`（"行测文-言语"不匹配"行测理"，落二字兜底） |

**基线二 `docs/v2/横版v2.xlsx`（新旧混存），文件名 `测试学员-新格式班级-18800188000.xlsx`** → 全 37 行 `phone=18800188000`；新格式仅 3 格（快照序 0/2/3），其余旧格式行与基线一同值：

| # | 输入单元格原文 | 格式判定 | 课程名称（列 6） | 考试类型（列 10） | 科目（列 11） |
|---|----------------|----------|------------------|--------------------|----------------|
| 0 | `【国考】【行测文-言语1】【直播课程】【题型精析】-「学」\n-行测-言语理解-4` | **新格式**（连续双【】+"国考"不在白名单/无特征词） | `【直播课程】【题型精析】-「学」-行测-言语理解-4`（剥离前两个【】+ 去 `\n`） | `国考` | `行测文-言语`（**V7 归一化**：字面`行测文-言语1`→标准名） |
| 1 | `小考-言语理解模块小考` | 旧格式（同文件混存） | 原文 | 空 | `行测文-言语`（V6） |
| 3 | `【国考】【行测文-言语1】【直播课程】【题型精析】-「学」\n-行测-言语理解-1` | 新格式 | 剥离+去 `\n` | `国考` | `行测文-言语` |
| 31 | `【阶段模考】-「测」\n-强度检测卷①-行测` | **旧格式**（单【】起头，含"模考"特征词，不误判） | `【阶段模考】-「测」-强度检测卷①-行测` | **空** | `行测` |
| 32 | `【阶段模考】-「测」\n-强度检测卷①-申论` | 旧格式 | 去 `\n` 原文 | 空 | `申论` |

> 说明：两份快照全部 74 行 `script=""` 是**真实行为**而非缺步骤——基线内所有行均为 live 无特殊模式或 practice_test 无跨类型覆盖，按 S4 规则督学话术库为空；`status` 由 S3 填充。`parseSchedule` 内部已调用 `generateScripts`。

**校验分级样例（合成 fixture）**：`synthetic-04-ambiguous.xlsx`（5 条全 ambiguous）→ `validateExport` ok=false + `BlockedByAmbiguousError`，清单 5 条各含姓名/日期/时段（VAL-01/02）。基线一记录（无手机号提取前）→ ok=true + missingPhone/missingExamType/missingSubject 均 > 0，警告放行（VAL-03~06）。

### 6. 非功能约束在代码/构建里的体现

- **单文件构建**：`apps/converter/vite.config.ts` 使用 `vite-plugin-singlefile ^2.0.2`（`viteSingleFile()` 插件）+ `cssCodeSplit: false` + `assetsInlineLimit: 100000000` + `rollupOptions.output.inlineDynamicImports: true`；build 脚本 `tsc -b && vite build && node scripts/rename-output.mjs` 产出 `dist/横竖转换.html`；
- **体积 < 3MB（SP1）**：e2e `SP1-01` 断言 `dist/横竖转换.html` < 3,145,728 字节（产物不存在时跳过并打印 M3 复验值 1065KB）。**当前实际产物：1,713,795 字节 ≈ 1.63 MB**（2026-07-21 本地实测），达标；
- **依赖版本**：schedule-core dependencies `exceljs ^4.4.0`（写）+ `xlsx ^0.18.5`（读，D1 读写分库）；converter `jszip ^3.10.1`；schedule-core 纯 TS（`main: ./src/index.ts` 源码直出，无构建产物）；
- **SP1 结论（exporter.ts 头注释固化）**：ExcelJS 4.x 在 vite-plugin-singlefile 下正常工作，wrapText/列宽/日期格式均正确写出。

---

## 二、差异清单（文档 vs 代码，以代码为准）

| # | 文档位置 | 文档说法 | 代码实际 | 建议采用 |
|---|----------|----------|----------|----------|
| 1 | PRD 3.2（科目行）、3.3（V6/V7 小节）、3.5（科目缺失行）、六-8；需求优化.md「决议落盘清单」反馈3 行 | V6/V7 关键词识别/归一化 **🟡 暂缓、未落地、代码已回退**；当前科目=字面原文 | **V6/V7 已落地生效**（commit `444fdd3` 实现，`535ec1e` 快照更新 559 绿，`e6990f8` 仅回填了规则决策表与反馈3 文档）：`SUBJECT_KEYWORD_MAP` 45 条生效、parser 三段式（字面→V7 归一化 / 空→V6 识别 / 未命中留空）、`validateExport` 新增 `unstandardizedSubject` 警告统计、双基线快照含 V6/V7 结果 | **以代码与规则决策表九为准**；PRD 3.2/3.3/3.5/六-8 与需求优化.md 落盘清单需同步为"已落地" |
| 2 | 规则决策表八 F2（= PRD 3.5 附注、需求优化.md 反馈5 决议） | 净化含三条附加规则：① ASCII 控制字符（`\x00-\x1F`）→ `_`；② 去首尾**点号**；③ 净化后为空 → 退化 `未命名.xlsx` | `sanitizeFileName` 仅 `replace(/[\\/:*?"<>|]/g,"_").trim()`：不处理控制字符、不去点号、空串返回空串（download.test.ts 明确锁定"仅空格净化后返回空串"） | 二选一：补代码实现 F2 全量，或修订 F2 为现状。风险低（姓名为空/纯空格已被 V4 阻止导出兜底，控制字符姓名极罕见），但 F2③"双保险"目前不存在 |
| 3 | PRD 3.5 校验表"学员群名称为空 → 警告，导出前弹缺失统计"；决策表 V4 同 | 群名空列入警告级 | `validateExport` **不统计群名空**（`MissingFieldStats` 无相关字段）；`App.validationSummary` 亦不统计；导出前无任何群名空提示 | 文档有、代码无。要么补统计，要么从 PRD 3.5/V4 删除该行（群名空的实际后果——手机号无源——已由 missingPhone 间接覆盖） |
| 4 | PRD 3.5 注"阻止级……任一存在即禁止导出并给出对应清单；**多类可同时提示**" | 多类同时提示 | 核心 API `validateExport` 按 ambiguous > 空姓名 > 非法手机号優先级**一次只返回一类** blockedError；"多类同时提示"仅在 UI 层实现（ExportBar 独立汇总三类同时展示红条） | 规格应写清两层行为：core 单类短路返回（含优先级顺序），UI 聚合展示 |
| 5 | G3-导出规格比对基准.md 头部 | 依据 `vertical-schema.ts`（SCHEMA_VERSION **2.0.0**） | 代码 `SCHEMA_VERSION = "2.3.0"`（列序调整后升版） | 更新 G3 文档版本号引用 |
| 6 | G3-导出规格比对基准.md 第四节 VAL-01~07 | `validateExport()` 返回 `{ blocked: true, ambiguousList }` / `{ blocked: false, warnings: [{type:"phone"}…] }`；且只覆盖 ambiguous 一类阻止 | 实际返回 `{ ok, blockedError?, missingStats? }` 结构（字段名不同）；阻止级已扩至三类（空姓名 M4b、非法手机号 M4c），G3 文档未回填 | G3 文档为实现前拟稿，按实际 API 与三类阻止级重写第四节 |
| 7 | （代码有、文档没写）exporter.ts | — | **GAP-G3-01 列宽修复**：对全部列注入空 `style.font = {}` 以规避 ExcelJS 4.x「宽度=9 的列不写 `<col>`」缺陷（列 4 宽恰为 9） | PRD/技术方案 D1 补一句实现注记，重建时必须复刻，否则列 4 读回宽度为 undefined |
| 8 | （代码有、文档没写）exporter.ts | PRD/G3 只写 `wrapText=false` | 课程名称单元格 alignment 还含 `vertical: "top"`；Workbook 元数据 `creator="课表转换工具"`、`created=new Date()` | 收录为实现细节（快照/比对不涉及，属低风险） |
| 9 | （代码有、文档没写）download.ts | 文档只写"单学员下载 / ZIP 打包 / 降级"三路径 | `downloadAllZip` 在 `students.length===1` 时**跳过 ZIP 直接单文件下载**；ZIP 压缩参数 DEFLATE level 6；降级间隔 400ms（技术方案数据流一句带过，PRD 无） | 收录进 PRD 导出章节 |
| 10 | PRD 3.5 警告行（当前口径） | 警告仅三类：手机号/考试类型/科目缺失（"科目未标准化"标注为 V6/V7 落地后才有） | `validateExport` 已有第四类警告 `unstandardizedSubject`（V7 归一化失败保留原文 + 警告） | 随差异 1 一并把"科目未标准化"写入现行警告清单 |
| 11 | 规则决策表九「config.ts 落地契约」代码示例内注释 | 示例块内仍写"🟡 暂缓、未落地、代码已回退" | 同节标题/正文已是"✅ 已落地"；config.ts 实际已含 45 条 `SUBJECT_KEYWORD_MAP`（运行时按长度降序稳定排序） | 决策表九示例注释残留，清理 |

## 三、疑似问题（只登记，不修）

| # | 问题 | 位置 | 影响与说明 |
|---|------|------|------------|
| Q1 | **V7"科目未标准化"警告未在 UI 呈现**：`validateExport` 统计 `unstandardizedSubject`，但 `App.validationSummary` 不计算、`ExportBar`/`MissingWarnDialog` 的 props 均无此项——用户在导出前看不到"科目未标准化 n 条"提示，仅 core 层有数据 | `apps/converter/src/App.tsx` validationSummary、`components/ExportBar.tsx`、`MissingWarnDialog` | 警告静默丢失；与 PRD 3.5〔V6/V7 落地后…"科目未标准化"提示〕的预期不符（V6/V7 已落地） |
| Q2 | **"全部下载 ZIP"路径无 API 层校验兜底**：`handleDownloadAll` 不调 `validateExport`，仅靠 ExportBar 按钮 `disabled` 拦截阻止级（`handleDownloadSingle` 则有双重校验）。当前无旁路，但 `downloadAllZip`/`buildWorkbook` 契约上均不自校验，未来新增调用入口即成漏洞。需求优化.md（612 行）亦提出"需要验证确实无旁路" | `apps/converter/src/App.tsx` handleDownloadAll、`lib/download.ts` | 防御深度不足，重建时建议在 downloadAllZip 入口统一加 validateExport |
| Q3 | `sanitizeFileName` 与决策表 F2 差三条（控制字符/首尾点号/`未命名` 兜底，见差异 2）：Windows 下姓名如"张三."会被 OS 去尾点，可能与 ZIP 去重键（含点）不一致；控制字符姓名会产生非法下载名 | `apps/converter/src/lib/download.ts` | 低概率、低危；F2③ 场景（净化后为空）已被姓名空阻止导出实质兜底 |
| Q4 | `phone = " "`（纯空白）逃逸统计：既不触发非法阻断（trim 后为空）也不计 missingPhone（`!r.phone` 为 false）——warning 少计一条。测试 E15.5 注释自知并锁定现状 | `packages/schedule-core/src/exporter.ts` 第四步统计 | Step2 输入框正常使用下难出现；若判定统一为 `!r.phone?.trim()` 更严谨 |
| Q5 | `buildWorkbook` 不重复阻止级校验，注释仅约定"调用方自行保证"——API 层面 ambiguous 记录可被直接导出（铁律 7 依赖调用方自律） | `packages/schedule-core/src/exporter.ts` | 与 Q2 同根；可考虑 buildWorkbook 内断言无 ambiguous |
| Q6 | exporter.test.ts 两处陈旧注释："E3 列 9/13 恒为空"段落标题（实为列 12/13）；`makeRecord` 默认 `subject: "行测文-言语1"` 为归一化前字面值风格 | `packages/schedule-core/tests/exporter.test.ts`（150 行注释区） | 纯注释噪音，不影响断言 |
| Q7 | 文档三处对 V6/V7 状态互相矛盾（PRD=暂缓、决策表=已落地、需求优化落盘清单=暂缓），同一 HEAD 下并存；决策表九示例块内又残留"暂缓"注释（差异 1/11） | `docs/v2/` 多文件 | 重写 v3 PRD 时以代码为唯一口径收敛，避免继承矛盾 |

---

*编写：reverse-spec「导出与 schema」领域稿（2026-07-21，基于 HEAD e6990f8）。本稿只作 v3 PRD 素材，不回改 v2 文档与代码。*
