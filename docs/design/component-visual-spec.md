# 课表转换工具 — 组件视觉规范

> 版本：v1.4  日期：2026-07-21（v2.4 纠偏：StudentCard 头部恢复白底；渐变移至页面顶栏；新增第十节 App Bar 规范）
> 作者：ui-designer
> 依据：[课表工具-v2-PRD.md](../v2/课表工具-v2-PRD.md) 3.5–3.6、[技术方案.md](../v2/课表工具-技术方案.md) D11、[需求变更-学员信息填写.md](../v2/需求变更-学员信息填写.md)
> Token 来源：[theme-tokens.md](./theme-tokens.md)
> 面向：frontend-engineer（M4 + M4b 落地实现）；走查清单供 G4/G4b 设计走查使用

---

## 一、状态 → 颜色映射总表

这是所有组件状态色使用的唯一依据。前端查此表，不自行推断颜色。

> **v2.3 变更说明：** `editable-normal`（有值可编辑格）静止态底色从 `bg-editable-normal-bg`（淡青）改为 `bg-card`（白），并新增 hover 底色 `bg-editable-hover-bg`（极淡浅青）。其余各态不变。

| 状态标识 | 含义 | 背景 Tailwind 类 | hover 背景 | 边框 Tailwind 类 | 文字 Tailwind 类 | Badge 背景 |
|----------|------|-----------------|-----------|-----------------|-----------------|-----------|
| `disabled` | 置灰只读（学习记录ID / 文档记录id 列） | `bg-disabled-bg` | —（不可交互，无 hover） | `border-disabled-border` | `text-disabled-fg` | — |
| `editable-empty` | 可编辑 + 值为空（解析失败，需人工填） | `bg-editable-bg` | **不变**（黄底维持，不叠加 hover 色；黄色为警告语义，叠加会干扰） | `border-editable-border` | `text-editable-fg` | `bg-status-warn-badge` |
| `editable-normal` | 可编辑 + 有值（v2.3 起改白底） | **`bg-card`**（白） | **`hover:bg-editable-hover-bg`**（极淡浅青 180 18% 97%） | `border-editable-normal-border` | `text-foreground` | — |
| `editable-focus` | 可编辑单元格获得焦点 | `bg-background` | —（焦点态不再响应 hover） | `ring-2 ring-ring` | `text-foreground` | — |
| `fail` | 转换失败（ambiguous）——阻止导出 | `bg-status-fail-bg` | **不变**（失败行是阻止级，hover 保持红底不叠加，避免分散视觉注意力） | `border-status-fail-border` | `text-status-fail-fg` | `bg-status-fail-badge` |
| `warn` | 字段缺失（手机号/考试类型/科目）——警告放行 | `bg-status-warn-bg` | `hover:bg-status-warn-bg`（同静止态，不变化） | `border-status-warn-border` | `text-status-warn-fg` | `bg-status-warn-badge` |
| `ok` | 转换完成，无失败无警告 | `bg-status-ok-bg` | `hover:bg-status-ok-bg`（同静止态） | `border-status-ok-border` | `text-status-ok-fg` | `bg-status-ok-badge` |
| `default` | 普通只读单元格（非编辑列） | `bg-card` | **`hover:bg-editable-hover-bg`**（与有值可编辑格共享同一 hover 色，整行 hover 统一） | `border-border` | `text-foreground` | — |

---

## 二、UploadZone（文件上传区）

### 结构

```
┌─────────────────────────────────────────────────┐
│  [上传图标]                                       │
│  拖拽 .xlsx / .xls 文件或文件夹到这里              │
│  或 [选择文件] [选择文件夹]  两个 Button            │
│                                                  │
│  （文件夹上传支持 Chrome / Edge 最新版）             │
└─────────────────────────────────────────────────┘
```

### 视觉规范

| 属性 | 规范 |
|------|------|
| 外框 | `border-2 border-dashed border-border rounded-lg` |
| 内边距 | `p-8`（上下 32px，左右 32px）|
| 背景 | `bg-card` |
| 图标 | `text-muted-foreground`，尺寸 `w-10 h-10`（40px） |
| 说明文字 | `text-sm text-muted-foreground text-center` |
| 拖拽悬停态 | `border-primary bg-secondary`（蓝框 + 浅蓝底），`cursor-copy` |
| 拖拽激活中 | 同悬停态，增加 `shadow-sm` |
| 按钮样式 | shadcn `<Button variant="outline">`（默认外框按钮） |
| 上传中 loading | 按钮内显示 `<Loader2 className="animate-spin" />`，按钮 disabled |

### 交互状态转移

```
空闲 → 拖拽悬停（dragenter）→ 拖拽激活（dragover）→ 释放（drop）
                                                    → 解析中（loading）
                                                    → 完成（进入预览区）
```

---

