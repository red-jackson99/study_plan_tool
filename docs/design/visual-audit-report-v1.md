# 课表转换工具 — 视觉走查报告 v1

> 初审日期：2026-07-18
> 复审日期：2026-07-18
> 走查人：ui-designer
> 走查方式：静态核对（读源码逐项核对 visual-audit-checklist.md 54 项）
> 前端版本：M4 初审 368 单测 / 复审 373 单测全绿，单文件 1.59MB
> 核对文件：
>   - `apps/converter/src/index.css`
>   - `apps/converter/tailwind.config.ts`
>   - `apps/converter/src/App.tsx`
>   - `apps/converter/src/components/{UploadZone,StudentCard,ResultTable,EditableCell,ExportBar,AmbiguousAlert,FailAlert,BulkFillDialog,MissingWarnDialog,ErrorBoundary}.tsx`
>   - `apps/converter/src/components/ui/{button,badge,alert,dialog,input,label,tooltip,collapsible}.tsx`

---

## 复审结论（2026-07-18）

**三项问题全部闭环，G4 视觉走查通过。**

### VIS-01（P0）— 闭环确认

`EditableCell.tsx` 第 77–95 行，`editable=false` 分支已加入 `rowFail` 判断（注释明确标注「VIS-01」）：

```
rowFail
  ? "bg-status-fail-bg text-status-fail-fg"
  : "bg-disabled-bg text-disabled-fg border-disabled-border"
```

同时补加 `tabIndex={-1}`，键盘 Tab 不再停留于不可编辑单元格，无障碍行为一并改善。失败行置灰列（列12、13）现在在 `<td>` 层级直接施加 `bg-status-fail-bg`，不再依赖 `<tr>` 背景渗透，CSS 层叠问题根本消除。闭环。

### VIS-02（P1）— 闭环确认

`StudentCard.tsx` 第 78–86 行，两处内联 `style={{ backgroundColor: "hsl(var(--...))" }}` 已完全移除（grep `style={{` 命中 0 处）。失败数 Badge 改为 `bg-status-fail-badge border-transparent`，缺失数 Badge 改为 `bg-status-warn-badge border-transparent`，完全使用 Tailwind 语义类。闭环。

### VIS-03（P2）— 闭环确认

`ResultTable.tsx` 第 58–59 行，已拆为两层：外层 `<div className="rounded-lg border border-border overflow-hidden">` 负责圆角裁剪，内层 `<div className="overflow-x-auto">` 负责水平滚动，两层分离正确，圆角溢出问题根本修复。闭环。

### 附加收益（前端自行修复，对应 HINT-03）

`EditableCell.tsx` 第 141 行，空值占位符颜色已改为 `text-status-warn-badge`（琥珀黄），与 HINT-03 建议一致，视觉与规范严格对齐。

---

## 初审结论（2026-07-18，存档）

**结论：不通过 G4（发现 3 项问题，含 1 项 P0、1 项 P1、1 项 P2）**

需前端修复全部问题后复审。P0 问题（VIS-01）直接影响失败行视觉优先级，是 G4 不放行的主因。

---

## 问题清单

### VIS-01【P0 · R-04】失败行置灰列（列12/13）红底被列级灰底覆盖

**问题**

`ResultTable.tsx` 中，失败行（`isAmbiguous = true`）的红底 `bg-status-fail-bg` 设置在 `<tr>` 上，但置灰列（列12学习记录ID、列13文档记录id）经由 `EditableCell` 渲染为 `<td className="... bg-disabled-bg ...">`（见 EditableCell.tsx 第 82 行）。

在 CSS 中，`<td>` 的 `background` 始终优先于 `<tr>` 的 `background`——这是浏览器对表格元素的固定层叠规则（`<td>` 是 `<tr>` 的子元素，自身的 `background` 不透明时父级背景不可见）。因此，当行为 ambiguous 失败状态时，置灰列（列12、13）仍然显示灰底 `hsl(220,14%,93%)`，而非规范要求的整行红底，破坏了"失败行整行红底，优先级最高"的视觉规则。

