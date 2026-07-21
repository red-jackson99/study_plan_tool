# 课表转换工具 — G4b 视觉走查报告（M4b）

> 版本：v1.0  日期：2026-07-18
> 作者：ui-designer
> 核对方式：静态核对（源码）为主，浏览器冒烟结论来自协调者转述
> 核对依据：visual-audit-checklist.md v1.1 第九组（W-01~05）、第十组（I-01~13）、ResultTable 列 1/2 可编辑态

---

## 一、Stepper 在 Step1（上传态）不显示的裁定

**协调者描述**：初始上传态 WizardStepper 不渲染，前端设计为进入 Step2/Step3 后才显示。

**静态核对结论**：`App.tsx` 第 439 行 `const showWizard = appState === "step2" || appState === "step3"`，WizardStepper 仅在 `showWizard` 为 `true` 时渲染（第 488 行），`idle` / `loading` 态不显示。

**设计裁定：符合规范，不登记为问题。**

理由：规范原文（component-visual-spec.md 8A-1）要求步骤指示器"水平居中放置于页面顶部区域（在 UploadZone 或 Step2 表单的上方）"，但未强制要求 Step1 时渲染。Step1 整个区域即上传区本身，用户意图单一，Stepper 在此不提供信息增量。进入 Step2 后才出现 Stepper（此时 Step1 = `completed`，Step2 = `current`，Step3 = `upcoming`）语义清晰，体验合理。如需在 Step1 也显示（Step1 = `current`），属可选增强而非错误。

---

## 二、走查结论汇总

| 问题编号 | 走查项 | 严重度 | 结论 |
|---------|--------|--------|------|
| VIS-M4B-01 | W-01 completed 态圆圈用 status-ok 色而非 primary | P2 | 偏差，需精修 |
| VIS-M4B-02 | W-01 completed 步骤文字用 status-ok-fg 而非 muted-foreground | P2 | 偏差 |
| VIS-M4B-03 | W-02 连接线已完成态用 status-ok-border 而非 primary | P2 | 偏差 |
| VIS-M4B-04 | W-03 Step2 导航按钮用裸 `<button>` 而非 shadcn `<Button>` | P1 | 偏差，需修 |
| VIS-M4B-05 | W-04 Step2「下一步」无姓名空阻止逻辑、无禁用态 | P0 | 缺失，需补 |
| VIS-M4B-06 | I-04 单文件模式姓名空态 — 初始有值时不触发错误提示（正常），但文件名不规范导致姓名为空时无即时红框触发 | P0 | 需确认（见说明） |
| VIS-M4B-07 | I-05/I-06 批量模式有姓名空态红框 Input，但无顶部 Alert 错误统计 | P0 | 缺失，需补 |
| VIS-M4B-08 | I-08/I-09 批量模式手机号回显用裸文本而非 editable-normal/editable-empty 底色 | P1 | 偏差，需修 |
| VIS-M4B-09 | I-09 单文件手机号回显失败态缺少 `⚠` 图标（仅靠文字+黄底） | P1 | 缺少无障碍图标 |
| VIS-M4B-10 | I-12 批量列表表头无 `sticky top-0` | P1 | 缺失，超长列表滚动时表头消失 |
| VIS-M4B-11 | 列 1/2 Step3 ResultTable 可编辑视觉与 3–5 只读区分：基本正确，有一处不一致 | P1 | 见说明 |

**G4b 结论：不通过。** P0 项 VIS-M4B-05（Step2「下一步」无禁用态）和 VIS-M4B-07（批量无顶部 Alert）未满足，门禁不放行。P1 项 VIS-M4B-04（裸 button）、VIS-M4B-08（批量手机号回显色）、VIS-M4B-09（缺 ⚠ 图标）、VIS-M4B-10（表头无 sticky）亦需修复后方可放行。

---

## 三、问题清单（问题→期望→严重度→文件:行）

---

### VIS-M4B-01（P2）completed 态圆圈颜色偏差

**问题**：`completed` 状态圆圈使用 `bg-status-ok-bg border-status-ok-border text-status-ok-fg`（绿色系），与 `current` 态的 `bg-primary border-primary text-primary-foreground`（蓝色）明显色相不同，产生两套主色并存的视觉噪声。

**期望**：`completed` 态圆圈与 `current` 态同用 `bg-primary text-primary-foreground`，内部替换为勾号图标以区分"已完成"与"当前"；圆圈颜色一律主色蓝，仅通过内容（勾 vs 数字）和外圈 ring 区分三态。绿色 ok-bg 仅用于数据导出成功提示（ExportBar 正常态），不用于 Stepper 步骤状态。

