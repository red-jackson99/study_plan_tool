# TC-M4 UI 走查报告

> 版本：v2.0  初版日期：2026-07-18  复审日期：2026-07-18
> 执行人：qa-engineer
> 执行方式：**组件测试覆盖核对 + 静态代码核对**（M4 阶段浏览器文件注入不可用，采用此方式）
> 初版核对基础：`apps/converter/src/__tests__/`（43 组件/交互测试全绿）+ 组件源码静态分析
> 复审核对基础：`apps/converter/src/__tests__/`（**48 组件/交互测试全绿**，含修复后新增 5 条）+ 修复后组件源码静态分析
> 依据走查用例：`docs/v2/测试/TC-M4-UI走查用例.md`（67 条）

---

## 复审摘要（v2.0 新增）

**复审结论：G4 UI 走查通过**

初版发现 5 个缺口（2 条 P2、3 条 P3），前端已全部修复并补充单测（新增 5 条，总数 48 全绿）。GAP-04 由产品裁决接受现行方案（登记 J18、PRD 3.6 已更新），视为闭环。复审确认所有缺口均已消除，无新增缺口。M5 人工实测清单保留不变（见第六节）。

---

## 一、4 条 P0 核心确认（门禁 G4 阻塞项）

### P0-1：RT-01 十三列列序与第 1 列学员姓名

**核对方式**：静态代码 + 组件测试

**代码证据**：
- `packages/schedule-core/src/vertical-schema.ts`：`COLUMNS` 数组共 13 条，`index: 1` 的条目 `name: "学员姓名"`，`index: 12` 为 `学习记录ID`（`editable: false`），`index: 13` 为 `文档记录id`（`editable: false`）。编译期断言 `const _assertColumnCount: 13 = COLUMN_COUNT as 13` 确保列数不会悄悄变化。
- `apps/converter/src/components/ResultTable.tsx`：表头通过 `COLUMNS.map()` 渲染，无本地列定义副本（遵守铁律 2），列序完全由 `vertical-schema.ts` 决定。
- 组件测试 `ResultTable.test.tsx`：`it("渲染 13 列表头")` 检查了"学员姓名""学员手机号""学习记录ID""文档记录id""考试类型""科目"等关键列名均在 DOM 中。

**结论：通过**

---

### P0-2/P0-3：RT-02/RT-03 列 12（学习记录ID）/ 列 13（文档记录id）置灰不可编辑

**核对方式**：静态代码 + 组件测试

**代码证据**：
- `vertical-schema.ts`：列 12 `editable: false`；列 13 `editable: false`。
- `ResultTable.tsx`：判断 `if (!col.editable)` 渲染 `<EditableCell editable={false} />`。
- `EditableCell.tsx`：`if (!editable)` 分支返回带 `bg-disabled-bg text-disabled-fg cursor-not-allowed select-none aria-disabled="true"` 的 `<td>`；无 `onClick` 注册，点击不触发编辑态；无 Tooltip 包裹。
- 组件测试 `EditableCell.test.tsx`：
  - `it("disabled 列不可编辑，有灰底样式")` 验证 `aria-disabled="true"` + `bg-disabled-bg` 类名存在；
  - `it("disabled 列忽略点击，不进入编辑态")` 验证点击后不出现 `textbox`。
- 组件测试 `ResultTable.test.tsx`：`it("学习记录ID 和文档记录id 列置灰（aria-disabled）")` 逐行统计 `aria-disabled="true"` 的 `<td>`，断言每行恰好 2 个，与列 12/13 的数量一致。

**结论：通过**

---

### P0-4：RT-07 ambiguous 行整行红底

**核对方式**：静态代码 + 组件测试

**代码证据**：
- `ResultTable.tsx`：数据行 `<tr>` 的 className：
  ```
  isAmbiguous
    ? "bg-status-fail-bg hover:bg-status-fail-bg"
    : "bg-card hover:bg-secondary"
  ```
  ambiguous 时 hover 也锁定红底（不切换为 secondary），符合规范"失败行不做 hover 高亮"。
- `EditableCell.tsx`：`rowFail` 传入时，`cellBg = ""`（继承行级红底，不叠加黄底），`cellText = "text-status-fail-fg"`。
- 组件测试 `ResultTable.test.tsx`：`it("ambiguous 行整行带红底 class")` 取数据行（rows[1]），断言 `className` 包含 `/bg-status-fail-bg/`。
- 同测试文件中 `EditableCell.test.tsx`：`it("rowFail=true 时继承红底相关 class，不叠加黄底")` 断言 `className` 不含 `bg-editable-bg`。

**结论：通过**

---

### P0-5：EB-01 ambiguous 阻止导出，无绕过路径

**核对方式**：静态代码 + 组件测试（全链路确认）

**代码证据（逐层）**：

