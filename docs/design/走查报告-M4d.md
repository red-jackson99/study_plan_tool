# 视觉走查报告 — M4d 需求优化三条反馈

> 版本：v1.0  日期：2026-07-21
> 走查方式：静态源码核对（本环境无浏览器，按项目惯例读 TSX/CSS/Tailwind 配置逐项核对）
> 走查基准：`docs/design/需求优化-视觉规范.md`（v1.0）
> 走查对象：`App.tsx`、`ResultTable.tsx`、`StudentCard.tsx`、`BulkRowDialog.tsx`、`ui/checkbox.tsx`、`index.css`、`tailwind.config.ts`
> 结论先行：**R2 通过（0 问题）；R1 通过（0 问题）；R4 有 2 个问题（1 P1 + 1 P2），无 P0**

---

## 一、Token 落地核对

### 1.1 index.css `:root` 新增 token

规范要求（第四节）：`--selected-row-bg`（`180 42% 88%`）与 `--selected-row-border`（`180 40% 60%`）在 `:root` 追加。

核对结果：`index.css` 第 93–95 行存在：

```
--selected-row-bg:     180 42% 88%;    /* 中淡青底，正文对比度 ≈ 7.8:1 ✓ */
--selected-row-border: 180 40% 60%;    /* 选中行左侧强调线（可选增强） */
```

HSL 值与规范完全一致。**通过。**

### 1.2 index.css `.dark` 新增 token

规范要求（第四节）：`.dark` 下 `--selected-row-bg` = `180 30% 24%`，`--selected-row-border` = `180 35% 45%`。

核对结果：`index.css` 第 209–211 行存在：

```
--selected-row-bg:     180 30% 24%;    /* 暗青底 */
--selected-row-border: 180 35% 45%;
```

HSL 值与规范完全一致。`.dark` 块已覆盖。**通过。**

### 1.3 tailwind.config.ts 颜色映射

规范要求：`extend.colors` 追加 `'selected-row': { bg, border }`，值形式 `hsl(var(--...))` 。

核对结果：`tailwind.config.ts` 第 78–82 行：

```typescript
// 反馈4 / R4：多选行选中态 token
'selected-row': {
  bg:     'hsl(var(--selected-row-bg))',
  border: 'hsl(var(--selected-row-border))',
},
```

结构与规范完全一致，Tailwind 工具类 `bg-selected-row-bg`、`border-selected-row-border` 可正常生成。**通过。**

### 1.4 裸色值扫描（全量）

对 `apps/converter/src/` 下所有 `.tsx` 文件执行模式 `#[0-9a-fA-F]{3,6}|bg-\[#|text-\[#|border-\[#` 静态搜索，0 处命中。

对 `index.css` 检查：所有变量值为纯 HSL 三元组，不含 `#`、`rgb()`、`rgba()`。`tailwind.config.ts` 的 `boxShadow` 扩展中存在 `rgba(19, 31, 35, 0.04/0.08)`，这两处位于 `tailwind.config.ts` 的 `theme.extend.boxShadow`，属于阴影配置（非颜色 token），且有注释说明系设计系统青调阴影，不属于组件内魔法色值。可接受。

**通过，0 P0。**

---

## 二、R2 — 重新上传按钮化 + 破坏性二次确认 + 返回学员信息锚点

### R2-1 Header 重新上传按钮

**规范**：`hasData` 时显示 `<Button variant="outline" size="sm">`，带 `RotateCcw` 图标。

**源码（App.tsx 第 458–468 行）**：
```tsx
{hasData && (
  <Button
    variant="outline"
    size="sm"
    className="ml-auto border-white/40 text-white hover:bg-white/15 hover:text-white focus-visible:ring-white/50"
    onClick={() => setResetConfirmOpen(true)}
  >
    <RotateCcw className="w-4 h-4 mr-1.5" aria-hidden="true" />
    重新上传
  </Button>
)}
```

组件类型：`variant="outline" size="sm"` ✓；图标 `RotateCcw w-4 h-4 mr-1.5` ✓；`hasData` 条件 ✓；点击打开 Dialog 而非直接执行 `handleReset` ✓。