**文件:行**：`apps/converter/src/components/WizardStepper.tsx:49`（`isDone` 分支 className）

---

### VIS-M4B-02（P2）completed 步骤文字颜色偏差

**问题**：`completed` 步骤文字使用 `text-status-ok-fg`（深绿 `hsl(142,56%,22%)`），规范期望为 `text-muted-foreground`（中灰，降噪，"已过去"的步骤不强调）。绿色文字与主内容区的绿色成功态混淆语义。

**期望**：`isDone` 分支步骤文字改为 `text-xs text-muted-foreground`。

**文件:行**：`apps/converter/src/components/WizardStepper.tsx:66`（`isDone && "text-status-ok-fg"`）

---

### VIS-M4B-03（P2）连接线已完成态颜色偏差

**问题**：已完成步骤之间的连接线用 `bg-status-ok-border`（绿色边框 `hsl(142,56%,60%)`），而规范期望用 `bg-primary` 与圆圈保持同色，传达"已走过的路径 = 主流程"。

**期望**：`isDone ? "bg-primary" : "bg-border"`。

**文件:行**：`apps/converter/src/components/WizardStepper.tsx:79`（连接线 className 的三元表达式）

---

### VIS-M4B-04（P1）Step2 导航按钮用裸 `<button>` 而非 shadcn `<Button>`

**问题**：App.tsx Step2 底部的「下一步：核对表格」和「返回上传」均使用裸 `<button>` 并手写 Tailwind 类（`px-4 py-2 bg-primary text-primary-foreground ... rounded-md`），绕过 shadcn `<Button>` 组件。同样，Step3 的「返回：填写学员信息」也是裸 button。规范 W-03 要求「下一步」为 `<Button variant="default">`、「上一步」为 `<Button variant="outline">`。

**期望**：
- 「下一步」改为 `<Button variant="default">下一步：核对表格</Button>`
- 「上一步 / 返回上传」改为 `<Button variant="outline">返回上传</Button>`（Step2），`<Button variant="outline">返回：填写学员信息</Button>`（Step3）

额外问题：「返回上传」（Step2 左侧）用下划线文字链接样式，而非 outline 按钮，视觉权重与规范不符（规范要求左侧为 outline variant，不是文字链接）。

**文件:行**：`apps/converter/src/App.tsx:505-515`（Step2 底部导航）、第 559-564 行（Step3 后退按钮）

---

### VIS-M4B-05（P0）Step2「下一步」缺少姓名空阻止禁用态

**问题**：当 `studentInfos` 中存在任意 `studentName` 为空时，「下一步：核对表格」按钮**应禁用**（`disabled`），并在左侧显示 `text-xs text-status-fail-fg` 提示文字「请先填写所有学员姓名」。当前实现中，`handleGoToStep3` 无任何姓名空校验，可以直接点击进入 Step3，只有 Step3 的 ExportBar 才会阻止导出——但这意味着用户可以在姓名空的情况下进入 Step3 并看到所有行无学员姓名（严重影响核对体验）。

**期望**：
```tsx
const hasEmptyName = studentInfos.some(
  (info) => !info.studentName || info.studentName.trim() === ""
);
// 「下一步」按钮
<Button
  variant="default"
  disabled={hasEmptyName}
  onClick={handleGoToStep3}
>
  下一步：核对表格
</Button>
// 按钮左侧条件渲染
{hasEmptyName && (
  <span className="text-xs text-status-fail-fg mr-3">
    请先填写所有学员姓名
  </span>
)}
```

**文件:行**：`apps/converter/src/App.tsx:511-514`（「下一步」按钮渲染处）

---

### VIS-M4B-06（P0）单文件姓名空态触发时机待确认

**问题（需前端确认）**：单文件 `StudentInfoFormSingle` 中（`StudentInfoRow` isBatch=false 分支），`nameEmpty` 判定为 `!info.studentName || info.studentName.trim() === ""`，错误提示在渲染时即判定。若文件名能派生出姓名则初始有值，不触发错误态——这是正确的。

**但**：若文件名不规范导致派生姓名为空（`parseFileName` 退化全名后 `-` 切割失败时），则初始渲染时 Input 即已空，会立即显示红框 + 错误文字。这符合规范 I-04「不需要等到点击『下一步』」要求。