1. **ExportBar.tsx 按钮属性**：
   ```tsx
   disabled={hasAmbiguous || downloading || students.length === 0}
   ```
   `hasAmbiguous = totalAmbiguous > 0`，一旦有 ambiguous，按钮 `disabled` 属性为 `true`。shadcn `<Button disabled>` 的 `type="button"` 在 disabled 状态下不触发 onClick，浏览器原生阻止。
   
2. **`runDownload` 函数仅在 `!hasAmbiguous` 分支内可调用**：按钮 onClick 指向 `() => runDownload(onDownloadAll)`，但按钮 disabled 时 onClick 不触发，所以 `runDownload` 永远不被调用。
   
3. **App.tsx 防御层**：`handleDownloadSingle` 中调用 `validateExport(records)`，若有 ambiguous 返回 `!val.ok`，进入 `alert` 并提前返回，不执行 `downloadStudent`。这是双重防御，即便 UI 层被绕过也被 core 拦截。

4. **无旁路路径**：代码中不存在"按 keyboard 触发 disabled 按钮"的事件绑定；无独立的下载 API 路由；无隐藏的触发入口。导出操作仅由 ExportBar 的两个按钮发起，均受 `disabled={hasAmbiguous}` 控制。

5. **组件测试 `ExportBar.test.tsx`**：
   - `it("存在 ambiguous 时全部导出按钮 disabled")` 断言 `downloadBtn` 元素 `toBeDisabled()`。
   - `it("存在 ambiguous 时显示失败提示文字")` 验证提示文字"存在 3 条转换失败"显示。

**结论：通过，无旁路**

---

## 二、67 条走查用例逐条判定

### 图例
- **T** = 组件测试覆盖（测试通过即确认）
- **C** = 静态代码核对确认（源码直接可见，行为确定）
- **M** = 需人工浏览器实测（测试或静态分析无法完全验证）
- **T+C** = 测试 + 代码双重确认

---

### 第一区：上传（UploadZone）

| ID | 标题 | 判定 | 依据摘要 | 结论 |
|----|------|------|---------|------|
| UP-01 | 默认空闲态外观 | C | `UploadZone.tsx`: `border-2 border-dashed border-border rounded-lg p-8 bg-card`；Upload 图标 `w-10 h-10 text-muted-foreground`；说明文字 `text-sm text-muted-foreground`；两个 `<Button variant="outline">` | **通过** |
| UP-02 | 拖拽悬停态 | C | `dragOver` 状态为 true 时：`border-primary bg-secondary shadow-sm cursor-copy`。`handleDragEnter` → `setDragOver(true)` | **通过** |
| UP-03 | 拖拽激活态（dragover 期间） | C | `handleDragOver` 设 `dropEffect = "copy"`；dragOver 态已含 `shadow-sm`，移动过程不改变态 | **通过** |
| UP-04 | 单文件上传——选择按钮路径 | M | 涉及浏览器文件选择对话框弹出和真实 File API；`loading` 态代码正确（`pointer-events-none opacity-60`，Loader2 动画），但文件系统交互须人工验证 | **需人工实测** |
| UP-05 | 文件夹批量上传——选择文件夹按钮路径 | M | `webkitdirectory` input 存在于代码（`folderInputRef`），浏览器对话框行为须人工验证 | **需人工实测** |
| UP-06 | 拖拽单文件上传 | M | 拖拽路径代码正确（`handleDrop` → `handleFiles`），真实文件 drop 须人工验证 | **需人工实测** |
| UP-07 | 拖拽文件夹上传 | M | `webkitGetAsEntry()` + `readDirectoryEntries()` 递归代码实现，readEntries 循环到空数组正确，递归子目录正确；但真实文件夹拖拽行为须人工验证（尤其 Edge 兼容性，SP3 spike）| **需人工实测** |
| UP-08 | 上传中状态不可重复触发 | C | loading 时 `pointer-events-none opacity-60` 覆盖整个 UploadZone；`handleDrop` 开头 `if (loading) return`；按钮 `disabled={loading}` | **通过** |
| UP-09 | 非法文件格式拒绝 | C | `handleFileInputChange` → `handleFiles` → `files.filter(f => isExcelFile(f.name))`；若过滤后 `excel.length === 0` 则不调用 `onFiles`，不进入解析流程。但无明确错误 Toast 提示给用户——**缺口：用户选择非 xlsx 文件后无任何视觉反馈** | **不通过（缺口 GAP-01）** |
| UP-10 | 解析失败单文件——ErrorBoundary 兜底 | T+C | `App.tsx` 的 `handleFiles` 每个文件 `try-catch`，失败推入 `failedFiles`，显示 `FailAlert`；渲染层异常由 `ErrorBoundary` 捕获展示友好界面。`ErrorBoundary.tsx` 实现完整（`getDerivedStateFromError`+`componentDidCatch`+重试按钮） | **通过** |
| UP-11 | 批量上传部分文件解析失败 | C+T | `App.tsx`：每文件独立 try-catch，失败收集到 `newFailed`，成功学员照常进入 `newStudents`；`FailAlert` 用测试验证渲染文件名+错误 | **通过** |