**注意观察点**：规范 1.2 节要求按钮颜色为 `border-border text-foreground bg-background`，但 Header 已为青绿渐变底（`bg-app-header`），前端将按钮定制为白色半透明样式（`border-white/40 text-white hover:bg-white/15`）以适应深色底，这是合理的环境适配，不属于裸色值（`white` 是 Tailwind 内置色，且通过透明度修饰符使用），未引入新 hex。设计规范 1.2 节的颜色说明是针对白色页面底的默认态，实际 Header 已为深色渐变底，适配本属必要——此处判定为**符合意图，通过**，但建议规范文档补充"渐变 Header 下按钮颜色适配"说明以避免歧义（低优先级，不开问题单）。

**判定：通过。**

### R2-2 二次确认 Dialog

**规范**：`max-w-sm`；标题含 `AlertTriangle text-destructive`；描述"此操作不可撤销"；确认按钮 `variant="destructive"`；取消按钮 `variant="outline"`；按钮区 `flex justify-end gap-3 mt-6`。

**源码（App.tsx 第 421–447 行）**：

- `DialogContent className="max-w-sm"` ✓
- `AlertTriangle className="w-5 h-5 text-destructive"` ✓，`aria-hidden="true"` ✓
- `DialogTitle` 含"重新上传将清空当前所有数据" ✓，`text-base font-semibold text-foreground flex items-center gap-2` ✓
- `DialogDescription` 含"此操作不可撤销" ✓，`text-sm text-muted-foreground mt-1` ✓
- 取消 `variant="outline"` ✓
- 确认 `variant="destructive"` ✓
- `DialogFooter className="flex justify-end gap-3 mt-6"` ✓

**判定：通过（全 10 项规范 checklist 均满足）。**

### R2-3 返回学员信息锚点

**规范**：区2 `<section>` 加 `id="step2-student-info"`；横幅内追加 Ghost Button `text-status-fail-fg`；点击平滑滚动。

**源码（App.tsx 第 491 行）**：
```tsx
<section aria-label="填写学员信息" id="step2-student-info">
```
id 存在 ✓。

**源码（App.tsx 第 519–534 行）**：
```tsx
<Button
  variant="ghost"
  size="sm"
  className="text-status-fail-fg ml-2"
  onClick={() =>
    document
      .getElementById("step2-student-info")
      ?.scrollIntoView({ behavior: "smooth" })
  }
>
  去填写学员信息 →
```
`variant="ghost"` ✓；`text-status-fail-fg` 语义类（无裸色值）✓；`scrollIntoView({ behavior: "smooth" })` ✓；`→` Unicode 箭头字符 ✓；横幅容器 `border-status-fail-border bg-status-fail-bg text-status-fail-fg` ✓。

**判定：通过。**

### R2 小结

R2 相关 checklist 项（R2-1 至 R2-10）全部通过，0 问题。

---

## 三、R4 — 批量编辑行多选视觉规范

### R4-1 Checkbox 纯 UI 列

**规范**：列宽 `w-10`（40px）；位置最左侧，不进 `COLUMNS` schema。

**源码（ResultTable.tsx 第 127–135 行）**：
```tsx
{hasSelection && (
  <th className="px-3 py-2 w-10 text-center" aria-label="全选">
    <Checkbox
      checked={allSelected ? true : someSelected ? "indeterminate" : false}
      ...
    />
  </th>
)}
```
`w-10` ✓；在 `COLUMNS.map()` 之前单独渲染 ✓；不进 schema ✓。

**判定：通过。**

### R4-2 Checkbox 三态

**规范**：全不选 → `false`；部分选 → `"indeterminate"`；全选 → `true`。