**请前端确认**：`parseFileName` 对不规范文件名是否确实会输出空姓名（而非退化为全文件名），以保证此场景能触发即时红框。若 `parseFileName` 对所有情况都产出非空值（如总是至少返回去扩展名的文件名作为姓名默认值），则 Step2 单文件模式下姓名初始必然有值，空态仅在用户主动清空后触发——可接受但需确认逻辑。

**文件:行**：`apps/converter/src/components/StudentInfoStep.tsx:62`（`nameEmpty` 定义）、`packages/schedule-core` 中 `parseFileName` 实现

---

### VIS-M4B-07（P0）批量模式缺少顶部 Alert 错误统计

**问题**：批量模式（`isBatch=true`）下，`StudentInfoStep` 在有行姓名为空时，每行的 Input 确实有红框（`border-destructive`）和行内小字错误提示「姓名不能为空」（第 86-88 行），但**缺少**规范 I-06 要求的列表顶部 `<Alert variant="destructive">` 错误统计：「{N} 个文件的学员姓名未填写，填写后方可进入下一步」。

当文件数量多时，用户可能不知道哪些行有错、共有几处错误，需要顶部 Alert 做全局提示。

**期望**：在 `StudentInfoStep` 批量列表顶部，条件渲染顶部 Alert：
```tsx
const emptyCount = infos.filter(
  (info) => !info.studentName || info.studentName.trim() === ""
).length;

{emptyCount > 0 && (
  <Alert variant="destructive" className="mb-3 py-2">
    <AlertTitle className="text-sm">
      {emptyCount} 个文件的学员姓名未填写，填写后方可进入下一步
    </AlertTitle>
  </Alert>
)}
```

**文件:行**：`apps/converter/src/components/StudentInfoStep.tsx:211-257`（批量列表渲染段，`<div className="rounded-lg border ...">` 的子内容起始处）

---

### VIS-M4B-08（P1）批量模式手机号回显无状态底色

**问题**：批量模式 `StudentInfoRow`（isBatch=true）中，手机号回显单元格（第 102-110 行）仅使用裸文本样式：提取成功时 `text-foreground font-mono`，失败时 `text-status-warn-fg text-xs`——两种状态均无背景底色，与规范 I-10 及 I-08/I-09 要求不符。

规范要求：
- 成功态：`bg-editable-normal-bg text-foreground`（淡蓝底）
- 失败态：`bg-editable-bg text-editable-fg`（琥珀黄底）+ `⚠` 图标

协调者转述"前端自述该列暂用裸 `text-status-warn-fg`"，核对结论：正是此处。该偏差使成功/失败的视觉区分仅靠文字颜色，对比不足，且与 Step3 ResultTable 手机号列的视觉语言脱节（Step3 同样用淡蓝/琥珀黄底）。

**期望**：手机号 `<td>` 改为：
```tsx
<td
  className={cn(
    "px-3 py-2 text-sm whitespace-nowrap",
    info.phone
      ? "bg-editable-normal-bg text-foreground font-mono"
      : "bg-editable-bg text-editable-fg"
  )}
>
  {info.phone ? (
    info.phone
  ) : (
    <span className="flex items-center gap-1 text-xs">
      <span className="text-status-warn-badge">⚠</span>
      {info.groupName ? "未提取到" : "群名为空"}
    </span>
  )}
</td>
```

**文件:行**：`apps/converter/src/components/StudentInfoStep.tsx:102-110`（批量手机号 `<td>`）

---

### VIS-M4B-09（P1）单文件手机号回显失败态缺少 `⚠` 图标

**问题**：单文件模式手机号回显（第 156-168 行）失败态的 `<div>` 有正确的 `bg-editable-bg border-editable-border text-status-warn-fg` 底色，但内部文字只显示「未从群名中找到手机号」/「请先填写群名」，**缺少** `⚠` 图标。

规范 I-09 明确要求「Input 右侧行内显示 `⚠` 字符或 lucide AlertTriangle 图标（`text-status-warn-badge text-xs`）」，原因是不能仅靠颜色传达信息（色盲可访问性）。

**期望**：失败态内容改为：
```tsx
<span className="flex items-center gap-1">
  <span className="text-status-warn-badge">⚠</span>
  <span>
    {info.groupName ? "未从群名中找到手机号" : "请先填写群名"}
  </span>
</span>
```

**文件:行**：`apps/converter/src/components/StudentInfoStep.tsx:166-168`（单文件失败态内容）

---

### VIS-M4B-10（P1）批量列表表头无 sticky