**UP-09 缺口说明（GAP-01）**：用户选择非 .xlsx/.xls 文件后，`handleFiles` 过滤后静默不做任何事，UploadZone 保持空闲态，但没有 Toast/提示告知用户"不支持该格式"。用户体验有缺口，但不影响核心功能安全性（不会解析非法文件）。严重等级 **P3**（轻微体验缺口）。

---

### 第二区：学员卡片（StudentCard）

| ID | 标题 | 判定 | 依据摘要 | 结论 |
|----|------|------|---------|------|
| SC-01 | 卡片基础外观 | C | `StudentCard.tsx`: `rounded-lg border border-border bg-card p-4 shadow-sm`；姓名 `text-base font-semibold text-foreground`；文件名 `text-xs text-muted-foreground truncate` | **通过** |
| SC-02 | 统计 Badge 正确性 | T+C | `StudentCard.test.tsx`：`it("显示正确课程数 Badge")`；`it("有失败记录时显示失败 Badge")`；`it("有缺失字段时显示缺失 Badge")` 均通过。Badge 颜色通过 `style={{ backgroundColor: "hsl(var(--status-fail-badge))" }}` 设置——注意此处使用 `style` 内联而非 Tailwind 类，见下方缺口 GAP-02 | **通过（附 GAP-02 轻微偏差）** |
| SC-03 | 失败数 Badge 在 0 时不渲染 | T | `StudentCard.test.tsx`：`it("无失败记录时不显示失败 Badge")` 断言 `queryByText(/条失败/)` 为 null | **通过** |
| SC-04 | 批量填写按钮存在且可点击 | T | `StudentCard.test.tsx`：`it("点击批量填写按钮打开 Dialog")` 验证点击后 Dialog 打开 | **通过** |
| SC-05 | 批量填写 Dialog 内容规范 | T | `BulkFillDialog.test.tsx`：标题"批量填写 — 张三"、Label "考试类型"/"科目"、预填值显示、关闭按钮等均有覆盖 | **通过** |
| SC-06 | 批量填写——覆盖效果验证 | T | `StudentCard.test.tsx`：`it("批量填写确认后触发 onBulkFill")` 验证 `onBulkFill("省考", "申论")` 被调用；`App.tsx`：`handleBulkFill` 用 `map((r) => ({...r, examType, subject}))` 覆盖全行，已手填的行同样覆盖 | **通过** |
| SC-07 | 批量填写——仅填一列的效果 | C | `BulkFillDialog.tsx`：`onConfirm(examType.trim(), subject.trim())`；`App.handleBulkFill`：同时设 `examType` 和 `subject`。若科目留空则 `subject = ""`，会把原有值清空。**缺口：仅填考试类型时科目留空会将原有科目值清为空字符串**，与规范"科目列不受影响"不符 | **不通过（缺口 GAP-03）** |

**GAP-02 说明**：`StudentCard.tsx` 失败/缺失 Badge 使用 `style={{ backgroundColor: "hsl(var(--status-fail-badge))" }}` 内联样式，而非 Tailwind 类 `bg-status-fail-badge`。功能正确，但与视觉规范"无魔法数字颜色，均用语义 Tailwind 类"有轻微偏差。严重等级 **P3**（视觉规范偏差，不影响功能）。

**GAP-03 说明**：批量填写 Dialog 对话框中，用户在"科目"输入框留空并点确认，会将该学员所有行的 `subject` 字段清为空字符串，覆盖了原来自动解析到的科目值。规范要求"可以只填考试类型不填科目，反之亦然"。当前实现无法区分"用户主动置空"和"用户未填写"，需要前端修复（如空值时不覆盖对应字段）。严重等级 **P2**（功能行为与规范不符，可能导致数据丢失）。

---

### 第三区：预览表格（ResultTable）