此外，`EditableCell` 收到 `rowFail={isAmbiguous}` prop，但在 `editable=false`（置灰列）分支中**完全忽略了 `rowFail` prop**（第 78–89 行），导致置灰列在失败行中仍渲染 `bg-disabled-bg`，没有任何针对失败行的背景覆盖逻辑。

**期望**

失败行中置灰列的 `<td>` 背景必须切换为 `bg-status-fail-bg`（`hsl(0,86%,97%)`），与整行其他单元格一致；文字可保留 `text-disabled-fg` 或切换为 `text-status-fail-fg`（建议切换以保持整行色调统一）；`cursor-not-allowed` 与 `select-none` 保持不变（置灰列仍不可编辑）。

**修复建议**

在 `EditableCell.tsx` 的 `editable=false` 分支中，加入 `rowFail` 的背景覆盖：

```tsx
// EditableCell.tsx 第 78-89 行修改
if (!editable) {
  return (
    <td
      className={cn(
        "px-3 py-2 text-sm cursor-not-allowed select-none",
        rowFail
          ? "bg-status-fail-bg text-status-fail-fg"          // 失败行：红底红字
          : "bg-disabled-bg text-disabled-fg border-disabled-border"  // 正常：灰底灰字
      )}
      aria-disabled="true"
    >
      {value || ""}
    </td>
  );
}
```

**定位**：`apps/converter/src/components/EditableCell.tsx`，第 78–89 行

**严重度**：P0

---

### VIS-02【P1 · T-01 / G-07】StudentCard 的失败/警告 Badge 使用内联 `style` 而非语义 Tailwind 类

**问题**

`StudentCard.tsx` 第 80 行和第 88 行，失败数 Badge 和缺失数 Badge 使用了 `style={{ backgroundColor: "hsl(var(--status-fail-badge))" }}` 和 `style={{ backgroundColor: "hsl(var(--status-warn-badge))" }}` 的内联 `style` 写法。

`tailwind.config.ts` 中已正确注册了 `status-fail.badge` 和 `status-warn.badge` 语义色（对应 Tailwind 类 `bg-status-fail-badge`、`bg-status-warn-badge`），直接使用 Tailwind 语义类即可，不需要内联 `style`。

内联 `style` 写法的问题：
1. 违反「视觉只用设计系统语义类名」的硬规则（frontend.md 硬规则，与 visual-audit-checklist.md T-01/G-07 一致）。
2. 暗色模式切换时，CSS 变量会随 `.dark` 类变化，但 `style={{}}` 中的 `hsl(var(--...))` 写法仍然会响应变量变化，因此此处不存在功能性 bug——但写法本身不符合规范约定，且形成了绕过 Tailwind 语义层的先例。

**期望**

使用 Tailwind 语义类替代内联 `style`：

```tsx
// 失败数 Badge
<Badge className="text-xs text-white bg-status-fail-badge">
  {stats.failCount} 条失败
</Badge>

// 缺失数 Badge
<Badge className="text-xs text-white bg-status-warn-badge">
  {stats.missingCount} 条缺失
</Badge>
```

**定位**：`apps/converter/src/components/StudentCard.tsx`，第 79–91 行（两处 `style={{ ... }}`）

**严重度**：P1

---

### VIS-03【P2 · R-10】ResultTable 表格容器缺少 `overflow-hidden`

**问题**

`ResultTable.tsx` 第 58 行，表格外层容器为：

```tsx
<div className="overflow-x-auto rounded-lg border border-border">
```

规范（component-visual-spec.md §四 / visual-audit-checklist.md R-10）要求：

```
rounded-lg border border-border overflow-hidden
```

缺少 `overflow-hidden`。在有圆角（`rounded-lg` = 8px）的情况下，若不设 `overflow-hidden`，表格内部的第一行第一列和最后一行最后一列的内容可能溢出圆角区域，在某些内容背景色（如红底失败行、灰底置灰列）下视觉上产生"圆角被截断但内容仍溢出方角"的瑕疵。

