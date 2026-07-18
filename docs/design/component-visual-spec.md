# 课表转换工具 — 组件视觉规范

> 版本：v1.0  日期：2026-07-18
> 作者：ui-designer
> 依据：[课表工具-v2-PRD.md](../v2/课表工具-v2-PRD.md) 3.5–3.6、[技术方案.md](../v2/课表工具-技术方案.md) D11
> Token 来源：[theme-tokens.md](./theme-tokens.md)
> 面向：frontend-prototyper（M4 落地实现）；走查清单供 M4 设计走查使用

---

## 一、状态 → 颜色映射总表

这是所有组件状态色使用的唯一依据。前端查此表，不自行推断颜色。

| 状态标识 | 含义 | 背景 Tailwind 类 | 边框 Tailwind 类 | 文字 Tailwind 类 | Badge 背景 |
|----------|------|-----------------|-----------------|-----------------|-----------|
| `disabled` | 置灰只读（学习记录ID / 文档记录id 列） | `bg-disabled-bg` | `border-disabled-border` | `text-disabled-fg` | — |
| `editable-empty` | 可编辑 + 值为空（解析失败，需人工填） | `bg-editable-bg` | `border-editable-border` | `text-editable-fg` | `bg-status-warn-badge` |
| `editable-normal` | 可编辑 + 有值（自动提取或已手填） | `bg-editable-normal-bg` | `border-editable-normal-border` | `text-foreground` | — |
| `editable-focus` | 可编辑单元格获得焦点 | `bg-background` | `ring-2 ring-ring` | `text-foreground` | — |
| `fail` | 转换失败（ambiguous）——阻止导出 | `bg-status-fail-bg` | `border-status-fail-border` | `text-status-fail-fg` | `bg-status-fail-badge` |
| `warn` | 字段缺失（手机号/考试类型/科目）——警告放行 | `bg-status-warn-bg` | `border-status-warn-border` | `text-status-warn-fg` | `bg-status-warn-badge` |
| `ok` | 转换完成，无失败无警告 | `bg-status-ok-bg` | `border-status-ok-border` | `text-status-ok-fg` | `bg-status-ok-badge` |
| `default` | 普通只读单元格（v1 原有 8 列中的非编辑列） | `bg-card` 或 `bg-background` | `border-border` | `text-foreground` | — |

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

### 结构

```
┌──────────────────────────────────────────────────────────┐
│ [学员姓名]  [文件名（muted）]                              │
│ [课程数 Badge] [失败数 Badge（fail）] [缺失数 Badge（warn）]│
│ [批量填写考试类型/科目  Button]                             │
├──────────────────────────────────────────────────────────┤
│  ↓ ResultTable（该学员的 13 列预览表格）                   │
└──────────────────────────────────────────────────────────┘
```

### 视觉规范

| 属性 | 规范 |
|------|------|
| 卡片容器 | `rounded-lg border border-border bg-card p-4 shadow-sm` |
| 学员姓名 | `text-base font-semibold text-foreground` |
| 文件名 | `text-xs text-muted-foreground ml-2` |
| 卡片间距 | `gap-6`（学员列表用 `flex flex-col gap-6`）|
| Badge — 课程数 | shadcn `<Badge variant="secondary">`，`text-xs` |
| Badge — 失败数 | `bg-status-fail-badge text-white text-xs`（仅在 count > 0 时显示）|
| Badge — 缺失数 | `bg-status-warn-badge text-white text-xs`（仅在 count > 0 时显示）|
| 批量填写按钮 | shadcn `<Button variant="outline" size="sm">`，`mt-2` |
| 批量填写 Dialog | shadcn `<Dialog>`，内含考试类型和科目两个 Input，底部确认/取消 |

### 批量填写 Dialog 规范

- 标题：`批量填写 — {学员姓名}`，`text-base font-semibold`
- 说明：`text-sm text-muted-foreground`：「填写后将覆盖该学员所有行的考试类型和科目，已手动修改的行同样覆盖」
- Input 标签：`text-sm font-medium`，使用 shadcn `<Label>`
- 确认按钮：`<Button variant="default">`（主色蓝）
- 取消按钮：`<Button variant="ghost">`