**源码（ResultTable.tsx 第 114–118 行）**：
```tsx
const allSelected = records.length > 0 && selectedCount === records.length;
const someSelected = selectedCount > 0 && !allSelected;
```
```tsx
checked={allSelected ? true : someSelected ? "indeterminate" : false}
```
逻辑：全不选（`selectedCount=0`）→ `false` ✓；部分（`someSelected=true`）→ `"indeterminate"` ✓；全选（`allSelected=true`）→ `true` ✓；`records.length === 0` 时 `allSelected` 为 `false`，checkbox 为 `false` ✓。

shadcn Checkbox `ui/checkbox.tsx` 使用 `@radix-ui/react-checkbox`，支持 `checked="indeterminate"` prop，三态原生支持。**判定：通过。**

### R4-3 选中行背景

**规范**：`bg-selected-row-bg`（中淡青），明显区别于 hover 的 `bg-secondary`（`180 42% 94%` vs 选中的 `180 42% 88%`，明度差 6%）。

**源码（ResultTable.tsx 第 161–166 行）**：
```tsx
const rowBg = isAmbiguous
  ? "bg-status-fail-bg"
  : isSelected
  ? "bg-selected-row-bg"
  : "bg-card hover:bg-editable-hover-bg";
```
选中态使用 `bg-selected-row-bg` 语义类 ✓；无裸色值 ✓。

但此处有一个**问题（见问题单 P4-1）**：规范要求 warn 行（字段缺失行）为优先级 3，应在视觉上被 selected 覆盖。然而当前实现中行背景的计算逻辑仅有三路分支（fail → selected → default），**缺少 warn 行态**——warn 行（即 `!r.phone || !r.examType || !r.subject` 的行）没有行级红/黄背景，行背景统一走 `bg-card`，这意味着 warn 行与普通行在视觉上无区分。这不是 R4 新引入的问题，但它与规范 2.2 节"行态优先级 fail>selected>warn>default"的完整描述不符（warn 行本应有 `bg-status-warn-bg` 黄底），且 R4 的行态层级实现中没有体现 warn 行底色。

**影响评估**：warn 行态缺失是既有问题，与 R4 此次实现无直接关联（R4 实现本身 selected 层级正确），但由于本次规范重申了完整层级优先级，应在此次走查中登记。

**R4-3 判定（R4 新增部分）：通过（`bg-selected-row-bg` 正确使用）。**
**附带问题 P4-1（warn 行底色缺失）：见问题单。**

### R4-4 fail 行选中后背景不被覆盖

**规范**：ambiguous 行被选中后，行背景保持红底 `bg-status-fail-bg`，不被 `bg-selected-row-bg` 覆盖。

**源码**：`isAmbiguous ? "bg-status-fail-bg" : isSelected ? "bg-selected-row-bg" : ...`

fail（isAmbiguous=true）优先于 selected（isSelected）✓。fail 行的 checkbox 加 `opacity-70` 弱化：
```tsx
className={cn(isAmbiguous && "opacity-70")}
```
规范第 2.2 节要求 `opacity-70`，源码完全匹配 ✓。**判定：通过。**

### R4-5 disabled 列在选中行内保持 `bg-disabled-bg`

**规范**：disabled 列（12/13）在选中行内仍保持 `bg-disabled-bg`，不被行选中色覆盖。

**源码（ResultTable.tsx 第 189–198 行）**：DISABLED_FIELDS 分支渲染 `EditableCell` 传 `editable={false}`；`EditableCell.tsx` 第 96–112 行：

```tsx
if (!editable) {
  return (
    <td className={cn(
      "...",
      rowFail
        ? "bg-status-fail-bg text-status-fail-fg"
        : "bg-disabled-bg text-disabled-fg border-disabled-border",
      ...
    )} ...>
    ...
    </td>
  );
}
```

对于置灰列，`rowFail` 为 `false` 时始终走 `bg-disabled-bg`，`<td>` 的 CSS 背景优先级高于 `<tr>` 行背景（specificity：element selector 相同，后者 className 由 Tailwind 生成，`<td>` 的类应覆盖 `<tr>` 的类）。