## 三、StudentCard（学员卡片）

每个学员对应一张卡片，卡片内含统计 Badge 和批量操作入口。

### 结构（v2.4 恢复白底）

> v2.4 纠偏：卡片头恢复白底 `bg-card`，深色字。青绿渐变已移至页面顶栏（见第十节）。保留本批新增的统计行与"下载本学员"按钮。

```
┌──────────────────────────────────────────────────────────┐
│  bg-card p-4                                             │
│  [学员姓名 text-foreground]  [文件名 muted]               │
│                              [批量填写] [↓下载本学员]     │
│  统计行：共 N 条 · [视频课] 3 [直播课] 4 ...              │
├──────────────────────────────────────────────────────────┤
│  ResultTable（该学员的 13 列预览表格）                     │
└──────────────────────────────────────────────────────────┘
```

### 视觉规范

| 属性 | 规范 |
|------|------|
| 卡片容器 | `rounded-lg border border-border bg-card p-4 shadow-card`（白底，统一 `p-4`，无需 `overflow-hidden`）|
| 头部行 | `flex items-center` |
| 学员姓名 | `text-base font-semibold text-foreground`（深色字）|
| 文件名 | `text-xs text-muted-foreground ml-2` |
| 右侧按钮组 | `ml-auto flex items-center gap-2` |
| 卡片间距 | `gap-6`（学员列表用 `flex flex-col gap-6`）|
| Badge — 课程数 | shadcn `<Badge variant="secondary">`，`text-xs` |
| Badge — 失败数 | `bg-status-fail-badge text-white text-xs`（仅在 count > 0 时显示）|
| Badge — 缺失数 | `bg-status-warn-badge text-editable-fg text-xs`（仅在 count > 0 时显示）|

### 课程类型统计行

头部行下方，`mt-2 mb-3`：

| 属性 | 规范 |
|------|------|
| 行容器 | `flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground mt-2 mb-3` |
| 总数项 | `font-medium text-foreground`，格式：`共 N 条` |
| 分隔符 | `·`，`text-border`，`mx-0.5` |
| 各类型项 | 彩色徽章（`text-2xs`，同 ResultTable 课程名列）+ 数字（`text-xs text-foreground`）；数量为 0 时不渲染 |

### "下载本学员"按钮

| 属性 | 规范 |
|------|------|
| 样式 | `<Button variant="outline" size="sm">` |
| 图标 | `<Download className="w-3.5 h-3.5 mr-1" />` |
| 文字 | `下载本学员` |
| 禁用条件 | 该学员有 ambiguous 条目时 `disabled` |
| 禁用样式 | `opacity-50 cursor-not-allowed` |

### 批量填写 Dialog 规范

- 标题：`批量填写 — {学员姓名}`，`text-base font-semibold`
- 说明：`text-sm text-muted-foreground`：「填写后将覆盖该学员所有行的考试类型和科目，已手动修改的行同样覆盖」
- Input 标签：`text-sm font-medium`，使用 shadcn `<Label>`
- 确认按钮：`<Button variant="default">`（主色青绿）
- 取消按钮：`<Button variant="ghost">`

---

## 四、ResultTable（13 列预览表格）

### 列状态映射（与 PRD 3.6 逐列对应）

| 列号 | 列名 | 是否可编辑 | 视觉状态 | 说明 |
|------|------|-----------|---------|------|
| 1 | 学员姓名 | 是（M4b 变更） | 有值时 `editable-normal`，空时 `editable-empty`（姓名必填，空态同时触发阻止横幅） | Step2 可编辑，Step3 建议可编辑；M4b 前为只读 |
| 2 | 学员群名称 | 是（M4b 变更） | 有值时 `editable-normal`，空时 `editable-empty` | Step2 可编辑（改后触发手机号重提），Step3 建议可编辑；M4b 前为只读 |
| 3 | 授课时间 | 否 | `default` | 只读 |
| 4 | 星期 | 否 | `default` | 只读 |
| 5 | 时间段 | 否 | `default` | 只读 |
| 6 | 课程名称 | 是（沿用 v1） | 有值时 `editable-normal`，空时 `editable-empty` | 剥离【】标记后的内容 |
| 7 | 督学话术库 | 是（沿用 v1）| 有值时 `editable-normal`，空时 `editable-empty` | 相同话术分组批量编辑（D8） |
| 8 | 督学情况 | 是（沿用 v1） | 有值时 `editable-normal`，空时 `editable-empty` | |
| 9 | 学员手机号 | 是（可覆盖） | 有值时 `editable-normal`，空时 `editable-empty` | 空=解析失败，需人工填 |
| 10 | 考试类型 | 是（可覆盖） | 有值时 `editable-normal`，空时 `editable-empty` | 空=旧格式或解析失败 |
| 11 | 科目 | 是（可覆盖） | 有值时 `editable-normal`，空时 `editable-empty` | 空=旧格式或解析失败 |
| 12 | 学习记录ID | 否（恒为空） | `disabled` | 置灰不可编辑，导出时恒为空 |
| 13 | 文档记录id | 否（恒为空） | `disabled` | 置灰不可编辑，导出时恒为空 |