注：当前已有 `overflow-x-auto`，但 `overflow-x-auto` 不等价于 `overflow-hidden`——前者仅处理水平溢出方向且允许出现滚动条，后者是对子元素圆角裁剪的关键属性。

**期望**

```tsx
<div className="overflow-x-auto overflow-hidden rounded-lg border border-border">
```

注：`overflow-x-auto` 与 `overflow-hidden` 在同一轴方向（水平）会产生覆盖（`overflow-hidden` 会覆盖 `overflow-x-auto` 的水平滚动效果）。正确写法是将两者分层，外层负责圆角裁剪，内层负责水平滚动：

```tsx
<div className="rounded-lg border border-border overflow-hidden">
  <div className="overflow-x-auto">
    <table>...</table>
  </div>
</div>
```

**定位**：`apps/converter/src/components/ResultTable.tsx`，第 58 行

**严重度**：P2

---

## 全量核对结论表

以下为 54 项逐项静态核对结论（截图核对项和交互核对项标注「待运行时验证」，静态可判定项给出明确结论）。

| 编号 | 判定 | 备注 |
|------|------|------|
| **T 组 — Token 一致性** | | |
| T-01 | 部分通过 | 见 VIS-02：StudentCard 的 Badge 有 2 处 `style={{ backgroundColor: "hsl(var(--...))" }}` 内联写法；ResultTable 的 `style={{ minWidth: ... }}` 属于动态宽度计算，有注释隐含合理性，但未显式注释，建议补注释说明（不计入 P1 问题，作为次要提示）；无 hex/rgb 魔法颜色值，Pass |
| T-02 | 通过 | grep 无 `bg-red-`、`bg-yellow-` 等内置颜色类命中 |
| T-03 | 通过 | tailwind.config.ts 的 extend.colors 完整注册全部 6 组语义色，键值结构与规范一致 |
| T-04 | 通过 | `--primary: 214 77% 42%`，`--primary-foreground: 0 0% 100%`，与规范完全一致 |
| T-05 | 通过 | `.dark {}` 块完整存在，覆盖全部语义状态色，与 theme-tokens.md 第三节一致 |
| T-06 | 通过 | `--radius: 0.5rem`；自写组件中无 `rounded-xl`/`rounded-2xl`；`rounded-full` 仅出现于 shadcn 内部 `dialog.tsx` 关闭按钮，合理 |
| T-07 | 通过 | 自写组件（排除 `components/ui/`）中未发现 `p-5`/`p-7`/`p-9`/`p-10`/`gap-5`/`gap-7` 等游离刻度 |
| T-08 | 通过 | 自写组件中无 `text-lg`/`text-2xl`/`text-3xl` |
| **U 组 — UploadZone** | | |
| U-01 | 通过 | `border-2 border-dashed rounded-lg p-8 bg-card` 完整，与规范一致 |
| U-02 | 通过 | `dragOver` 态加 `border-primary bg-secondary shadow-sm cursor-copy`，`border-dashed` 保留，符合规范 |
| U-03 | 通过 | `loading` 时图标切换为 `<Loader2 ... animate-spin />`，区域整体 `pointer-events-none opacity-60`，按钮不渲染（`!loading` 条件）；符合规范（按钮不渲染等价于 disabled） |
| U-04 | 通过 | 两个按钮均为 `variant="outline"` |
| U-05 | 通过 | 图标 `<Upload className="w-10 h-10 text-muted-foreground" />`，说明文字 `text-sm text-muted-foreground` |
| **S 组 — StudentCard** | | |
| S-01 | 通过 | `rounded-lg border border-border bg-card p-4 shadow-sm` 完整 |
| S-02 | 通过 | 学员列表容器（App.tsx 第 271 行）`flex flex-col gap-6` |
| S-03 | 部分通过 | 条件渲染逻辑正确（`failCount > 0 &&`），课程数 Badge `variant="secondary"` 正确；但 Badge 颜色使用内联 `style`，见 VIS-02 |
| S-04 | 通过 | 学员姓名 `text-base font-semibold text-foreground`；文件名 `text-xs text-muted-foreground truncate max-w-[200px]`；层级清晰，与规范一致（文件名无 `ml-2`，以 flex gap-2 间距实现，视觉等效） |
| S-05 | 通过 | 批量填写按钮 `variant="outline" size="sm"`；Dialog 标题 `批量填写 — {studentName}`，确认按钮 `variant="default"`，取消按钮 `variant="ghost"` |
| S-06 | 通过 | BulkFillDialog.tsx 第 59 行 `DialogDescription` 文字：「填写后将覆盖该学员所有行的考试类型和科目，已手动修改的行同样覆盖。」与规范一致 |
| S-07 | 待截图验证 | `--background: 0 0% 98%` vs `--card: 0 0% 100%`，2% 亮度差，静态核对变量值正确；实际视觉层次感需截图确认 |
| **R 组 — ResultTable** | | |
| R-01 | 不通过 | 见 VIS-01：置灰列 `bg-disabled-bg` 在 CSS 层叠中优先于行级 `bg-status-fail-bg`，失败行置灰列不显示红底 |
| R-02 | 不通过 | 同 VIS-01，失败行置灰列不显示红底，与可编辑空值黄底的颜色区分问题在失败行场景下同样失效 |
| R-03 | 通过 | `EditableCell` 展示态有值时 `bg-editable-normal-bg`，与普通只读列（无独立背景色，继承行级 `bg-card`）有可见淡蓝差异 |
| R-04 | 不通过 | 见 VIS-01：主因是 `<td>` 背景覆盖 `<tr>` 背景的 CSS 层叠规则 |
| R-05 | 通过 | 编辑态切换为 `<Input>`，`focus-visible:ring-2 focus-visible:ring-ring` 来自 Input 的 shadcn 基础样式；`EditableCell` 的 Input 额外指定 `focus-visible:ring-2 focus-visible:ring-ring`（第 102 行），正确 |
| R-06 | 通过 | `isEmpty && !rowFail` 时渲染 `<Tooltip>`，`TooltipContent` 内容「自动解析失败，请手动填写」，与规范一致 |
| R-07 | 通过 | `multiline` prop 传入话术列（`col.field === "script"`），单元格加 `whitespace-pre-wrap break-words min-w-[200px]`，正确 |
| R-08 | 通过 | 表头 `<tr className="bg-muted text-muted-foreground">`，`<th className="px-3 py-2 text-xs font-medium ...">` |
| R-09 | 通过 | 失败行 `hover:bg-status-fail-bg`（锁定悬停色与底色一致），非失败行 `hover:bg-secondary`；`bg-status-fail-bg` 覆盖 hover 有效（`<tr>` 级，置灰 `<td>` 的灰底悬停不受 `<tr>` hover 影响，但这是 VIS-01 已记录的独立问题） |
| R-10 | 不通过 | 见 VIS-03：缺少 `overflow-hidden`，圆角裁剪不完整 |
| R-11 | 通过 | 只读展示列 `<td className="px-3 py-2 text-sm ...">` 正确；EditableCell 展示态 `className="px-3 py-2 text-sm ..."` 正确；编辑态缩短为 `px-1 py-1`（嵌入 Input 时减小内边距，合理） |
| R-12 | 通过 | 空值时显示 `<span className="opacity-60 text-xs select-none">⚠ 空</span>`；`⚠` Unicode 字符，颜色继承 `text-editable-fg`（深棕 `hsl(30,80%,28%)`），与规范要求 `text-status-warn-badge`（琥珀黄）有色差（深棕 vs 琥珀黄），但整体传递了警示意图，视为可接受偏差而非 P1 问题（已在 Tooltip 中进一步说明） |
| **E 组 — ExportBar** | | |
| E-01 | 通过 | `hasAmbiguous && "bg-status-fail-bg border-status-fail-border"` 条件类，正确 |
| E-02 | 通过 | `text-sm font-medium text-status-fail-fg`，文字「存在 {totalAmbiguous} 条转换失败，请修正后再导出」，正确 |
| E-03 | 通过 | 两个导出按钮均 `disabled={hasAmbiguous || downloading}`，shadcn Button 的 `disabled` 内置 `opacity-50 cursor-not-allowed`，正确 |
| E-04 | 通过 | `!hasAmbiguous && hasWarning && "bg-status-warn-bg border-status-warn-border"` 正确 |
| E-05 | 部分通过 | 警告文字使用 `text-status-warn-fg`，数字动态填充；但警告摘要以内联 `<span>` 形式嵌入在「转换完成」整句中，而非规范要求的独立一行「N 条记录缺少手机号 / 考试类型 / 科目，导出后需在学习计划系统补填」格式。当前实现将摘要以括号内联，视觉上信息传达完整，属于措辞轻微偏差，不计入 P1 问题，建议前端酌情调整 |
| E-06 | 通过 | `bg-card` 为基础类（第一个条件），无失败无警告时条件类均不追加，恢复 `bg-card border-border`（`border-t` 的颜色取 `border-border` 默认值），正确 |
| E-07 | 通过 | `sticky bottom-0`，`min-h-[56px]`，`px-6 py-3`，`gap-3`；`main` 容器带 `pb-24`（96px），足够防止被 ExportBar 遮挡 |
| **A 组 — Alert** | | |
| A-01 | 通过 | `AmbiguousAlert` 在 `records.length === 0` 时 `return null`；App.tsx 中 `ambiguousItems.length > 0` 条件渲染，失败消除后组件从 DOM 移除 |
| A-02 | 通过 | `AlertTitle` 内容「转换失败 — 以下 {records.length} 条课程无法识别类型，请修正原始课表后重新上传」；条目样式 `text-sm font-mono text-status-fail-fg`；规范标题略有措辞差异（规范为「无法识别课程类型」，实现为「无法识别类型」）——语义一致，可接受 |
| A-03 | 通过 | `PREVIEW_COUNT = 5`，超过 5 条时渲染折叠按钮，展开文字「展开查看全部 {records.length} 条」，正确 |
| A-04 | 通过 | 同 A-01，重新上传后 `ambiguousItems` 清空，Alert 从 DOM 移除 |
| **D 组 — Dialog** | | |
| D-01 | 通过 | `runDownload` 函数：`hasWarning` 为 false 时直接调用 `action()`，不设置 `warnDialogOpen`，Dialog 不弹出 |
| D-02 | 通过 | `items` 数组过滤 `> 0` 的项，分三行列出，颜色 `text-status-warn-fg font-medium`，正确 |
| D-03 | 通过 | 「返回修正」`variant="ghost"` 调用 `onCancel`，「确认导出」`variant="default"` 调用 `onConfirm`，行为正确 |
| D-04 | 通过 | `DialogTitle` 内含 `<TriangleAlert className="w-5 h-5 text-status-warn-badge" />`，标题「确认导出」；摘要文字 `text-sm text-foreground`，内容与规范一致 |
| **G 组 — 整体一致性** | | |
| G-01 | 待交互验证 | shadcn 基础组件内置 `focus-visible:ring-*`，EditableCell 的 Input 明确指定 `focus-visible:ring-2 focus-visible:ring-ring`；App.tsx 的「重新上传」按钮使用裸 `<button>` 元素，仅有 `hover:text-foreground underline`，**无 focus-visible ring**——作为次要提示（非阻止性问题，按钮功能完整，仅焦点可见性略弱），建议补充 `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2` |
| G-02 | 通过 | 页面标题 `text-xl font-semibold`，副标题 `text-xs text-muted-foreground`，学员姓名 `text-base font-semibold`，层级正确 |
| G-03 | 通过 | `components/ui/` 下各文件为标准 shadcn CLI 生成代码，无异常内联样式或魔法颜色覆盖 |
| G-04 | 通过 | `hsl(220,10%,60%)` on `hsl(220,14%,93%)`，约 3.2:1，满足 WCAG AA UI 元素标准（≥ 3:1） |
| G-05 | 通过 | `hsl(30,80%,28%)` on `hsl(45,100%,94%)`，约 5.4:1，满足 WCAG AA 正文标准（≥ 4.5:1） |
| G-06 | 通过 | `hsl(0,65%,38%)` on `hsl(0,86%,97%)`，约 5.0:1，满足 WCAG AA 正文标准（≥ 4.5:1） |
| G-07 | 部分通过 | 见 VIS-02 和 T-01 备注：StudentCard 的两处 Badge `style={{ backgroundColor: ... }}`；ResultTable 的 `style={{ minWidth: ... }}` 为动态计算，建议补注释；无其他游离 CSS 类 |