**潜在问题（P4-2，P2 级）**：当行被选中（`isSelected=true`）时，`<tr>` 携带 `bg-selected-row-bg`，`<td>` 携带 `bg-disabled-bg`。Tailwind 的 `bg-*` 类都生成 `background-color` 属性，同级选择器下后声明的 CSS 规则胜出。`<tr>` 和 `<td>` 是不同元素，`<td>` 的 `background-color` 默认会覆盖 `<tr>` 的继承值——对于 `background-color`，该属性**不被继承**，子元素 `<td>` 有自己的 `bg-disabled-bg` 声明，因此在 CSS 正常规则下 `<td>` 的底色应生效并覆盖 `<tr>` 的底色。

从静态分析看：CSS 层级上 `<td className="bg-disabled-bg">` 的 background-color 优先于 `<tr className="bg-selected-row-bg">`（background-color 不继承，td 有自己的显式声明），理论上符合规范。但 **EditableCell 的 disabled 分支仅在 `rowFail=false` 时加 `bg-disabled-bg`**，当 `rowFail=true`（fail 行的 disabled 列）时已走另一分支。选中且非 fail 的行中 disabled 列，只要 `<td>` 有 `bg-disabled-bg` 就会覆盖 `<tr>` 的 `bg-selected-row-bg`，理论可行。但此路径需要在浏览器中确认渲染（静态分析无法 100% 排除 Tailwind class 合并问题）。

由于静态分析无法完全确认浏览器渲染结果，此处登记为 P2 问题需前端在浏览器中确认一次，可用 DevTools 检查选中行的 disabled 列背景色是否为 `hsl(180 8% 93%)` 而非 `hsl(180 42% 88%)`。

**R4-5 判定：理论通过，登记 P2 待浏览器确认（P4-2）。**

### R4-6 操作栏出现条件

**规范**：`selectedCount > 0` 时，操作栏在 ResultTable 上方出现；背景 `bg-secondary border border-border rounded-md`；文案"已选 N 行 + 两个 outline 按钮"。

**源码（StudentCard.tsx 第 217–239 行）**：
```tsx
{selectedCount > 0 && (
  <div className="mb-2 px-4 py-2 bg-secondary border border-border rounded-md flex items-center justify-between gap-4 transition-all duration-150">
    <span className="text-sm font-medium text-secondary-foreground">
      已选 {selectedCount} 行
    </span>
    <div className="flex gap-2">
      <Button variant="outline" size="sm" onClick={...}>批量编辑考试类型</Button>
      <Button variant="outline" size="sm" onClick={...}>批量编辑科目</Button>
    </div>
  </div>
)}
```

`selectedCount > 0` 条件渲染 ✓；`bg-secondary border border-border rounded-md` ✓；`text-secondary-foreground` ✓；两按钮均 `variant="outline" size="sm"` ✓；`gap-4 flex items-center justify-between` 布局 ✓；位于 `<ResultTable>` 之前 ✓。

**注意**：规范要求动画 `animate-in slide-in-from-top-1 duration-150`，源码使用 `transition-all duration-150` 但缺少 `animate-in slide-in-from-top-1`。`animate-in` 是 `tailwindcss-animate` 插件提供的动效类，需确认项目是否已安装该插件。若未安装，`animate-in slide-in-from-top-1` 不生效，操作栏直接闪出而非滑入。**此处登记为问题 P4-3（P2 级）**。

`selectedCount === 0` 时条件渲染不存在（DOM 移除），不会出现"已选 0 行"✓。**R4-6 核心判定：通过；动画问题另列 P4-3。**

### R4-7 操作栏文案实时更新

`selectedCount` 是从 `selectedRows.size` 直接派生的，`已选 {selectedCount} 行` 随 state 变化实时渲染 ✓。**判定：通过。**

### R4-8 取消全选后操作栏消失

`{selectedCount > 0 && (...)}` 条件渲染，`selectedCount=0` 时整个 div 从 DOM 移除，不会出现"已选 0 行"文案 ✓。**判定：通过。**

### R4-9 两个操作按钮的 variant

`variant="outline" size="sm"` ✓，与"批量填写考试类型/科目"整学员按钮样式统一 ✓。**判定：通过。**

### R4-10 操作栏背景无裸色值