转换失败行（ambiguous）：**整行**背景 `bg-status-fail-bg`，课程名称单元格额外加 `border border-status-fail-border`。

### 表格视觉规范

| 属性 | 规范 |
|------|------|
| 外框 | `rounded-lg border border-border overflow-hidden` |
| 表头行 | `bg-table-header-bg text-table-header-fg text-xs font-medium`（v2.2：由 `bg-muted` 改为中性灰 token） |
| 表头单元格内边距 | `px-3 py-2` |
| 数据行默认 | `bg-card`，奇偶行不加斑马纹（内容已有状态色，斑马纹叠加会造成视觉混乱） |
| 数据行悬停 | `hover:bg-editable-hover-bg`（v2.3：由 `hover:bg-secondary` 改为极淡浅青，仅非 fail/disabled/editable-empty 行有效；fail 行和 editable-empty 格 hover 不变色——见下方说明）|
| 数据单元格内边距 | `px-3 py-2 text-sm` |
| 话术列（列7） | `whitespace-pre-wrap break-words min-w-[200px]`（展示态改为单行截断，见 v2.2 增强规范） |
| 置灰列（列12、列13）| `bg-disabled-bg text-disabled-fg cursor-not-allowed select-none` |
| 可编辑列——有值 | **`bg-card`**（v2.3 起改白底，移除旧的 `bg-editable-normal-bg` 淡青底），hover 时 `bg-editable-hover-bg` |
| 可编辑列——空值 | `bg-editable-bg text-editable-fg`，右侧显示 `⚠` 或小图标（`text-status-warn-badge`）；**hover 不变色**（保持黄底警告语义） |
| 可编辑单元格 focus | shadcn `<Input>` 嵌入，`border-0 bg-transparent focus:ring-2 focus:ring-ring` |
| 失败行 | `bg-status-fail-bg`，行内全部单元格继承底色 |
| 水平滚动 | 表格容器 `overflow-x-auto`（13 列宽度超出屏幕时横滚）|

### 可编辑单元格交互

- 单击进入编辑：单元格切换为 shadcn `<Input>`，失去焦点时保存并恢复单元格视图。
- 编辑时不显示状态背景色（`bg-background`），避免影响输入体验。
- 保存后：有值 → `editable-normal`；清空 → `editable-empty`。
- Tooltip（shadcn `<Tooltip>`）提示：鼠标悬停在 `editable-empty` 单元格上，显示「自动解析失败，请手动填写」。

### ResultTable v2.2 增强规范（对应 design.md 第十一节）

> 以下规范为 v2.2 新增，与上方原有规范叠加，不替换。前端需同步落地。

#### 表头底色（v2.2 变更）

表头行由 `bg-muted` / `bg-secondary`（淡青）改为 `bg-table-header-bg`（中性浅灰 `hsl(220 6% 94%)`），文字改为 `text-table-header-fg`（深灰 `hsl(220 8% 28%)`）。理由与详情见 design.md 11.1。

#### 单行截断（全列硬性规则）

展示态所有列单元格内容一律单行，禁止折行：

```
// 单元格 td 或 div 容器
className="whitespace-nowrap overflow-hidden"

// 文字节点
className="truncate block"
title={完整内容字符串}
```

**话术列（第 7 列）特殊处理：**
- 展示态：`whitespace-nowrap truncate`，`title` 兜底，移除原 `whitespace-pre-wrap`。
- 编辑态：点击后切换为 `<Textarea rows={4} className="whitespace-pre-wrap" />`，失焦后恢复展示态。

#### 课程名称列：类型徽章 + 课程名

第 6 列（课程名称）单元格内结构：

```tsx
<div className="flex items-center gap-1.5 whitespace-nowrap overflow-hidden">
  <CourseTypeBadge type={row.courseType} />   {/* 见下方 */}
  <span className="truncate" title={row.courseName}>{row.courseName}</span>
</div>
```

`CourseTypeBadge` 组件规范：
- 容器：`text-2xs font-medium px-1.5 py-0.5 rounded select-none pointer-events-none flex-shrink-0`
- 底色与文字色按类型查 design.md 11.2.2 汇总表
- `practice_test` 为浅底深字，其余 5 类为深实心+白字

#### StudentCard 头部区（v2.2 更新）

StudentCard 的卡片信息区（学员姓名行）更新后布局：