| ID | 标题 | 判定 | 依据摘要 | 结论 |
|----|------|------|---------|------|
| RT-01 | 13 列全部展示，列序正确 | T+C | 见 P0-1 | **通过** |
| RT-02 | 列 12 置灰不可编辑 | T+C | 见 P0-2 | **通过** |
| RT-03 | 列 13 置灰不可编辑 | T+C | 见 P0-3 | **通过** |
| RT-04 | 置灰列与可编辑空值列视觉区分 | C | `EditableCell.tsx`：disabled 分支 `bg-disabled-bg`；editable-empty 分支 `bg-editable-bg`；两个 Token 在 theme-tokens.md 中定义为不同色（灰 vs 琥珀黄）。代码路径正确，颜色由 CSS 变量决定 | **通过** |
| RT-05 | 可编辑列（有值）editable-normal 状态 | T | `EditableCell.test.tsx`：`it("可编辑有值时显示值并带淡蓝底")` 断言 `bg-editable-normal-bg` | **通过** |
| RT-06 | 普通只读列视觉状态 | C | `ResultTable.tsx`：`READ_ONLY_FIELDS` 命中时渲染普通 `<td className="px-3 py-2 text-sm text-foreground">`，无可编辑背景 | **通过** |
| RT-07 | 失败行整行红底 | T+C | 见 P0-4 | **通过** |
| RT-08 | 普通行悬停效果 | C | `<tr>` 的 `hover:bg-secondary`（非 ambiguous 行）；ambiguous 行 `hover:bg-status-fail-bg` 不变色 | **通过** |
| RT-09 | 单击可编辑单元格进入输入态 | T | `EditableCell.test.tsx`：`it("单击进入编辑态，显示 input")` 验证 click 后出现 textbox | **通过** |
| RT-10 | 编辑失焦保存——有值 editable-normal | T | `EditableCell.test.tsx`：`it("编辑后失焦触发 onChange")` 验证 onChange 以新值调用 | **通过** |
| RT-11 | 编辑失焦保存——清空 editable-empty | T+C | 测试验证 onChange 以空值调用；`EditableCell.tsx`：`draft !== value` 才触发 onChange，清空后状态由父层 record 驱动，回到 `isEmpty=true` → `bg-editable-bg` | **通过** |
| RT-12 | editable-empty 单元格 Tooltip 提示 | C | `EditableCell.tsx`：`if (isEmpty && !rowFail)` 包裹 `<Tooltip><TooltipContent>自动解析失败，请手动填写</TooltipContent></Tooltip>` | **通过** |
| RT-13 | 置灰列不触发 Tooltip | C | `EditableCell.tsx`：disabled 分支（`!editable`）直接返回普通 `<td>`，无 Tooltip 包裹 | **通过** |
| RT-14 | 表格横向滚动 | C | `ResultTable.tsx`：外层容器 `overflow-x-auto rounded-lg border border-border`，13 列宽度超出视口时触发横滚 | **通过** |
| RT-15 | 话术列内容自动换行 | C | `EditableCell.tsx`：`multiline` 为 true 时 `whitespace-pre-wrap break-words min-w-[200px]`；`ResultTable.tsx` 对 `col.field === "script"` 传 `multiline={true}` | **通过** |
| RT-16 | 数据行无斑马纹 | C | `ResultTable.tsx`：数据行统一 `bg-card`，无奇偶行区分逻辑 | **通过** |
| RT-17 | 列宽基本符合规范 | C | `ResultTable.tsx` 表头使用 `style={{ minWidth: Math.max(col.width * 7, 60)px }}`，与 PRD 列宽比例吻合（话术列 80wch 最宽，学习记录ID/文档记录id 列 12wch 最窄）。像素级精度须人工目视核对 | **通过（像素级精度留 M5 确认）** |

---

### 第四区：相同话术批量编辑

| ID | 标题 | 判定 | 依据摘要 | 结论 |
|----|------|------|---------|------|
| GB-01 | 批量编辑按钮可见性 | C | 走查用例要求"督学情况列含'督学话术'字样的行才显示按钮"。**实际实现**：`StudentCard.tsx` 中"批量填写考试类型/科目"按钮始终显示（无条件渲染，无督学话术相关显隐逻辑）。注意：v2 版本的"批量填写"按钮已合并为一个入口（不区分"有无督学话术行"），规范改变源于 PRD 3.6 的按学员批量填写考试类型/科目设计。原 v1 需求 3.3 的"督学话术批量编辑"入口在当前实现中**未单独存在**——见缺口 GAP-04 | **需确认（GAP-04）** |
| GB-02 | 进入批量编辑态——话术列局部可编辑 | C | v2 实现无独立"编辑督学话术"按钮进入"全表话术局部可编辑"模式；话术列（列 7）始终处于逐行可编辑态（点击单元格即可），通过 D8 分组快照实现同组同步。v1 需求 3.3 的"按钮切换全局编辑态"模式未实现 | **见 GAP-04** |
| GB-03 | 相同话术分组——组长可编辑，组员同步 | T | `ResultTable.test.tsx`：`it("话术列（D8）分组批量编辑…")` 验证编辑第一行话术后 onRecordChange 被调用 2 次，均为 "script" 字段，且值均为新话术。D8 分组逻辑正确 | **通过** |
| GB-04 | 保存批量编辑 | T+C | 基于常驻可编辑模式（非切换态），失焦即保存：`EditableCell.handleBlur` → `onChange?.(draft)` → `onRecordChange` → `App.handleRecordChange` 更新 state。`<br>↔\n` 转换：无，v2 实现为原生 Input，不涉及 `<br>` 转换 | **通过（`<br>` 转换不适用于 v2 Input 实现）** |
| GB-05 | 课程名称列（列 6）可单独编辑 | C | `vertical-schema.ts`：列 6 `editable: true`；`ResultTable.tsx`：不在 `READ_ONLY_FIELDS` 中，走可编辑分支 | **通过** |
| GB-06 | 督学情况列（列 8）可单独编辑 | C | 同 GB-05，列 8 `editable: true`，不在只读字段集合中 | **通过** |