`bg-secondary border border-border` 均为语义类 ✓，无任何 hex 或 rgb ✓。**判定：通过。**

### R4-11 Checkbox focus ring

**源码（ui/checkbox.tsx 第 13–14 行）**：
```tsx
"... focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ..."
```
`ring-ring` 即青绿主色 `--ring`，键盘 Tab 可到达 ✓。**判定：通过。**

### BulkRowDialog 视觉审查

`BulkExamTypeDialog` 和 `BulkSubjectDialog` 复用 shadcn Dialog，`max-w-sm` ✓；`DialogTitle` 文字清晰 ✓；取消按钮 `variant="ghost"` ✓；确认按钮 `variant="default"` ✓；`Input` 标准 shadcn 组件无裸色值 ✓；候选下拉列表 `border-border bg-card shadow-card hover:bg-secondary` 均语义类 ✓。**判定：通过。**

---

## 四、R1 — Step3 只读/可编辑列视觉分层

### R1-1 列 1/2/6/9 不可进入编辑态

**核对路径**：`ResultTable.tsx` 对 `!col.editable` 的处理（第 203–239 行）：直接渲染 `<td>`，不使用 `EditableCell`，不响应点击，不产生 Input。

`col.editable` 来自 `vertical-schema.ts`（CLAUDE.md 铁律 2，单一来源）。前端注释明确标注"列 1（学员姓名）/ 列 2（学员群名称）/ 列 6（课程名称）/ 列 9（学员手机号）：M4d 反馈1 改为 editable=false"。源码中非 DISABLED_FIELDS 且 `!col.editable` 的列直接走 `<td>` 渲染（不包裹 EditableCell），无 onClick 处理器 ✓。**判定：通过。**

### R1-2 列 1/2/6/9 背景为 `bg-card` 白底

**源码**：`!col.editable` 且非 courseName 分支（第 227–238 行）：
```tsx
<td className={cn(
  "px-3 py-2 text-sm text-foreground whitespace-nowrap",
  isAmbiguous && "text-status-fail-fg"
)} ...>
```
不含任何显式背景色类，继承 `<tr>` 的行背景。普通行（非 fail 非 selected）`<tr>` 为 `bg-card hover:bg-editable-hover-bg`。列 1/2/6/9 在普通行下继承 `bg-card`（白底）✓，与列 3/4/5 视觉一致 ✓。**判定：通过。**

### R1-3 列 1/2/6/9 不显示 `bg-disabled-bg`

只读列不进入 DISABLED_FIELDS（源码第 60 行：`const DISABLED_FIELDS = new Set(["studyRecordId", "docRecordId"])`），不会触发 `bg-disabled-bg` 分支 ✓。"只读"与"置灰禁用"视觉有区别 ✓。**判定：通过。**

### R1-4 列 12/13 仍为置灰态

DISABLED_FIELDS 包含 `studyRecordId`（列12）和 `docRecordId`（列13）✓，走 `EditableCell editable={false}` 分支，渲染 `bg-disabled-bg text-disabled-fg` ✓。**判定：通过。**

### R1-5/R1-6 可编辑 4 列（7/8/10/11）表头铅笔图标

**源码（ResultTable.tsx 第 62–63 行）**：
```tsx
const EDITABLE_FIELDS = new Set(["script", "status", "examType", "subject"]);
```
对应列 7（script）、列 8（status）、列 10（examType）、列 11（subject） ✓。

**源码（第 144–149 行）**：
```tsx
{EDITABLE_FIELDS.has(col.field) && (
  <Pencil
    className="w-3 h-3 inline ml-1 text-primary opacity-80"
    aria-hidden="true"
  />
)}
```
`text-primary opacity-80` ✓（规范 3.3 节最终方案：opacity-80 使对比度达 3.4:1 ✓）；`aria-hidden="true"` ✓；`w-3 h-3 ml-1` ✓；无裸色值 ✓。**判定：通过。**

### R1-7 可编辑列底色区分