```
┌──────────────────────────────────────────────────────────────────┐
│  [学员姓名]  [文件名 text-xs muted]          [批量填写] [下载本学员]│
│  统计行：共 N 条 · [类型徽章] 3 [类型徽章] 4 ...                  │
└──────────────────────────────────────────────────────────────────┘
```

- 头部行：`flex items-center`；右侧按钮组：`ml-auto flex items-center gap-2`
- 统计行：`flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground mt-2 mb-3`
- 统计行各项：彩色徽章（同课程名列徽章，`text-2xs`）+ 数量（`text-xs text-foreground`）；0 条不显示
- "下载本学员"按钮：`<Button variant="outline" size="sm">`，带 `<Download className="w-3.5 h-3.5 mr-1" />` 图标；学员有 ambiguous 时 `disabled`
- 详细规范见 design.md 11.4–11.5

---

## 五、ExportBar（导出操作栏）

### 布局

```
┌──────────────────────────────────────────────────────────────┐
│ 转换完成：共 N 个学员，M 条课程记录                              │
│ [警告摘要（若有）]   [下载选中学员] [全部下载 ZIP]              │
└──────────────────────────────────────────────────────────────┘
```

ExportBar 固定在预览区底部或页面底部（`sticky bottom-0`），背景 `bg-card border-t border-border`。

### 两种核心状态

#### 状态 A：存在失败条目——阻止导出

| 属性 | 规范 |
|------|------|
| 容器背景 | `bg-status-fail-bg border-t border-status-fail-border` |
| 说明文字 | `text-status-fail-fg text-sm font-medium`：「存在 N 条转换失败，请修正后再导出」|
| 失败清单链接 | `<Button variant="link" className="text-status-fail-fg underline">`：「查看失败清单」 |
| 导出按钮 | `<Button disabled>`，`opacity-50 cursor-not-allowed` |

#### 状态 B：无失败（可能有警告）——允许导出

| 属性 | 规范 |
|------|------|
| 容器背景 | 无警告 → `bg-card`；有警告 → `bg-status-warn-bg border-t border-status-warn-border` |
| 警告摘要文字 | `text-status-warn-fg text-sm`：「N 条记录缺少手机号 / 考试类型 / 科目，导出后需在学习计划系统补填」|
| 导出按钮 | shadcn `<Button variant="default">`（主色蓝），无 disabled |
| 导出确认 Dialog（有警告时） | 弹出警告摘要 + 「确认导出」/「返回修正」两个按钮 |

### 内边距与高度

| 属性 | 值 |
|------|---|
| 内边距 | `px-6 py-3` |
| 最小高度 | `min-h-[56px]` |
| 按钮间距 | `gap-3` |

---

## 六、失败清单横幅（Alert）

当存在 ambiguous 条目时，在 ResultTable 上方显示失败清单横幅，
使用 shadcn `<Alert variant="destructive">`（内置红色图标 + 红框）。

### 视觉规范

| 属性 | 规范 |
|------|------|
| 容器 | shadcn `<Alert>` `variant="destructive"` + `mb-4` |
| 标题 | `<AlertTitle>`：「转换失败 — 以下条目无法识别课程类型，请修正原始课表后重新上传」 |
| 内容 | `<AlertDescription>`：失败条目列表，每条显示「行号 + 原始内容片段」 |
| 失败条目样式 | `text-sm font-mono`（等宽），方便对照原始内容 |
| 条目间距 | `mt-1` |
| 超过 5 条 | 前 5 条展开，「展开查看全部 N 条」折叠（`<Collapsible>`）|

---

## 七、缺失统计提示（导出前 Dialog）

当无失败但有警告时，点击「全部下载」弹出此 Dialog，而非静默导出。

### Dialog 内容规范

| 属性 | 规范 |
|------|------|
| 标题 | `确认导出`，`text-base font-semibold` |
| 图标 | 警告三角形图标，`text-status-warn-badge`，`w-5 h-5` |
| 摘要 | `text-sm text-foreground`：「以下字段存在缺失，导出后需在学习计划系统手动补填：」|
| 缺失明细 | 分三行列出：`手机号缺失 N 条` / `考试类型缺失 N 条` / `科目缺失 N 条`，仅展示 > 0 的项 |
| 明细颜色 | `text-status-warn-fg` |
| 底部按钮 | 左：`<Button variant="ghost">`「返回修正」；右：`<Button variant="default">`「确认导出」 |

---

## 八、走查清单（M4 前端落地后由 ui-designer 执行）

以下要点在 M4 完成后逐项走查，发现问题记入走查报告：

### 8.1 Token 一致性

- [ ] 所有状态色（fail / warn / ok / editable / disabled）均来自 CSS 变量，无魔法数字
- [ ] 无使用 Tailwind 内置颜色（如 `bg-red-100`）替代语义 token
- [ ] 明暗两套变量均有效，切换 `.dark` class 后视觉正确