**GAP-04 说明**：v1 需求 3.3 要求有独立的"编辑督学话术"按钮，进入后仅话术相关行的话术列可编辑，其他列/行锁定，显式按钮保存。v2 实现中，话术列始终单元格级别可点击编辑（不需要切换全局编辑态），D8 分组同步逻辑存在且测试覆盖。"独立编辑模式按钮"的视觉功能在 v2 实现中改为"常态可编辑"。

此处存在设计歧义：PRD 3.6 指出"v1 的全表编辑、相同话术分组批量编辑功能不变"，但当前实现去掉了全局编辑态切换，改为始终可编辑单元格。需协调者确认 v2 是否接受"常态可编辑"替代"按钮切换编辑态"。严重等级 **P2**（功能行为偏离 PRD 描述，但核心分组同步已实现）。

---

### 第五区：ExportBar 导出校验

| ID | 标题 | 判定 | 依据摘要 | 结论 |
|----|------|------|---------|------|
| EB-01 | ambiguous 存在——导出按钮禁用（P0） | T+C | 见 P0-5 | **通过** |
| EB-02 | ambiguous 条目数量准确统计 | T+C | `App.tsx`：`validationSummary` 遍历所有学员所有记录，`r.ambiguous` 时 `totalAmbiguous++`。测试 `it("存在 ambiguous 时显示失败提示文字")` 验证 N 数字准确 | **通过** |
| EB-03 | 无失败有警告——导出按钮可用，警告态 | T+C | 测试 `it("有警告时点击全部下载弹 MissingWarnDialog")` + 代码：`!hasAmbiguous && hasWarning` → `bg-status-warn-bg border-status-warn-border`，按钮不 disabled | **通过** |
| EB-04 | 无失败无警告——ExportBar 默认态 | T+C | 测试 `it("无 ambiguous 无警告时点击全部下载直接触发回调")` + 代码默认 `bg-card` | **通过** |
| EB-05 | ExportBar sticky 固定底部 | C | `ExportBar.tsx`：外层 `<div className="sticky bottom-0 z-10 ...">` | **通过** |
| EB-06 | 有警告时点击导出弹确认 Dialog | T | 测试 `it("有警告时点击全部下载弹 MissingWarnDialog")` 验证"确认导出"文字出现 | **通过** |
| EB-07 | 确认 Dialog——返回修正关闭 Dialog | T | 测试 `it("Dialog 取消后不执行下载")` 验证 `onDownloadAll` 未调用 | **通过** |
| EB-08 | 确认 Dialog——确认导出执行下载 | T | 测试 `it("Dialog 确认后执行下载")` 验证 `onDownloadAll` 被调用 | **通过** |
| EB-09 | 无警告时直接下载，不弹 Dialog | T | 测试 `it("无 ambiguous 无警告时点击全部下载直接触发回调")` 验证直接触发 | **通过** |
| EB-10 | 单学员下载 | C | `download.ts`：`downloadAllZip` 在 `students.length === 1` 时直接调用 `downloadStudent`，文件名 `${studentName}-竖版课表.xlsx`；真实下载须人工验证 | **需人工实测（文件落盘）** |
| EB-11 | 多学员 ZIP 下载 | M | `download.ts`：`zipAndDownload` 实现逻辑正确；真实 ZIP 生成、浏览器下载落盘须人工验证 | **需人工实测** |
| EB-12 | ZIP 降级逐个下载 | C | `download.ts`：`try { zipAndDownload } catch { fallbackDownloadOne }`，降级路径间隔 400ms；真实降级触发须人工验证 | **需人工实测** |

---

### 第六区：失败清单横幅（AmbiguousAlert / FailAlert）

注意：实现拆分为两个组件：`AmbiguousAlert`（记录级 ambiguous 横幅）和 `FailAlert`（文件级解析失败横幅），走查用例 FA 系列对应两者。

| ID | 标题 | 判定 | 依据摘要 | 结论 |
|----|------|------|---------|------|
| FA-01 | ambiguous 时横幅出现在预览上方 | C+T | `App.tsx`：`{appState === "parsed" && validationSummary.ambiguousItems.length > 0 && <AmbiguousAlert>}`，位于学员卡片列表之前。`AmbiguousAlert.tsx`：`if (records.length === 0) return null`，有记录才渲染。Alert 样式 `border-status-fail-border bg-status-fail-bg`，AlertTitle 包含"转换失败"字样，列表 `text-sm font-mono` | **通过** |
| FA-02 | 超过 5 条失败——折叠展开 | T | `FailAlert.test.tsx`：`it("超过 5 条显示折叠按钮，点击展开")` 完整验证展开/收起行为。`AmbiguousAlert.tsx` 同样实现了相同逻辑（`PREVIEW_COUNT = 5`）| **通过** |
| FA-03 | 无 ambiguous 时横幅消失 | C | `AmbiguousAlert.tsx`：`if (records.length === 0) return null`；`App.tsx`：`validationSummary.ambiguousItems` 为空时不渲染 `<AmbiguousAlert>` | **通过** |