列 7/8/10/11 走 `EditableCell editable={true}` 分支：有值时 `bg-card hover:bg-editable-hover-bg`（v2.3 规范），空值时 `bg-editable-bg`（琥珀黄）✓。与只读列白底（无 hover 变色）有可区分差异 ✓。**判定：通过。**

### R1-8 可编辑列点击可进入 Input

`EditableCell` 的 `handleClick` 在 `editable=true` 时触发进入编辑态 ✓，`editable=false` 时 `if (!editable) return` 无响应 ✓。**判定：通过。**

### R1-9 Step2 输入功能不受影响

R1 修改仅在 `vertical-schema.ts`（改 `editable: false`）和 `ResultTable.tsx` 渲染逻辑，与 `StudentInfoStep` 完全隔离，Step2 的 Input handler 路径（`handleInfoStudentNameChange` / `handleInfoGroupNameChange` / `handleInfoPhoneChange`）不受影响 ✓。**判定：通过。**

### R1 小结

R1 相关 checklist 项（R1-1 至 R1-9）全部通过，0 问题。

---

## 五、问题单

### 问题 P4-1（P1 级）— warn 行态（字段缺失行黄底）在 ResultTable 中未实现

**位置**：`ResultTable.tsx` 第 162–166 行，行背景逻辑。

**现状**：
```tsx
const rowBg = isAmbiguous
  ? "bg-status-fail-bg"
  : isSelected
  ? "bg-selected-row-bg"
  : "bg-card hover:bg-editable-hover-bg";
```
warn 行（`!r.phone || !r.examType || !r.subject`）没有行级背景处理，与普通行相同，走 `bg-card`。

**规范要求**（需求优化-视觉规范.md 第 2.2 节行态优先级表）：
- 优先级 3（warn）：`bg-status-warn-bg`（极淡黄底）；可被 selected 覆盖。
- 规范 3.4 节同样列出了 warn 行为优先级 3（高于 default，低于 selected）。

**期望**：将行背景判断扩展为四路：
```
isAmbiguous → bg-status-fail-bg
isSelected  → bg-selected-row-bg
isWarn（!phone || !examType || !subject）→ bg-status-warn-bg
default → bg-card hover:bg-editable-hover-bg
```
同时 `isWarn` 需从 record 数据派生并传入判断。

**影响**：warn 行黄底是用户识别"该行有缺失字段、导出后需补填"的核心视觉提示（区别于 ambiguous 红底的"阻止导出"），缺失后用户只能依靠单元格级别的 `bg-editable-bg` 琥珀黄区分，行级告警缺失会降低问题可发现性。

**严重度**：P1（体验严重受损，但不阻止功能使用）。

---

### 问题 P4-2（P2 级）— 选中行内 disabled 列背景覆盖关系待浏览器确认

**位置**：`ResultTable.tsx` 行背景逻辑 + `EditableCell.tsx` disabled 分支。

**现状**：`<tr className="bg-selected-row-bg">` + `<td className="bg-disabled-bg">`。CSS 背景不继承，`<td>` 有显式 `background-color`，理论上覆盖 `<tr>` 的行背景。但 Tailwind CSS 的 purge/生成顺序在某些场景（如 Vite HMR）可能导致类优先级与预期不符，需浏览器 DevTools 确认。

**期望**：前端用 DevTools 验证：选中一行，查看该行 disabled 列（列 12 或列 13）的计算样式 `background-color`，应为 `hsl(180 8% 93%)` 而非 `hsl(180 42% 88%)`。若不符，需给 disabled `<td>` 加 `!important` 或提升 specificity（如加 `td.` 前缀 CSS 规则）。

**严重度**：P2（视觉偏差，不影响功能；若确认浏览器表现正确则可关闭此问题）。

---

### 问题 P4-3（P2 级）— 操作栏滑入动画依赖 `tailwindcss-animate` 未确认是否安装

**位置**：`StudentCard.tsx` 第 218 行操作栏容器。

**现状**：容器有 `transition-all duration-150`，但规范要求 `animate-in slide-in-from-top-1 duration-150`（需 `tailwindcss-animate` 插件）。