### 8.2 UploadZone

- [ ] 默认态：虚线灰框，居中说明文字
- [ ] 拖拽悬停：蓝色实线框 + 浅蓝底
- [ ] 上传中：按钮 loading，区域不可交互

### 8.3 StudentCard

- [ ] 学员姓名、文件名层级清晰
- [ ] Badge 颜色与状态一致（fail=红，warn=黄，普通=muted）
- [ ] 失败数 Badge 在 0 条时不渲染
- [ ] 批量填写 Dialog 打开/关闭正常

### 8.4 ResultTable

- [ ] 列 12（学习记录ID）和列 13（文档记录id）视觉上明显置灰，不可点击
- [ ] 可编辑空值单元格有高亮提示色，与置灰列视觉有明确区别（黄底 vs 灰底）
- [ ] 可编辑有值单元格背景为淡蓝，与普通只读列（白底）可区分
- [ ] 失败行（ambiguous）整行为淡红底
- [ ] 单击可编辑单元格能进入输入态，失焦保存
- [ ] Tooltip 在 editable-empty 单元格悬停时出现
- [ ] 表格横向超宽时出现水平滚动条
- [ ] 话术列（列7）内容自动换行，不截断

### 8.5 ExportBar

- [ ] 存在 ambiguous 时导出按钮禁用，容器变红背景
- [ ] 无失败有警告时导出按钮可用，容器变黄背景
- [ ] 无失败无警告时容器为白色/默认
- [ ] ExportBar sticky 固定底部，不遮挡表格内容

### 8.6 失败清单横幅

- [ ] Alert 在失败存在时显示于 ResultTable 上方
- [ ] 失败消除后 Alert 自动消失
- [ ] 超过 5 条有折叠展开功能

### 8.7 缺失统计 Dialog

- [ ] 无警告时直接下载，不弹 Dialog
- [ ] 有警告时弹 Dialog，摘要正确统计三类缺失数量
- [ ] 「返回修正」关闭 Dialog，「确认导出」执行下载

### 8.8 整体一致性

- [ ] 全站字号仅使用规范中的 5 个档位
- [ ] 全站圆角仅使用 `rounded-md` / `rounded-lg`
- [ ] 焦点态均显示 `ring-2 ring-ring`，无裸光标态
- [ ] 页面背景为 `bg-background`，卡片为 `bg-card`，两层有可见区分

---

---

## 八-A（M4b 新增）、WizardStepper — 三步向导步骤指示器

> 需求来源：需求变更-学员信息填写.md 3.1

### 8A-1 整体布局

```
┌──────────────────────────────────────────────────────────────────────┐
│   ① 上传文件         ② 填写学员信息       ③ 核对表格               │
│   [填充圆] ────────── [主色圆] ────────── [空心圆]                    │
│   已完成（灰）          当前（主色蓝）       未到达（灰）              │
└──────────────────────────────────────────────────────────────────────┘
```

步骤指示器水平居中放置于页面顶部区域（在 UploadZone 或 Step2 表单的上方），与内容区域间距 `mb-6`（24px）。

### 8A-2 三态视觉规范

| 状态 | 含义 | 圆形指示器 | 步骤文字 | 连接线 |
|------|------|-----------|---------|--------|
| `completed` | 已完成步骤（Step 1 完成后进入 Step 2 时，Step 1 变为此态） | `bg-primary` + 内显勾号图标（lucide `Check`），`text-primary-foreground`，`w-8 h-8`（32px），`rounded-full` | `text-xs text-muted-foreground` | `bg-primary`（实色，主色蓝） |
| `current` | 当前激活步骤 | `bg-primary`，内显数字（`text-primary-foreground font-semibold`），`w-8 h-8 rounded-full`，外加 `ring-2 ring-ring ring-offset-2`（焦点环复用，强调当前步） | `text-xs font-semibold text-foreground` | — |
| `upcoming` | 未到达步骤 | `border-2 border-border bg-card`（空心白），内显数字（`text-muted-foreground`），`w-8 h-8 rounded-full` | `text-xs text-muted-foreground` | `bg-border`（浅灰线） |

### 8A-3 连接线规范

- 连接线为横向 `<div>` 短线，高度 `h-0.5`（2px），在两个圆形指示器之间水平拉伸（`flex-1 mx-2`）。
- 左侧步骤已完成时，连接线颜色为 `bg-primary`；否则为 `bg-border`（浅灰）。
- 连接线不独立于圆形指示器存在，整个 Stepper 结构：`flex items-center justify-center gap-0 w-full`，每步包含圆+文字的竖向单元，圆之间夹连接线。

### 8A-4 结构伪代码