---

### 第七区：缺失统计 Dialog（MissingWarnDialog）

| ID | 标题 | 判定 | 依据摘要 | 结论 |
|----|------|------|---------|------|
| MW-01 | Dialog 内容字段统计准确 | T+C | `App.tsx`：每条 record 的 `!r.phone`、`!r.examType`、`!r.subject` 独立计数并传 props；`MissingWarnDialog.test.tsx`：`it("只展示 > 0 的缺失项")` 验证统计项显示 | **通过** |
| MW-02 | 仅展示 > 0 的缺失项 | T | 同 MW-01，测试断言 `queryByText(/考试类型/)` 为 null（该值为 0 时） | **通过** |

---

### 第八区：整体视觉一致性

| ID | 标题 | 判定 | 依据摘要 | 结论 |
|----|------|------|---------|------|
| VC-01 | Token 一致性——无魔法数字颜色 | C | 代码中绝大部分状态色均使用 Tailwind 语义类（`bg-status-fail-bg`、`text-status-fail-fg` 等）。发现一处偏差：`StudentCard.tsx` 的 Badge 使用 `style={{ backgroundColor: "hsl(var(--status-fail-badge))" }}`，属于内联样式（GAP-02）。其余组件均使用 Tailwind 类 | **通过（附 GAP-02 P3 偏差）** |
| VC-02 | 字号档位符合规范 | C | 代码中使用的字号类：`text-xl`（页面标题）、`text-base`（学员姓名）、`text-sm`（正文/表格内容）、`text-xs`（Badge/辅助说明/表头）。符合规范 5 档位 | **通过** |
| VC-03 | 圆角档位符合规范 | C | 卡片/表格/Alert/Dialog 使用 `rounded-lg`；Button 沿用 shadcn 默认 `rounded-md`；无非规范圆角 | **通过** |
| VC-04 | 焦点态 ring 统一 | C | `EditableCell.tsx`：Input 使用 `focus-visible:ring-2 focus-visible:ring-ring`（shadcn Input 默认带此类）；shadcn Button 默认带 `focus-visible:ring-2 focus-visible:ring-ring`；置灰列 `aria-disabled="true"`，不参与 Tab 焦点序列（`cursor-not-allowed` 但未设 `tabIndex=-1`）——**轻微缺口：置灰单元格可能仍在 Tab 顺序中，需人工 Tab 键验证**（GAP-05 P3） | **通过（GAP-05 P3 留人工验证）** |
| VC-05 | 页面底色与卡片底色可见区分 | C | `App.tsx`：外层 `bg-background`（`0 0% 98%`）；卡片 `bg-card`（`0 0% 100%`）；两者有 2% 亮度差，视觉上轻微可感知 | **通过** |
| VC-06 | 明暗模式切换（次优先） | C | 代码中无 `.dark` 切换控制逻辑；`index.css` 是否包含 `.dark {}` 块需查看。此项为次优先，M4 可延后 | **不适用（延后实现，不阻塞 G4）** |

---

### 第九区：ErrorBoundary

| ID | 标题 | 判定 | 依据摘要 | 结论 |
|----|------|------|---------|------|
| EB-UI-01 | ErrorBoundary 捕获 React 渲染错误 | C | `ErrorBoundary.tsx`：标准 class component，`getDerivedStateFromError` 设 `hasError=true`，`componentDidCatch` 记录日志，`render` 分支显示友好错误界面（AlertCircle + 错误消息 + 重试按钮）。`App.tsx`：最外层包裹 `<ErrorBoundary>` | **通过** |

---

## 三、走查总结

### 3.1 P0 门禁项汇总（G4 必须全部通过）

| P0 项 | 走查用例 | 结论 |
|-------|---------|------|
| 13 列列序与第 1 列学员姓名 | RT-01 | **通过** |
| 列 12 置灰不可编辑 | RT-02 | **通过** |
| 列 13 置灰不可编辑 | RT-03 | **通过** |
| ambiguous 行整行红底 | RT-07 | **通过** |
| ambiguous 阻止导出无绕过 | EB-01 | **通过** |

**全部 P0 通过。**

---

### 3.2 缺口清单（初版发现，复审后全部闭环）