**问题**：批量列表 `<thead>` 无 `sticky top-0 z-10` 样式，当文件数量多、列表超过视口高度滚动时，表头会随内容滚出视野，用户无法对应各列含义。规范 I-12 明确要求「表头固定在顶部（`sticky top-0 bg-muted z-10`）」。

**期望**：`<thead>` 内 `<tr>` 改为：
```tsx
<tr className="bg-muted text-muted-foreground sticky top-0 z-10">
```
或在 `<thead>` 标签上加 `className="sticky top-0 z-10"`。同时确认外层滚动容器为 `overflow-y-auto`（当前为 `overflow-x-auto`，需兼顾纵向滚动）。

**补充**：当前外层容器（第 225 行）为 `<div className="overflow-x-auto">`，仅处理横向溢出，批量模式无显式 `max-h` + `overflow-y-auto`，规范 I-12 要求 `overflow-y-auto max-h-[60vh]`，此处亦缺失。

**文件:行**：
- `apps/converter/src/components/StudentInfoStep.tsx:225`（外层 `overflow-x-auto` div）
- `apps/converter/src/components/StudentInfoStep.tsx:228-241`（`<thead><tr>` 表头行）

---

### VIS-M4B-11（P1）ResultTable 列 3–5 只读视觉与可编辑列区分不清晰

**问题**：`ResultTable.tsx` 第 119-131 行，列 3–5（`date/weekday/timeslot`，只读但非 disabled）的单元格仅有 `px-3 py-2 text-sm text-foreground`，与普通只读默认单元格相同，没有底色区分。而可编辑列（列 1/2/6/7/8/9/10/11）在 `EditableCell` 中有 `bg-editable-normal-bg`（有值）或 `bg-editable-bg`（空值）底色。

这意味着：在 Step3 表格中，列 3–5（白底）和可编辑有值列（淡蓝底）的区分依赖 `EditableCell` 的底色——这是正确的，用户能看出哪些可点击编辑。

**但**：只读列 3–5 与置灰列 12/13（`bg-disabled-bg` 灰底）之间的三类区分：
- 置灰：灰底 + 灰字（不可编辑，导出恒空）
- 只读不可编辑（3–5）：白底 + 深字（解析派生，不可编辑，有意义内容）
- 可编辑（1/2/6~8/9~11）：淡蓝底（有值）/ 黄底（空值）

该三类区分在 `EditableCell`（置灰）vs 裸 `<td>`（3–5 只读）vs `EditableCell editable=true`（可编辑）的实现路径上是正确的。

**真正问题**：列 3–5 的 `<td>`（第 127 行）在 `isAmbiguous` 行时文字改为 `text-status-fail-fg`，但背景未改（`bg-card` 默认），而失败行（`<tr>` 级别）的 `bg-status-fail-bg` 类通过继承（无 `bg-card` 覆盖在 td 上）应当能传递到裸 `<td>`。

需要确认：裸 `<td>`（3–5 列）在失败行时是否真的继承了 `tr` 的 `bg-status-fail-bg`。`EditableCell` 中 `!editable`（置灰）分支在失败行时有显式 `bg-status-fail-bg`（第 86 行），但可编辑列（`editable=true` 展示态）在 `rowFail=true` 时 `cellBg` 返回空字符串（第 115-116 行），同样依赖 `tr` 级继承。只要 `<td>` 上没有独立 bg 类，`tr` 级红底应能透传。

**建议**：前端核实浏览器渲染确认 CSS 继承正确（`<td>` 无显式 bg 覆盖时 `<tr>` 的 bg 能透传）。若有问题，列 3–5 裸 `<td>` 在 `isAmbiguous` 时需显式加 `bg-status-fail-bg`。此项通过截图核实后可降为 P2（结构上合理，仅需确认 CSS 继承）。

**文件:行**：`apps/converter/src/components/ResultTable.tsx:119-131`（列 3–5 只读 `<td>` 渲染）

---

## 四、通过项（无问题）

以下 W/I 走查项核对后符合规范：