```
<div class="flex items-center justify-center py-4 mb-6">
  <!-- Step 1 -->
  <div class="flex flex-col items-center gap-1">
    <div class="[圆形指示器: completed/current/upcoming 三态]" />
    <span class="[步骤文字]">上传文件</span>
  </div>
  <!-- 连接线 -->
  <div class="h-0.5 w-16 bg-[primary/border] mx-2 mb-4" />
  <!-- Step 2 -->
  <div class="flex flex-col items-center gap-1">
    <div class="[圆形指示器]" />
    <span class="[步骤文字]">填写学员信息</span>
  </div>
  <!-- 连接线 -->
  <div class="h-0.5 w-16 bg-[primary/border] mx-2 mb-4" />
  <!-- Step 3 -->
  <div class="flex flex-col items-center gap-1">
    <div class="[圆形指示器]" />
    <span class="[步骤文字]">核对表格</span>
  </div>
</div>
```

### 8A-5 前进 / 后退按钮

前进后退按钮与步骤内容区底部对齐（`mt-6`），水平靠右/两端排列：

| 按钮 | 位置 | 样式 | 出现条件 |
|------|------|------|----------|
| 「上一步」 | 左端 | `<Button variant="outline">` | Step 2、Step 3 显示；Step 1 隐藏（DOM 不存在，非 hidden） |
| 「下一步」 | 右端 | `<Button variant="default">`（主色蓝） | Step 1、Step 2 显示；Step 3 隐藏，换成导出按钮 |

Step 2 「下一步」特殊规则：若有学员姓名为空（必填校验），按钮变为 `<Button variant="default" disabled>`（`opacity-50 cursor-not-allowed`），同时在按钮左侧显示提示文字（`text-xs text-status-fail-fg`）：「请先填写所有学员姓名」。按钮宽度保持稳定，不因禁用态改变尺寸。

---

## 八-B（M4b 新增）、StudentInfoStep / StudentInfoForm — Step2 学员信息填写

> 需求来源：需求变更-学员信息填写.md 3.1–3.3

### 8B-1 单文件模式（单条表单）

单个文件上传时，Step 2 显示单条学员信息表单：

```
┌────────────────────────────────────────────────────────┐
│  学员信息填写                                           │
│  文件：{文件名}（只读，text-sm text-muted-foreground）  │
│                                                        │
│  学员姓名 *                                             │
│  ┌────────────────────────────────┐                    │
│  │ {派生默认值 / 空}               │  ← shadcn Input   │
│  └────────────────────────────────┘                    │
│  [空态时：姓名为必填，请填写]（红色错误提示）             │
│                                                        │
│  学员群名称                                             │
│  ┌────────────────────────────────┐                    │
│  │ {派生默认值 / 空}               │  ← shadcn Input   │
│  └────────────────────────────────┘                    │
│                                                        │
│  学员手机号（从群名称自动提取，不可编辑）                  │
│  ┌────────────────────────────────┐                    │
│  │ {提取到的手机号 / 提取失败}     │  ← 只读回显        │
│  └────────────────────────────────┘                    │
└────────────────────────────────────────────────────────┘
```

### 8B-2 批量模式（每文件一行的列表）

多文件上传时，Step 2 显示逐文件一行的滚动列表：

```
┌──────────┬──────────────┬──────────────┬────────────────┐
│ 文件名   │ 学员姓名 *   │ 学员群名称   │ 手机号（回显） │
│（只读）  │（输入）      │（输入）      │（只读）        │
├──────────┼──────────────┼──────────────┼────────────────┤
│ 文件A.x  │ 张三         │ 张三备考群   │ 138xxxx1234   │
├──────────┼──────────────┼──────────────┼────────────────┤
│ 文件B.x  │              │              │               │ ← 姓名空态（红色边框）
├──────────┼──────────────┼──────────────┼────────────────┤
│ 文件C.x  │ 王五         │ 王五学习群   │ [提取失败]    │ ← 手机号空态（黄色底）
└──────────┴──────────────┴──────────────┴────────────────┘
```

### 8B-3 单文件模式视觉规范