**核对**：`tailwind.config.ts` 的 `plugins: []` 数组为空——**`tailwindcss-animate` 未在 Tailwind 插件中注册**，因此 `animate-in slide-in-from-top-1` 类不会生效（会被忽略）。操作栏目前是直接闪出而非滑入，无入场过渡动效。

**期望**：在 `tailwind.config.ts` 的 `plugins` 数组中添加 `require('tailwindcss-animate')`（或 import），并确保 `pnpm add -D tailwindcss-animate` 已执行。若不想引入新依赖，可将规范降级为"纯 CSS transition + max-height 折叠"方案，在容器上加 `max-h-0 opacity-0 overflow-hidden` → `max-h-12 opacity-100` 切换（需 JS 控制 class）。

**严重度**：P2（动效缺失不影响功能，操作栏出现/消失逻辑正常，仅视觉细节缺失）。

---

## 六、G4 走查 Checklist（需求优化专项）

> 对照 `需求优化-视觉规范.md` 第五节 Checklist，逐项判定。

### 5.1 反馈 2：重新上传 + 返回填写学员信息

| 编号 | 内容 | 判定 |
|------|------|------|
| R2-1 | `hasData` 时 Header 右上角显示 `<Button variant="outline" size="sm">` + `RotateCcw` 图标 | ✅ 通过 |
| R2-2 | 按钮默认态边框/文字/背景为语义类，无裸色值 | ✅ 通过（白色适配用 Tailwind `white/40` 修饰符，非 hex） |
| R2-3 | 按钮 hover 态（此处 Header 特殊处理为 `hover:bg-white/15`，与全站 outline hover 同原则） | ✅ 通过 |
| R2-4 | 点击"重新上传"弹出 Dialog，不直接清空数据 | ✅ 通过 |
| R2-5 | Dialog 标题有 `AlertTriangle` 红色图标 + "此操作不可撤销"文案 | ✅ 通过 |
| R2-6 | 确认按钮 `variant="destructive"`，取消 `variant="outline"` | ✅ 通过 |
| R2-7 | 红底白字对比度 ≥ 4.5:1（`hsl 0 72% 51%` 上白字约 4.8:1，规范已核验） | ✅ 通过 |
| R2-8 | 区3 "姓名为空"横幅内有"去填写学员信息 →"锚点按钮，颜色 `text-status-fail-fg` | ✅ 通过 |
| R2-9 | 点击锚点按钮平滑滚动到区2（`scrollIntoView({ behavior: "smooth" })`） | ✅ 通过 |
| R2-10 | 锚点按钮 focus 时显示 `ring-2 ring-ring`（Ghost Button 使用 shadcn 默认 focus-visible ring） | ✅ 通过 |

**R2 通过率：10/10（100%）**

### 5.2 反馈 4：批量多选

| 编号 | 内容 | 判定 |
|------|------|------|
| R4-1 | ResultTable 最左列是 Checkbox 列，列宽固定 `w-10`（40px） | ✅ 通过 |
| R4-2 | 表头全选 Checkbox 三态（空/半选/勾选）正确切换 | ✅ 通过 |
| R4-3 | 选中行背景变为 `bg-selected-row-bg`（中淡青，区别于 hover） | ✅ 通过 |
| R4-4 | fail 行选中后背景保持红底 `bg-status-fail-bg`，不被覆盖 | ✅ 通过 |
| R4-5 | disabled 列（12/13）在选中行内仍保持 `bg-disabled-bg` | ⚠ P2 待确认（理论正确，需浏览器核验，见 P4-2） |
| R4-6 | 选中 > 0 时，操作栏在 ResultTable 上方出现（"已选 N 行 + 两个 outline 按钮"） | ✅ 通过 |
| R4-7 | 操作栏文案"已选 N 行"随选中数量实时更新 | ✅ 通过 |
| R4-8 | 取消全部选中后，操作栏消失（DOM 移除） | ✅ 通过 |
| R4-9 | 两个操作按钮均为 `variant="outline" size="sm"` | ✅ 通过 |
| R4-10 | 操作栏背景 `bg-secondary`，边框 `border-border`，无裸色值 | ✅ 通过 |
| R4-11 | Checkbox focus ring 为青绿 `ring-ring` | ✅ 通过 |