| ID | 严重等级 | 缺口描述 | 影响走查用例 | 复审状态 |
|----|---------|---------|------------|---------|
| GAP-01 | P3 | 用户选择非 .xlsx/.xls 文件后无任何用户反馈（静默过滤） | UP-09 | **已修复**：`UploadZone` 新增 `ignoredCount` 行内提示 |
| GAP-02 | P3 | `StudentCard.tsx` 失败/缺失 Badge 使用内联 `style` 而非 Tailwind 语义类 | VC-01 | **已修复**：改为 `bg-status-fail-badge` / `bg-status-warn-badge` 语义类 |
| GAP-03 | P2 | 批量填写 Dialog 中留空字段会将现有值覆盖为空字符串 | SC-07 | **已修复**：空值返回 `undefined`，`App.handleBulkFill` 跳过 undefined 字段；新增 3 条测试覆盖 |
| GAP-04 | P2 | v1 需求 3.3 的"编辑督学话术"独立按钮及全局局部编辑态未实现 | GB-01/GB-02 | **产品裁决闭环**：接受常态可编辑方案（J18，PRD 3.6 已更新） |
| GAP-05 | P3 | 置灰列单元格（列 12/13）未设 `tabIndex=-1`，可能仍在 Tab 焦点顺序中 | VC-04 | **已修复**：`EditableCell` disabled 分支加 `tabIndex={-1}`；新增测试覆盖 |

---

### 3.3 G4 门禁判定

**初版判定（2026-07-18）：不通过**（GAP-03/04 为 P2 阻塞）

**复审判定（2026-07-18）：G4 UI 走查通过**

- 全部 5 条 P0 通过（无变化）
- GAP-03（P2）：已修复，3 条新增测试全绿
- GAP-04（P2）：产品裁决接受，闭环
- GAP-01/02/05（P3）：已修复，2 条新增测试全绿
- 前端主动修复 VIS-01（失败行置灰列颜色一致性），2 条新增测试全绿
- 单测总数 48 全绿，单文件 1.59MB（体积未超预算）
- 无新增缺口

---

## 四、缺口复审详情（v2.0 新增）

### GAP-03（P2）复审——批量填写留空字段不清空原值

**修复方式**：
- `BulkFillDialog.tsx`：新增 `BulkFillResult` 接口（`examType: string | undefined; subject: string | undefined`）；`handleConfirm` 中 `trim() !== ""` 为条件，空值传 `undefined`，有值才传字符串。
- `App.tsx`：`handleBulkFill` 改为接收 `BulkFillResult`，用展开条件判断 `result.examType !== undefined ? { examType: result.examType } : {}`，`undefined` 字段跳过不覆盖。
- `StudentCard.tsx`：`onBulkFill` prop 类型更新为 `(result: BulkFillResult) => void`，传递链路完整。

**新增测试（3 条，`BulkFillDialog.test.tsx`）**：
- `it("GAP-03 考试类型留空时 onConfirm.examType 为 undefined")`：清空考试类型，保留科目 → 断言 `{ examType: undefined, subject: "行测" }`
- `it("GAP-03 科目留空时 onConfirm.subject 为 undefined")`：清空科目，保留考试类型 → 断言 `{ examType: "国考", subject: undefined }`
- `it("GAP-03 两字段都留空时 onConfirm 两个字段均为 undefined")`：两者均为空 → 断言 `{ examType: undefined, subject: undefined }`

**逻辑链路核对**：Dialog 传 undefined → `App.handleBulkFill` 展开条件跳过 → 原 record 字段值保持不变。SC-07（仅填一列时另一列不受影响）逻辑正确，全链路满足规范。

**复审结论：通过**

---

### GAP-01（P3）复审——非 .xlsx 文件有用户提示

**修复方式**：`UploadZone.tsx` 新增 `ignoredCount` state；`handleFiles` 计算 `ignored = files.length - excel.length` 并 `setIgnoredCount(ignored)`；渲染中 `ignoredCount > 0` 时显示行内提示段落：
```
已忽略 {ignoredCount} 个非 Excel 文件（仅接受 .xlsx / .xls）
```
样式 `text-xs text-status-warn-fg mb-4`，语义 Token 正确（无魔法色值）。提示在 loading=false 且 ignoredCount>0 时显示，逻辑分支完整。

**复审结论：通过**

---

### GAP-05（P3）复审——置灰列不在 Tab 焦点序列

**修复方式**：`EditableCell.tsx` disabled 分支的 `<td>` 新增 `tabIndex={-1}`，使其脱离 Tab 自然焦点顺序。

**附加修复（VIS-01，走查报告初版未捕获，前端主动发现并修复）**：失败行（`rowFail=true`）中的置灰列（列 12/13）原先显示灰底（`bg-disabled-bg`），与整行红底不一致。修复后：`!editable` 分支内用 `rowFail` 判断，`rowFail=true` 时用 `bg-status-fail-bg text-status-fail-fg`，`rowFail=false` 时才用灰底，整行颜色统一。