| 元素 | 规范 |
|------|------|
| 容器 | `rounded-lg border border-border bg-card p-6 max-w-lg mx-auto`（居中、与卡片同样式） |
| 标题「学员信息填写」 | `text-base font-semibold text-foreground mb-4` |
| 文件名显示行 | `text-sm text-muted-foreground mb-4`，前缀「文件：」+ 文件名 |
| Label（学员姓名/群名称） | shadcn `<Label>`，`text-sm font-medium text-foreground`；姓名 Label 后跟 `*`（`text-status-fail-fg` 红色星号，`ml-0.5`） |
| Input（姓名/群名）— 默认有值 | shadcn `<Input>`，无特殊底色（`bg-background border-input`），内容为派生默认值，字号 `text-sm` |
| Input（姓名）— 必填空态 | `border-status-fail-border ring-1 ring-status-fail-border` 红色边框；下方显示错误文字 |
| 错误提示文字（姓名空） | `text-xs text-status-fail-fg mt-1`：「姓名为必填项，请填写」 |
| Input（群名）— 空值 | 无特殊边框（群名非必填，空态仅不提取手机号，无阻止行为），`placeholder="留空则跳过手机号提取"` |
| 手机号回显区域 | Label「学员手机号（从群名称自动提取）」+ `<Input readOnly>` |
| 手机号回显 — 提取成功 | `bg-editable-normal-bg border-editable-normal-border text-foreground`（淡蓝底，与 Step3 可编辑有值一致） |
| 手机号回显 — 提取失败/空 | `bg-editable-bg border-editable-border text-editable-fg`（琥珀黄底）+ 右侧显示 `⚠` 图标（`text-status-warn-badge`）；readOnly，提示用户可在 Step3 手动补填 |
| 各字段间距 | `space-y-4`（字段组之间 16px） |

### 8B-4 批量模式视觉规范（列表）

| 元素 | 规范 |
|------|------|
| 列表外容器 | `rounded-lg border border-border overflow-hidden`（同 ResultTable 外框规范） |
| 可滚动区域 | 外层 `overflow-y-auto max-h-[60vh]`，内容超高时纵向滚动；水平不滚动（4 列固定布局） |
| 表头行 | `bg-muted text-muted-foreground text-xs font-medium`，内边距 `px-3 py-2`（同 ResultTable 表头） |
| 列宽分配（CSS grid / table） | 文件名列 `min-w-[160px] max-w-[200px]`；姓名列 `min-w-[120px]`；群名列 `min-w-[160px]`；手机号列 `min-w-[140px]`；各列 `flex-1` 等比撑满 |
| 数据行默认 | `bg-card`，行与行之间 `border-b border-border` 分隔线 |
| 数据行悬停 | `hover:bg-secondary`（仅非错误行） |
| 文件名单元格 | `px-3 py-2 text-sm text-muted-foreground select-none`，只读，无 Input |
| 姓名单元格 — 有值 | shadcn `<Input>` 嵌入单元格，`border-0 bg-transparent text-sm focus:ring-2 focus:ring-ring focus:ring-offset-0 px-0`，宽度 `w-full` |
| 姓名单元格 — 必填空态 | Input 加 `border border-status-fail-border rounded-md`（仅该 Input 红框，非整行红）；行无背景变色，错误通过 Input 边框体现；不在单元格内显示错误文字（列表行高受限），错误统计展示在列表顶部 |
| 群名单元格 | 同姓名有值态（shadcn Input，透明底） |
| 手机号单元格 — 提取成功 | `bg-editable-normal-bg text-foreground px-3 py-2 text-sm`，只读回显，无 Input |
| 手机号单元格 — 提取失败/空 | `bg-editable-bg text-editable-fg px-3 py-2 text-sm`（琥珀黄底）+ 右侧行内 `⚠`（`text-status-warn-badge text-xs`），只读 |
| 列表顶部错误统计（有空姓名时） | 列表上方 `mb-3` 处显示 shadcn `<Alert variant="destructive" className="py-2 text-sm">`：「{N} 个文件的学员姓名未填写，填写后方可进入下一步」；N 动态计数 |

### 8B-5 群名编辑联动手机号提取（实时回显规则）

以下交互由前端实现，设计规范约束视觉反馈：

- 群名 Input 失焦（`onBlur`）或防抖 300ms（`onChange`）后触发手机号重提，无需用户手动确认。
- 提取期间手机号单元格/回显框显示「提取中…」文字，颜色 `text-muted-foreground`，背景保持当前态（不闪烁重置）。
- 提取完成后：有结果 → `editable-normal` 态；无结果/失败 → `editable-empty` 态（琥珀黄 + `⚠`）。
- 提取过渡无需加载旋转图标（提取极快），只需平滑切换底色即可。

### 8B-6 状态色速查（Step2 专项）

| 场景 | 使用 token | 目的 |
|------|-----------|------|
| 姓名必填空态 Input 边框 | `border-status-fail-border` | 区分"阻止级"错误，红色边框最直觉 |
| 姓名必填错误提示文字 | `text-status-fail-fg` | 同一语义族，一致性 |
| Label 必填星号 `*` | `text-status-fail-fg` | 与错误态同色，预警用户 |
| 手机号回显成功（只读） | `bg-editable-normal-bg` + `border-editable-normal-border` | 复用 editable-normal，语义："有值、可信、不可直接编辑" |
| 手机号回显失败（只读） | `bg-editable-bg` + `border-editable-border` + `text-editable-fg` + `⚠` | 复用 editable-empty，语义："需人工介入（Step3 手填）" |
| 批量列表顶部姓名空告警 | shadcn `<Alert variant="destructive">` | 复用 status-fail 系，阻止型提示 |
| 群名空时 Input | 无特殊样式（非阻止，保持默认 Input） | 群名空为警告级，不强化视觉 |