---

## 四、ResultTable（13 列预览表格）

### 列状态映射（与 PRD 3.6 逐列对应）

| 列号 | 列名 | 是否可编辑 | 视觉状态 | 说明 |
|------|------|-----------|---------|------|
| 1 | 学员姓名 | 否 | `default` | v1 原列，只读 |
| 2 | 学员群名称 | 否 | `default` | 只读；手机号从此列提取 |
| 3 | 授课时间 | 否 | `default` | 只读 |
| 4 | 星期 | 否 | `default` | 只读 |
| 5 | 时间段 | 否 | `default` | 只读 |
| 6 | 课程名称 | 是（沿用 v1） | 有值时 `editable-normal`，空时 `editable-empty` | 剥离【】标记后的内容 |
| 7 | 督学话术库 | 是（沿用 v1）| 有值时 `editable-normal`，空时 `editable-empty` | 相同话术分组批量编辑（D8） |
| 8 | 督学情况 | 是（沿用 v1） | 有值时 `editable-normal`，空时 `editable-empty` | |
| 9 | 学习记录ID | 否（恒为空） | `disabled` | 置灰不可编辑，导出时恒为空 |
| 10 | 学员手机号 | 是（可覆盖） | 有值时 `editable-normal`，空时 `editable-empty` | 空=解析失败，需人工填 |
| 11 | 考试类型 | 是（可覆盖） | 有值时 `editable-normal`，空时 `editable-empty` | 空=旧格式或解析失败 |
| 12 | 科目 | 是（可覆盖） | 有值时 `editable-normal`，空时 `editable-empty` | 空=旧格式或解析失败 |
| 13 | 文档记录id | 否（恒为空） | `disabled` | 置灰不可编辑，导出时恒为空 |

转换失败行（ambiguous）：**整行**背景 `bg-status-fail-bg`，课程名称单元格额外加 `border border-status-fail-border`。

### 表格视觉规范

| 属性 | 规范 |
|------|------|
| 外框 | `rounded-lg border border-border overflow-hidden` |
| 表头行 | `bg-muted text-muted-foreground text-xs font-medium` |
| 表头单元格内边距 | `px-3 py-2` |
| 数据行默认 | `bg-card`，奇偶行不加斑马纹（内容已有状态色，斑马纹叠加会造成视觉混乱） |
| 数据行悬停 | `hover:bg-secondary`（仅非 fail/disabled 行）|
| 数据单元格内边距 | `px-3 py-2 text-sm` |
| 话术列（列7） | `whitespace-pre-wrap break-words min-w-[200px]` |
| 置灰列（列9、列13）| `bg-disabled-bg text-disabled-fg cursor-not-allowed select-none` |
| 可编辑列——有值 | `bg-editable-normal-bg` |
| 可编辑列——空值 | `bg-editable-bg text-editable-fg`，右侧显示 `⚠` 或小图标（`text-status-warn-badge`） |
| 可编辑单元格 focus | shadcn `<Input>` 嵌入，`border-0 bg-transparent focus:ring-2 focus:ring-ring` |
| 失败行 | `bg-status-fail-bg`，行内全部单元格继承底色 |
| 水平滚动 | 表格容器 `overflow-x-auto`（13 列宽度超出屏幕时横滚）|

### 可编辑单元格交互

- 单击进入编辑：单元格切换为 shadcn `<Input>`，失去焦点时保存并恢复单元格视图。
- 编辑时不显示状态背景色（`bg-background`），避免影响输入体验。
- 保存后：有值 → `editable-normal`；清空 → `editable-empty`。
- Tooltip（shadcn `<Tooltip>`）提示：鼠标悬停在 `editable-empty` 单元格上，显示「自动解析失败，请手动填写」。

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

- [ ] 列 9（学习记录ID）和列 13（文档记录id）视觉上明显置灰，不可点击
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

## 九、组件层级与文件路径建议

（供 frontend-prototyper M4 参考，最终以实际 monorepo 结构为准）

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