**R4 通过率：10/11（90.9%），1 项 P2 待确认**
**附带问题（不在 R4 checklist 内但走查发现）：warn 行态 P1 未实现（P4-1），动画依赖未注册 P2（P4-3）**

### 5.3 反馈 1：只读/可编辑列视觉分层

| 编号 | 内容 | 判定 |
|------|------|------|
| R1-1 | 列 1/2/6/9 不可点击进入编辑态（点击无 Input 出现） | ✅ 通过 |
| R1-2 | 上述 4 列单元格背景为 `bg-card`（白底），与普通只读列 3/4/5 视觉一致 | ✅ 通过 |
| R1-3 | 上述 4 列不显示 `bg-disabled-bg`（只读与置灰禁用有视觉区分） | ✅ 通过 |
| R1-4 | 列 12/13 仍为置灰态 `bg-disabled-bg` | ✅ 通过 |
| R1-5 | 可编辑 4 列（7/8/10/11）表头有铅笔图标 `text-primary opacity-80` | ✅ 通过 |
| R1-6 | 铅笔图标颜色为 `text-primary`，无裸色值 | ✅ 通过 |
| R1-7 | 可编辑列有值时 `bg-card hover:bg-editable-hover-bg`，空值时 `bg-editable-bg` | ✅ 通过 |
| R1-8 | 点击可编辑列可进入 Input，点击只读列无响应 | ✅ 通过 |
| R1-9 | Step2 输入功能正常，不受 Step3 只读变更影响 | ✅ 通过 |

**R1 通过率：9/9（100%）**

---

## 七、汇总结论

### G4 门禁结论（M4d 需求优化专项）

| 反馈条 | 通过率 | P0 | P1 | P2 | 结论 |
|--------|--------|----|----|----|------|
| R2 — 重新上传 + 返回锚点 | 10/10（100%） | 0 | 0 | 0 | **通过** |
| R1 — 只读/可编辑列分层 | 9/9（100%） | 0 | 0 | 0 | **通过** |
| R4 — 行多选 | 10/11（90.9%） | 0 | 1（P4-1 warn行态） | 2（P4-2 disabled覆盖+P4-3 动画） | **有问题** |
| Token 落地（新增 2 个） | 全通过 | 0 | 0 | 0 | **通过** |

**整体 G4 checklist（新增 30 项）通过率：29/30（96.7%）**

**P0 项**：0，无阻止级问题。

**G4 放行判定**：本次 M4d 专项走查无 P0 问题。R4 存在 1 个 P1 问题（warn 行态黄底缺失）和 2 个 P2 问题（disabled 列选中覆盖待确认、操作栏动画插件未注册）。**建议前端修复 P4-1（P1 级，warn 行底色）后放行**；P4-2 和 P4-3 可在 M5 收尾时一并处理。

### 待前端处理问题列表

| 问题ID | 严重度 | 位置 | 内容 | 建议时机 |
|--------|--------|------|------|---------|
| P4-1 | **P1** | `ResultTable.tsx` 行背景逻辑 | warn 行（字段缺失）缺少 `bg-status-warn-bg` 黄底，行态层级不完整 | M4d 修复后放行 |
| P4-2 | P2 | `ResultTable.tsx` + `EditableCell.tsx` | 选中行内 disabled 列背景覆盖关系需浏览器 DevTools 确认 | M5 收尾确认 |
| P4-3 | P2 | `tailwind.config.ts` `plugins` 数组 | `tailwindcss-animate` 未注册，操作栏 `animate-in slide-in-from-top-1` 动效无法生效 | M5 收尾处理（或降级为 max-height transition 方案） |

---

*本报告为 M4d 视觉走查结果，问题回给前端修复；P4-3 若涉及是否引入新依赖，请 PM 确认优先级后再处理。*