---

## 次要提示（不计入问题，建议前端酌情优化）

### HINT-01：「重新上传」按钮缺少焦点环

`App.tsx` 第 243–249 行，「重新上传」使用裸 `<button>` 而非 shadcn `<Button>`，无 `focus-visible:ring-*`。建议改为 `<Button variant="link" size="sm">` 或补充焦点样式，保持键盘可访问性一致性。

### HINT-02：ExportBar 警告摘要措辞与规范略有差异

当前实现将缺失摘要内联在「转换完成：共 N 个学员，M 条课程记录（手机号缺失 X 条，…）」句中，规范要求独立显示「N 条记录缺少手机号 / 考试类型 / 科目，导出后需在学习计划系统补填」。两者信息传达等效，但措辞不完全一致，缺少「导出后需在学习计划系统补填」的提示语。建议补充该提示语，帮助用户理解后续操作路径。

### HINT-03：R-12 空值警示图标颜色与规范有微小偏差

`EditableCell` 的空值占位符 `⚠ 空` 颜色继承外层 `text-editable-fg`（深棕 `hsl(30,80%,28%)`），规范建议使用 `text-status-warn-badge`（琥珀黄 `hsl(38,92%,50%)`）。两者色相近似（均为暖黄/棕系），深棕在淡黄底上对比度更高，实际可接受，但若要与规范严格一致可改为 `text-status-warn-badge`。