| 走查项 | 结论 |
|--------|------|
| W-01 current 态圆圈（`bg-primary` + ring） | 通过 |
| W-01 upcoming 态圆圈（空心 `bg-muted border-border`） | 通过 |
| W-01 aria-current="step" 标注 | 通过（第 53 行） |
| W-03 Step3 无「下一步」（换为 ExportBar） | 通过（App.tsx step3 分支无下一步按钮） |
| W-05 Stepper 整体结构（flex items-center gap-0 mb-6） | 通过（第 34 行） |
| I-01 单文件容器（`rounded-lg border border-border bg-card p-6 shadow-sm`） | 通过（第 196 行） |
| I-01 单文件标题「填写学员信息」(`text-base font-semibold`) | 通过（第 197 行） |
| I-02 姓名 Label 必填星号 `*`（`text-destructive ml-0.5`） | 通过（第 122 行，`text-destructive` = `hsl(var(--destructive))` = `hsl(var(--status-fail-badge))` 同色族） |
| I-03 姓名 Input 有值默认态（shadcn Input，无特殊底色） | 通过 |
| I-04 单文件姓名空态红框（`border-destructive focus-visible:ring-destructive`） | 通过（第 130 行）；但见 VIS-M4B-06 对触发时机的确认请求 |
| I-04 单文件姓名空态错误提示文字（`text-xs text-destructive`） | 通过（第 134 行） |
| I-05 批量模式姓名空态红框 Input | 通过（第 80-82 行） |
| I-07 群名 Input 空值无特殊样式（无红框） | 通过（第 96-98 行，`className="h-8 text-sm"` 无错误态） |
| I-08 单文件手机号回显成功态（`bg-editable-normal-bg border-editable-normal-border`） | 通过（第 160 行） |
| I-11 群名 onChange 即时触发手机号重提（App.tsx 第 191 行，同步 extractPhone） | 通过 |
| I-13 批量行独立性（`infos.map` + `idx` 隔离，互不串扰） | 通过 |
| ResultTable 列 1/2 schema editable=true（COLUMNS 来自 vertical-schema.ts） | 通过（ResultTable.tsx 第 6-8 行注释 + 第 134 行分支） |
| ResultTable 列 12/13 置灰（DISABLED_FIELDS Set + EditableCell editable=false） | 通过（第 28、108-116 行） |
| ResultTable 失败行整行红底（tr 级 `bg-status-fail-bg`，EditableCell 置灰分支显式继承） | 通过（第 97 行，EditableCell 第 86 行） |
| ResultTable 话术列 multiline（`whitespace-pre-wrap break-words min-w-[200px]`） | 通过（EditableCell.tsx 第 134 行） |
| ResultTable editable-empty 单元格 `⚠` 警示图标 | 通过（EditableCell.tsx 第 141 行） |
| ResultTable editable-empty Tooltip「自动解析失败，请手动填写」| 通过（EditableCell.tsx 第 149-155 行） |
| index.css 全部 20 个语义 token 存在且 HSL 三元组无 hsl() 包装 | 通过 |
| tailwind.config.ts extend.colors 五组语义色注册完整 | 通过 |
| 无裸魔法色值（#xxx / rgb / rgba）| 通过（源码全用 Tailwind 语义类） |

---

## 五、修复优先级建议

**P0（须在 G4b 放行前修复，共 2 项）**

1. **VIS-M4B-05**：Step2「下一步」按钮加 `disabled={hasEmptyName}` + 红字提示 — `App.tsx:511-514`
2. **VIS-M4B-07**：批量模式顶部 Alert 错误统计 — `StudentInfoStep.tsx` 批量分支

**P1（G4b 放行前修复，共 5 项）**

3. **VIS-M4B-04**：Step2/Step3 导航按钮换为 shadcn `<Button variant="outline">` / `<Button variant="default">` — `App.tsx:505-515, 559-564`
4. **VIS-M4B-08**：批量手机号 `<td>` 加 `bg-editable-normal-bg` / `bg-editable-bg` 底色 — `StudentInfoStep.tsx:102-110`
5. **VIS-M4B-09**：单文件手机号失败态加 `⚠` 图标 — `StudentInfoStep.tsx:166-168`
6. **VIS-M4B-10**：批量表头加 `sticky top-0 z-10`；外层容器改 `overflow-y-auto max-h-[60vh]` — `StudentInfoStep.tsx:225, 228`
7. **VIS-M4B-11**：前端核实失败行 CSS 背景继承（截图确认后可降 P2）

**P2（放行后下一迭代修复，共 3 项）**

8. **VIS-M4B-01**：completed 圆圈改 `bg-primary text-primary-foreground` — `WizardStepper.tsx:49`
9. **VIS-M4B-02**：completed 文字改 `text-muted-foreground` — `WizardStepper.tsx:66`
10. **VIS-M4B-03**：连接线已完成态改 `bg-primary` — `WizardStepper.tsx:79`

---

*报告由 ui-designer 产出，问题清单回给 frontend-engineer 修复；涉及范围/优先级调整回 PM 定。*