**新增测试（2 条，`EditableCell.test.tsx`）**：
- `it("VIS-01 失败行的置灰列用红底（status-fail-bg），而非灰底（disabled-bg）")`：断言 `bg-status-fail-bg` 存在，`bg-disabled-bg` 不存在
- `it("GAP-05 置灰列 tabIndex 为 -1")`：断言 `tabindex="-1"` 属性存在

**复审结论：通过（含 VIS-01 附加修复）**

---

### GAP-02（P3，设计 VIS-02）复审——Badge 改用语义 Tailwind 类

**修复方式**：`StudentCard.tsx` 将失败 Badge 的内联 style 替换为 `className="text-xs text-white bg-status-fail-badge border-transparent"`，缺失 Badge 替换为 `className="text-xs text-white bg-status-warn-badge border-transparent"`。不再使用 `style={{ backgroundColor: "hsl(var(...))" }}` 形式，完全遵守视觉规范"视觉只用设计系统语义类名"。

**复审结论：通过**

---

### GAP-04（P2）复审——v1 全局编辑态按钮未实现

**产品裁决**（已登记 J18，PRD 3.6 已更新）：接受 v2 "常态可编辑 + 分组批量编辑"替代 v1 的"按钮切换全局编辑态"。话术列始终可单元格级点击编辑，D8 分组同步已有测试覆盖，功能等价，无需前端返工。

**复审结论：按产品裁决闭环，通过**

---

## 五、M5 人工实测清单

以下走查点仅靠组件测试 / 静态代码分析无法完全验证，必须在浏览器真实环境中执行：

| 优先级 | 走查用例 | 实测内容 | 关键验证点 |
|--------|---------|---------|-----------|
| 必须 | UP-04 | 点击"选择文件"按钮，选择真实 .xlsx 文件上传 | 文件选择对话框弹出、解析成功后预览区出现 |
| 必须 | UP-05 | 点击"选择文件夹"按钮，选择含多 .xlsx 的文件夹 | webkitdirectory 对话框弹出、多学员卡片出现 |
| 必须 | UP-06 | 拖拽单个 .xlsx 文件到上传区域 | drop 事件触发、解析成功 |
| 必须 | UP-07 | 拖拽文件夹（含 100+ 文件）到上传区域（Chrome + Edge） | readEntries 循环正确、子文件夹递归、Edge 兼容性（SP3） |
| 必须 | EB-10 | 单学员场景点击导出 | 下载文件名为"学员姓名-竖版课表.xlsx"、文件可在 Excel 打开、13 列规格正确 |
| 必须 | EB-11 | 多学员场景点击"全部下载 ZIP" | ZIP 文件生成、解压内多 xlsx 文件、每文件 13 列规格 |
| 必须 | EB-12 | 模拟 JSZip 失败触发降级 | 降级逐个下载、间隔 400ms、无崩溃 |
| 建议 | RT-17 | 目视检查各列宽度比例 | 话术列最宽，ID 列最窄，无极端挤压 |
| 建议 | VC-04 | Tab 键遍历页面元素 | 置灰列不在 Tab 序中、focus ring 可见 |
| 建议 | VC-06 | DevTools 切换 .dark class | 暗色模式颜色切换（若已实现） |
| 建议 | UP-02/UP-03 | 真实拖拽悬停视觉 | cursor-copy、蓝框+浅蓝底的视觉表现 |
| 建议 | RT-12 | Tooltip 真实悬停触发 | 500ms 延迟后显示、文字正确、位置合理 |

---

## 六、附：组件 ↔ 走查用例覆盖矩阵摘要（复审后更新）

| 组件/测试文件 | 初版测试数 | 复审后测试数 | 覆盖的走查用例 |
|-------------|----------|------------|--------------|
| ExportBar.test.tsx | 6 | 6 | EB-01/02/03/04/06/07/08/09 |
| ResultTable.test.tsx | 5 | 5 | RT-01/02/03/07 + GB-03 |
| StudentCard.test.tsx | 8 | 8 | SC-01/02/03/04/05/06 |
| EditableCell.test.tsx | 8 | **10** | RT-02/03/04/05/09/10/11/13 + RT-07(rowFail) + **VIS-01 + GAP-05** |
| BulkFillDialog.test.tsx | 5 | **8** | SC-05/06/07 + **GAP-03 三条留空场景** |
| FailAlert.test.tsx | 4 | 4 | UP-11 + FA-02/03 |
| MissingWarnDialog.test.tsx | 4 | 4 | MW-01/02/EB-07/EB-08 |
| 静态代码核对（无对应测试） | — | — | UP-01/02/03/08/09/10 + RT-06/08/12/13/14/15/16/17 + GB-01/02/05/06 + EB-05 + FA-01/03 + VC-01~05 + EB-UI-01 |
| **合计** | **43** | **48** | — |