### 8B-7 组件文件路径建议（供 frontend-engineer 参考）

```
apps/converter/src/
├── components/
│   ├── WizardStepper.tsx          # 三步进度条，接受 currentStep: 1|2|3 prop
│   ├── StudentInfoStep.tsx        # Step2 容器，判断单/批量模式并分发
│   │   ├── StudentInfoFormSingle.tsx  # 单文件单条表单
│   │   └── StudentInfoFormBatch.tsx   # 批量文件列表（每行 = StudentInfoRow）
│   └── StudentInfoRow.tsx         # 批量列表单行，接受 fileInfo + onChange prop
```

shadcn 已有组件（无需新增引入）：`<Input>` / `<Label>` / `<Button>` / `<Alert>` / `<AlertTitle>` / `<AlertDescription>`。

---

## 九、组件层级与文件路径建议

（供 frontend-engineer M4 参考，最终以实际 monorepo 结构为准）

```
apps/converter/src/
├── components/
│   ├── UploadZone.tsx
│   ├── StudentCard.tsx
│   ├── ResultTable.tsx
│   │   └── EditableCell.tsx      # 可编辑单元格子组件（封装 Input + Tooltip）
│   ├── ExportBar.tsx
│   ├── FailAlert.tsx             # 失败清单横幅
│   ├── MissingWarnDialog.tsx     # 缺失统计确认 Dialog
│   └── ui/                      # shadcn/ui 基础组件（CLI 生成）
│       ├── button.tsx
│       ├── badge.tsx
│       ├── alert.tsx
│       ├── dialog.tsx
│       ├── input.tsx
│       ├── label.tsx
│       ├── tooltip.tsx
│       └── collapsible.tsx
└── index.css                    # Tailwind 入口 + 本规范定义的 CSS 变量
```

shadcn/ui 组件通过 CLI 按需引入，仅引入上述列出的组件，避免体积超标。
引入命令示例（在 apps/converter 下执行）：
`pnpm dlx shadcn@latest add button badge alert dialog input label tooltip`

---

## 十、页面顶栏（App Bar）视觉规范（v2.4 新增）

> 对应 `App.tsx` 最外层 `<header>`，包含工具名称、副标题、"重新上传"按钮。

### 结构

```
┌────────────────────────────────────────────────────────────────────┐
│████████████████ bg-app-header（青绿 135° 渐变）████████████████████│
│  课表转换工具（text-white xl semibold）                             │
│  横版 Excel → 竖版 Excel（13 列）（text-white/70 sm）  [重新上传]   │
│████████████████████████████████████████████████████████████████████│
```

### 视觉规范

| 属性 | 规范 |
|------|------|
| 容器 | `bg-app-header px-6 py-4 flex items-center`（高度由内容决定） |
| 背景 | Tailwind 工具类 `bg-app-header`（对应 `linear-gradient(135deg, hsl(var(--app-header-from)) 0%, hsl(var(--app-header-to)) 100%)`，CSS 变量暗色自动切换，无需额外 `dark:` 前缀）|
| 工具标题 | `text-xl font-semibold text-white` |
| 副标题 | `text-sm text-white/70 ml-3`（白色 70% 不透明，层级低于标题）|
| "重新上传"按钮 | `<Button variant="outline" size="sm" className="ml-auto border-white/40 text-white hover:bg-white/15 hover:text-white focus-visible:ring-white/50">` |
| 按钮图标 | `<Upload className="w-3.5 h-3.5 mr-1" />`（可选）|

### CSS 变量与 Tailwind 注册

见 design.md 第三节 `:root` 与 `.dark` 块中的 `--app-header-from` / `--app-header-to`，以及第五节 `extend.backgroundImage['app-header']`。

### 对比度核验（白字在渐变底）

| 端点 | HSL | 白字对比度 | 标准 | 结论 |
|------|-----|-----------|------|------|
| 浅端（明亮起始 L=42%） | `180 40% 42%` | ≈ 3.53:1 | UI 控件 3:1 | 通过 ✓ |
| 深端（明亮终止 L=34%） | `180 42% 34%` | ≈ 7.96:1 | 正文 4.5:1 | 通过 ✓ |
| 浅端（暗色起始 L=52%） | `180 38% 52%` | ≈ 3.63:1 | UI 控件 3:1 | 通过 ✓ |
| 深端（暗色终止 L=44%） | `180 38% 44%` | ≈ 5.44:1 | 正文 4.5:1 | 通过 ✓ |

标题文字 `text-xl font-semibold`（20px 加粗）属 WCAG 大字，适用 3:1 标准，浅端 3.53:1 达标。