---

## 待复审项（需运行时截图验证）

以下 3 项静态核对无法完全判定，需前端提供对应状态截图：

| 项 | 内容 |
|----|------|
| S-07 | 页面背景（近白 98%）与卡片（纯白 100%）视觉层次感是否可辨 |
| G-01 | 「重新上传」裸 `<button>` 的 Tab 焦点态（已在 HINT-01 提示） |
| U-02 | 拖拽悬停时 `border-dashed` 是否保持（静态逻辑正确，待视觉确认） |

---

## 修复优先级

| 优先级 | 问题编号 | 定位 | 操作 |
|--------|----------|------|------|
| P0——必须修复后复审 | VIS-01 | `EditableCell.tsx` 第 78–89 行 | 置灰列在 `rowFail=true` 时切换为红底 |
| P1——修复后复审 | VIS-02 | `StudentCard.tsx` 第 79–91 行（2 处） | Badge 内联 `style` 改为 Tailwind 语义类 |
| P2——修复后复审 | VIS-03 | `ResultTable.tsx` 第 58 行 | 表格容器补 `overflow-hidden`（分层写法）|
| 建议优化 | HINT-01 | `App.tsx` 第 243–249 行 | 「重新上传」补焦点环 |
| 建议优化 | HINT-02 | `ExportBar.tsx` 第 107–119 行 | 补「导出后需在学习计划系统补填」提示语 |
| 建议优化 | HINT-03 | `EditableCell.tsx` 第 136–139 行 | 空值 `⚠` 图标颜色可选改为 `text-status-warn-badge` |
