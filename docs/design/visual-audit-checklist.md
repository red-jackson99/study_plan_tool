# 课表转换工具 — 视觉走查执行表

> 版本：v1.1  日期：2026-07-18（M4b 追加第九组 WizardStepper、第十组 StudentInfoStep 走查项，共新增 18 项）
> 作者：ui-designer
> 依据：[theme-tokens.md](./theme-tokens.md)、[component-visual-spec.md](./component-visual-spec.md)（v1.1）、[需求变更-学员信息填写.md](../v2/需求变更-学员信息填写.md)
> G4 门禁（M4 原有组件）：**第一至第八组全部项判定为「通过」后方可放行**
> G4b 门禁（M4b 新增组件）：**第九、第十组全部项判定为「通过」后方可放行**
>
> **判定方式说明**
> - **静态核对**：读 `apps/converter/src/index.css`、`tailwind.config.ts`、组件 TSX，核对 CSS 变量名与 Tailwind 类名，无需运行浏览器。
> - **截图核对**：对照前端提供的状态截图，肉眼判断色差、间距、层级是否与规范一致。
> - **交互核对**：需在浏览器中触发该状态后截图，否则无法判定。
> - **对比度工具**：使用 WCAG 对比度计算器（如 https://webaim.org/resources/contrastchecker/）验证 HSL 配对。
>
> 每项格式：**期望（精确值）| 判定方式 | 严重度**
> 严重度：P0 阻止导出/业务错误 / P1 体验严重受损 / P2 视觉偏差轻微

---

## 第一组：Token 一致性（共 8 项）

### T-01 状态色无魔法数字

**期望**：`apps/converter/src/index.css` 的 `:root {}` 块中必须存在全部 17 个语义状态 token（`--editable-bg`、`--editable-border`、`--editable-fg`、`--editable-normal-bg`、`--editable-normal-border`、`--disabled-bg`、`--disabled-fg`、`--disabled-border`、`--status-fail-bg`、`--status-fail-border`、`--status-fail-fg`、`--status-fail-badge`、`--status-warn-bg`、`--status-warn-border`、`--status-warn-fg`、`--status-warn-badge`、`--status-ok-bg`、`--status-ok-border`、`--status-ok-fg`、`--status-ok-badge`）；组件 TSX 中不得出现任何形如 `#xxxxxx`、`rgb(...)`、`rgba(...)`、`hsl(...数字...)` 的魔法颜色值（`hsl(var(--...))` 形式不算）。

**判定方式**：静态核对。
1. 检索 `apps/converter/src/index.css` 确认上述 20 个变量（含 2 个 `editable-normal`）全部存在且值为纯 HSL 三元组（如 `45 100% 94%`，不含 `hsl()` 包装）。
2. 全局 grep `apps/converter/src/` 下所有 `.tsx`、`.ts` 文件，搜索 `#[0-9a-fA-F]`、`rgb(`、`rgba(`，期望 0 处命中。

**严重度**：P1

---

### T-02 无内置颜色替代语义 token

**期望**：组件 TSX 和 CSS 中不出现 Tailwind 内置颜色类（`bg-red-100`、`bg-yellow-50`、`bg-green-50`、`text-red-600`、`border-yellow-400` 等非语义类），所有状态色必须是 `bg-status-fail-*`、`bg-editable-*`、`bg-disabled-*`、`bg-status-warn-*`、`bg-status-ok-*` 中的语义类。

**判定方式**：静态核对。
全局 grep `apps/converter/src/` 搜索 `bg-red-`、`bg-yellow-`、`bg-green-`、`text-red-`、`text-yellow-`、`text-green-`、`border-red-`、`border-yellow-`、`border-green-`，期望 0 处命中。

**严重度**：P1

---

### T-03 Tailwind extend.colors 注册完整

**期望**：`apps/converter/tailwind.config.ts` 的 `extend.colors` 中必须注册以下 5 组语义色，且值形式为 `'hsl(var(--xxx))'`：
- `editable`：`bg`、`border`、`fg`
- `editable-normal`：`bg`、`border`
- `disabled`：`bg`、`fg`、`border`
- `status-fail`：`bg`、`border`、`fg`、`badge`
- `status-warn`：`bg`、`border`、`fg`、`badge`
- `status-ok`：`bg`、`border`、`fg`、`badge`

**判定方式**：静态核对。读 `tailwind.config.ts`，核对 `extend.colors` 的键值结构与 theme-tokens.md 第九节完全一致。

**严重度**：P1

---

### T-04 主色 HSL 值正确

**期望**：`--primary: 214 77% 42%`（中公蓝，对应 hsl(214,77%,42%)）；`--primary-foreground: 0 0% 100%`（白色）。

**判定方式**：静态核对。直接查 `index.css` `:root` 块。

**严重度**：P0（主色偏差会影响品牌一致性）

---

### T-05 暗色变量块存在（M4 次优先）

**期望**：`index.css` 中存在 `.dark {}` 块，包含与 `:root` 对应的同名变量（至少包含 `--background`、`--foreground`、`--primary`、`--status-fail-bg`、`--status-warn-bg`、`--editable-bg`、`--disabled-bg`）。允许 M4 暂不强制实现完整暗色，但若已实现必须验证变量存在且非空。

**判定方式**：静态核对。搜索 `index.css` 中 `.dark` 选择器，检查变量列表。

**严重度**：P2（M4 次优先）

---

### T-06 --radius 值正确且圆角档位正确

**期望**：`--radius: 0.5rem`（8px）；组件中只出现 `rounded-md`（6px ≈ radius-2px）和 `rounded-lg`（8px = radius），不出现 `rounded-sm`、`rounded-xl`、`rounded-full`（单元格等非预期位置）。

**判定方式**：静态核对。
1. 核对 `index.css` 中 `--radius`。
2. grep `apps/converter/src/` 搜索 `rounded-xl`、`rounded-2xl`、`rounded-full`（Button 类组件除外，Button 的 `rounded-full` 在 shadcn 内部，允许存在但不得在自写组件中使用）。

**严重度**：P2

---

### T-07 间距只用规定刻度

**期望**：组件中 `p-`、`px-`、`py-`、`gap-`、`m-`、`mx-`、`my-` 只出现 theme-tokens.md 第四节列出的刻度：1、2、3、4、6、8；不出现 `p-5`、`p-7`、`p-9`、`p-10`、`gap-5`、`gap-7` 等游离刻度（第三方 shadcn 内部除外）。

**判定方式**：静态核对。grep `apps/converter/src/components/` 目录（自写组件）中出现的间距类，排除 `components/ui/` 子目录。

**严重度**：P2

---

### T-08 字号只用规定档位

**期望**：自写组件 TSX 中 `text-` 字号类只出现 `text-xl`、`text-base`、`text-sm`、`text-xs`；不出现 `text-lg`、`text-2xl`、`text-3xl`（shadcn 内部除外）。

**判定方式**：静态核对。grep `apps/converter/src/components/` 排除 `components/ui/` 后检查 `text-lg`、`text-2xl`、`text-3xl`，期望 0 命中。

**严重度**：P2

---

## 第二组：UploadZone（共 5 项）

### U-01 默认态外框

**期望**：容器同时带有 `border-2 border-dashed border-border rounded-lg`，内边距 `p-8`，背景 `bg-card`。视觉上为灰色（`--border: hsl(220,14%,88%)`）虚线框，背景白色。

**判定方式**：截图核对 + 静态核对。
- 截图：默认空闲态截图中，外框为浅灰虚线，线宽视觉上约 2px，圆角约 8px，内部有充足留白（32px 内边距）。
- 静态：UploadZone.tsx 中核对这 4 个 Tailwind 类同时存在。

**严重度**：P2

---

### U-02 拖拽悬停态

**期望**：dragenter 触发后，外框变为 `border-primary`（蓝色虚线），背景变为 `bg-secondary`（`hsl(214,40%,93%)` 浅蓝），鼠标指针为 `cursor-copy`。不允许边框变实线（`border-dashed` 保持）。

**判定方式**：截图核对 + 静态核对。
- 截图：拖拽文件悬停时截图，确认框色变蓝、底色变浅蓝。
- 静态：dragenter 事件回调中动态追加 `border-primary bg-secondary` 并移除 `border-border`。

**严重度**：P1

---

### U-03 上传中 Loading 态

**期望**：触发上传/解析时，「选择文件」和「选择文件夹」按钮进入 `disabled` 状态，按钮内显示 `<Loader2 className="animate-spin" />`（lucide-react 图标），按钮不可点击，不显示 pointer 手型；上传区本体的拖拽事件暂停响应。

**判定方式**：截图核对。解析中状态截图确认按钮呈禁用样式（opacity 降低或灰化）且有旋转图标。

**严重度**：P1

---

### U-04 按钮为 outline variant

**期望**：「选择文件」「选择文件夹」两个按钮使用 shadcn `<Button variant="outline">`，视觉上为有边框的白底按钮（非实心主色蓝），不使用 `variant="default"` 或 `variant="ghost"`。

**判定方式**：静态核对。UploadZone.tsx 中 Button 的 variant 属性值为 `"outline"`。

**严重度**：P2

---

### U-05 图标颜色与尺寸

**期望**：上传图标（建议 lucide `UploadCloud` 或同类图标）颜色为 `text-muted-foreground`（`hsl(220,12%,46%)`），尺寸为 `w-10 h-10`（40px）。说明文字为 `text-sm text-muted-foreground text-center`。

**判定方式**：静态核对 + 截图核对。截图中图标颜色为中性灰，非蓝色非黑色。

**严重度**：P2

---

## 第三组：StudentCard（共 7 项）

### S-01 卡片容器样式

**期望**：卡片最外层容器同时带 `rounded-lg border border-border bg-card p-4 shadow-sm`。视觉上：圆角 8px，1px 浅灰边框，纯白背景（`--card: hsl(0,0%,100%)`），轻微投影（shadow-sm = `0 1px 2px rgba(0,0,0,0.05)`）。

**判定方式**：截图核对 + 静态核对（StudentCard.tsx）。

**严重度**：P2

---

### S-02 学员列表间距

**期望**：多张学员卡片的列表容器使用 `flex flex-col gap-6`（24px 间距），不使用 `gap-4`（16px）或 `gap-8`（32px）。

**判定方式**：静态核对。找到渲染学员卡片列表的父容器，核对 `gap-6`。

**严重度**：P2

---

### S-03 Badge 颜色与出现条件

**期望**：
- 「课程数」Badge：`<Badge variant="secondary">`（浅蓝灰底 `--secondary`），始终显示。
- 「失败数」Badge：`bg-status-fail-badge text-white text-xs`（实心红），**仅在失败数 > 0 时渲染**，为 0 时组件不存在于 DOM（非 `hidden`/`opacity-0`）。
- 「缺失数」Badge：`bg-status-warn-badge text-white text-xs`（实心琥珀黄），**仅在缺失数 > 0 时渲染**，逻辑同上。

**判定方式**：截图核对 + 静态核对。
- 截图①：有失败有缺失学员——三个 Badge 均可见，红 Badge 颜色为 `hsl(0,72%,51%)`、黄 Badge 为 `hsl(38,92%,50%)`。
- 截图②：无失败无缺失学员——只有课程数 Badge，无红/黄 Badge。
- 静态：`failCount > 0 && <Badge ...>` 条件渲染写法。

**严重度**：P1（失败 Badge 的可见性直接影响用户判断是否能导出）

---

### S-04 学员姓名与文件名层级

**期望**：学员姓名 `text-base font-semibold text-foreground`（16px 600）；文件名 `text-xs text-muted-foreground ml-2`（12px 灰色，在姓名右侧）。两者在同一行，文件名视觉上明显弱于姓名（字号差 4px + 颜色降灰）。

**判定方式**：截图核对 + 静态核对（StudentCard.tsx）。

**严重度**：P2

---

### S-05 批量填写 Dialog 触发与样式

**期望**：「批量填写考试类型/科目」按钮为 `<Button variant="outline" size="sm">`（小号外框按钮），带 `mt-2`；点击后弹出 shadcn `<Dialog>`，Dialog 标题格式为「批量填写 — {学员姓名}」，`text-base font-semibold`；说明文字 `text-sm text-muted-foreground`；确认按钮 `variant="default"`（主色蓝），取消按钮 `variant="ghost"`。

**判定方式**：截图核对 + 静态核对（StudentCard.tsx）。

**严重度**：P2

---

### S-06 批量填写 Dialog 覆盖说明

**期望**：Dialog 内说明文字完整包含「填写后将覆盖该学员所有行的考试类型和科目，已手动修改的行同样覆盖」，字号 `text-sm text-muted-foreground`，内容不可省略。

**判定方式**：静态核对（核对 TSX 中说明文字字符串与规范原文一致）。

**严重度**：P1（遗漏说明会导致用户误操作覆盖手填数据）

---

### S-07 页面背景与卡片背景可区分

**期望**：页面根元素背景 `bg-background`（`hsl(0,0%,98%)` 近白 #f9f9f9），卡片 `bg-card`（`hsl(0,0%,100%)` 纯白 #ffffff）。两者差值 2% 亮度，在正常显示器上能感知到页面底层偏灰、卡片偏白的层次感。若实现中使用了相同颜色（无层次），则为视觉问题。

**判定方式**：截图核对。截图中，卡片区域与页面背景之间应有可辨的明度差（即使微弱）。

**严重度**：P2

---

## 第四组：ResultTable（共 12 项）

### R-01 置灰列（列12、列13）视觉规范

**期望**：列 12（学习记录ID）和列 13（文档记录id）的每个单元格同时带 `bg-disabled-bg text-disabled-fg cursor-not-allowed select-none`。
- 视觉：背景 `hsl(220,14%,93%)` 浅灰（与 `--muted` 同值），文字 `hsl(220,10%,60%)` 中灰，无法选中，光标为禁止态。
- 与可编辑空值（黄底）的明确区分：置灰 = 冷灰色系（中性灰背景 + 灰字）；可编辑空值 = 暖琥珀黄色系（黄底 + 深棕字）——色相差 ≈ 180°，不可混淆。

**判定方式**：截图核对 + 静态核对（ResultTable.tsx 列 12、13 的单元格渲染）。
截图中置灰列与其他列有明显色相差异，不与黄色混淆。

**严重度**：P0（置灰列若可编辑会造成用户误填，且导出契约要求恒为空）

---

### R-02 可编辑空值 vs 置灰列的颜色区分量化

**期望**：
- 置灰列背景：`hsl(220,14%,93%)` → 十六进制约 `#E8EAED`（冷灰）
- 可编辑空值背景：`hsl(45,100%,94%)` → 十六进制约 `#FEF3C7`（暖黄）
- 两者色相差：220° vs 45° = 175°，极易区分；亮度接近（93% vs 94%），但色相迥异。

**判定方式**：截图核对。在同一行中同时存在置灰列（列12或13）和可编辑空值列（如列9手机号为空），两列颜色必须有明显色相差异（一灰一黄）。

**严重度**：P0

---

### R-03 可编辑有值单元格（editable-normal）

**期望**：可编辑且有内容的单元格背景 `bg-editable-normal-bg`（`hsl(214,40%,97%)` 极淡蓝，约 `#F0F5FC`），边框 `border border-editable-normal-border`（`hsl(214,50%,75%)` 中等蓝，约 `#7BAED4`），文字 `text-foreground`（深色）。与普通只读列（白底 `bg-card`）有可见区分，告知用户此列可编辑。

**判定方式**：截图核对 + 静态核对。截图中可编辑有值列（如列 6 课程名称有值时）背景微蓝，与纯白只读列有亮度/色相差。

**严重度**：P1

---

### R-04 失败行（ambiguous）整行优先级

**期望**：转换失败的行，**整行所有单元格**背景变为 `bg-status-fail-bg`（`hsl(0,86%,97%)` 极淡红，约 `#FEF2F2`）；课程名称单元格（列6）**额外**加 `border border-status-fail-border`（`hsl(0,72%,70%)` 浅红边框）。整行背景优先级**高于**置灰列的 `bg-disabled-bg`——即失败行的置灰列（列12、13）也应显示淡红底，而非灰底。失败行不显示 `hover:bg-secondary`（悬停态取消）。

**判定方式**：截图核对 + 静态核对。
- 截图：失败行的所有 13 列（包括列12、13）均为淡红底。
- 静态：行级容器上的 `bg-status-fail-bg` 是否能覆盖列级的 `bg-disabled-bg`（需确认 CSS 层级或 className 合并逻辑）。

**严重度**：P0（失败行整行标红是视觉优先级最高的告警信号）

---

### R-05 可编辑单元格 focus 态

**期望**：单击可编辑单元格后，切换为 shadcn `<Input>` 组件，focus 样式为 `ring-2 ring-ring ring-offset-2`（蓝色焦点环，`--ring: 214 77% 42%`），无裸光标态（即不允许直接在 `<td>` 上放 `contenteditable`）。失焦后还原为单元格视图（有值 → editable-normal，无值 → editable-empty）。

**判定方式**：截图核对（需点击单元格后截图）+ 静态核对（EditableCell.tsx 中 Input 的 className）。

**严重度**：P1

---

### R-06 Tooltip 在 editable-empty 单元格

**期望**：鼠标悬停在可编辑空值单元格（`editable-empty` 状态，即值为空）上，出现 shadcn `<Tooltip>` 显示「自动解析失败，请手动填写」，字号 `text-xs`。非空单元格不显示此 Tooltip。

**判定方式**：截图核对（悬停截图）+ 静态核对（EditableCell.tsx 中 Tooltip 的条件渲染 `value === '' && <Tooltip>`）。

**严重度**：P1

---

### R-07 话术列（列7）自动换行

**期望**：列 7（督学话术库）的单元格带 `whitespace-pre-wrap break-words min-w-[200px]`，内容较长时在列内换行显示，不出现横向截断（`overflow: hidden` + 单行显示）。

**判定方式**：截图核对（含话术内容的截图）+ 静态核对。

**严重度**：P1（话术内容被截断则无法校对完整话术）

---

### R-08 表头样式

**期望**：表头行带 `bg-muted text-muted-foreground text-xs font-medium`；单元格内边距 `px-3 py-2`。视觉上表头为浅灰底（`hsl(220,14%,93%)`）+ 中灰字，明显区别于数据行（数据行底色偏白/彩色）。无斑马纹（数据行奇偶不加交替背景色）。

**判定方式**：截图核对 + 静态核对（表头 `<tr>` 或 `<th>` 的 className）。

**严重度**：P2

---

### R-09 数据行悬停态限制

**期望**：数据行的 hover 态 `hover:bg-secondary` 仅适用于**非 fail、非 disabled** 的普通行。失败行（ambiguous）和置灰列的单元格悬停时不应改变背景色。

**判定方式**：静态核对。确认 fail 行上无 `hover:bg-secondary` 类，或行级条件渲染（`rowStatus === 'fail' ? '' : 'hover:bg-secondary'`）。

**严重度**：P2

---

### R-10 表格容器圆角与滚动

**期望**：表格最外层容器带 `rounded-lg border border-border overflow-hidden`，水平内容超宽时外层再套 `overflow-x-auto`，出现水平滚动条。单元格本身不单独设圆角（`rounded-none` 或不设）。

**判定方式**：截图核对（宽屏和窄屏各一张）+ 静态核对（ResultTable.tsx 外层 div 的 className）。

**严重度**：P2

---

### R-11 数据单元格内边距一致

**期望**：所有数据单元格（`<td>`）统一内边距 `px-3 py-2 text-sm`（左右 12px，上下 8px，14px 字号），不同列不得有不同内边距。

**判定方式**：静态核对。ResultTable.tsx 中数据 `<td>` 的基础 className。

**严重度**：P2

---

### R-12 可编辑空值单元格警示图标

**期望**：`editable-empty` 单元格右侧显示警示图标（规范建议 `⚠` Unicode 字符或 lucide `AlertTriangle` 小图标），颜色 `text-status-warn-badge`（`hsl(38,92%,50%)` 琥珀黄）。不允许仅靠背景色一种方式告知（色盲用户可能无法识别）。

**判定方式**：截图核对 + 静态核对（EditableCell.tsx 中 `editable-empty` 分支的图标渲染）。

**严重度**：P1（无障碍要求：不能仅靠颜色传递信息）

---

## 第五组：ExportBar（共 7 项）

### E-01 阻止态——容器背景

**期望**：存在任意 ambiguous 条目时，ExportBar 容器背景变为 `bg-status-fail-bg`（`hsl(0,86%,97%)` 极淡红），顶部边框 `border-t border-status-fail-border`（`hsl(0,72%,70%)` 浅红），替换默认的 `bg-card border-t border-border`。

**判定方式**：截图核对（有失败条目时的 ExportBar 截图）+ 静态核对（ExportBar.tsx 中的条件 className）。

**严重度**：P0

---

### E-02 阻止态——说明文字

**期望**：阻止态说明文字为「存在 N 条转换失败，请修正后再导出」，样式 `text-status-fail-fg text-sm font-medium`（深红，`hsl(0,65%,38%)`），N 是实际失败数量（动态）。

**判定方式**：截图核对 + 静态核对（ExportBar.tsx 中文字模板字符串与 Tailwind 类）。

**严重度**：P0

---

### E-03 阻止态——导出按钮禁用

**期望**：阻止态下所有导出按钮（「下载选中学员」「全部下载 ZIP」）均为 `<Button disabled>`，视觉上 `opacity-50 cursor-not-allowed`（shadcn 的 disabled 状态内置此效果），不可点击。

**判定方式**：截图核对 + 静态核对（确认 `disabled` prop 为 `true`，非仅视觉置灰）。

**严重度**：P0

---

### E-04 警告态——容器背景

**期望**：无失败、有警告（手机号/考试类型/科目缺失 > 0）时，容器背景 `bg-status-warn-bg`（`hsl(45,100%,95%)` 极淡黄）+ `border-t border-status-warn-border`（`hsl(38,92%,60%)` 琥珀边框）。导出按钮为 `<Button variant="default">`（正常蓝色可点击）。

**判定方式**：截图核对 + 静态核对。

**严重度**：P1

---

### E-05 警告态——警告摘要文字

**期望**：「N 条记录缺少手机号 / 考试类型 / 科目，导出后需在学习计划系统补填」，样式 `text-status-warn-fg text-sm`（深棕 `hsl(30,80%,28%)`）。N 动态填充实际缺失总数。

**判定方式**：截图核对 + 静态核对。

**严重度**：P1

---

### E-06 正常态——默认白色背景

**期望**：无失败无警告时，ExportBar 容器恢复 `bg-card border-t border-border`（白底，灰边框），无红色或黄色背景残留。

**判定方式**：截图核对（全部解析成功且无字段缺失时）。

**严重度**：P1

---

### E-07 ExportBar sticky 不遮挡内容

**期望**：ExportBar 带 `sticky bottom-0`，在页面滚动时固定在视口底部。表格内容区域底部需有足够 padding（不低于 ExportBar 高度 `min-h-[56px]`，建议 `pb-20`）防止最后几行被 ExportBar 遮挡。内边距为 `px-6 py-3`，按钮间距 `gap-3`。

**判定方式**：截图核对（长列表滚动后截图，确认表格最后一行完整可见）+ 静态核对（内容区域是否有底部 padding）。

**严重度**：P1

---

## 第六组：失败清单横幅 Alert（共 4 项）

### A-01 Alert 位置与触发条件

**期望**：失败清单横幅（shadcn `<Alert variant="destructive">`）位于 ResultTable 的**上方**，带 `mb-4`（距表格 16px 间距）；仅在该学员卡片内存在 ambiguous 条目时渲染，不存在时 DOM 中不得有此 Alert。

**判定方式**：截图核对（有/无失败两种状态各一张）+ 静态核对（FailAlert.tsx 的条件渲染）。

**严重度**：P1

---

### A-02 Alert 内容格式

**期望**：
- `<AlertTitle>`：「转换失败 — 以下条目无法识别课程类型，请修正原始课表后重新上传」
- `<AlertDescription>`：每条失败记录显示「行号 + 原始内容片段」，每条样式 `text-sm font-mono mt-1`（等宽字体方便对照）。

**判定方式**：截图核对 + 静态核对（核对 AlertTitle 文字与规范完全一致）。

**严重度**：P1

---

### A-03 失败条目折叠展开

**期望**：失败条目 ≤ 5 条时全部展开；> 5 条时前 5 条展开，第 6 条起用 `<Collapsible>` 折叠，折叠按钮文字为「展开查看全部 N 条」（N 为总失败数）；点击后展开全部。

**判定方式**：截图核对（构造 6 条以上失败数据时）+ 静态核对（Collapsible 组件的条件渲染阈值为 5）。

**严重度**：P2

---

### A-04 Alert 消失条件

**期望**：当用户修正编辑后（理论上通过重新上传覆盖，M4 若支持单行修正则修正后），失败数为 0 时，Alert 组件从 DOM 中移除（非 `opacity-0` 或 `hidden`）。

**判定方式**：交互核对（重新上传无失败文件后，Alert 消失）。

**严重度**：P1

---

## 第七组：缺失统计 Dialog（共 4 项）

### D-01 无警告直接下载不弹 Dialog

**期望**：点击「全部下载」时，若当前无任何字段缺失（手机号、考试类型、科目全部有值），直接触发文件下载，**不弹** Dialog。Dialog 组件的 `open` 状态在此场景始终为 `false`。

**判定方式**：交互核对（全字段完整时点击下载，确认无弹窗）。

**严重度**：P1（误弹 Dialog 会打断正常导出流程）

---

### D-02 有警告时弹 Dialog 并正确统计

**期望**：有任一字段缺失时弹出 Dialog，摘要分三行列出（仅显示 > 0 的项）：「手机号缺失 N 条」/「考试类型缺失 N 条」/「科目缺失 N 条」，数字与 ExportBar 警告态摘要中的数字一致，明细颜色 `text-status-warn-fg`（深棕 `hsl(30,80%,28%)`）。

**判定方式**：截图核对（弹出 Dialog 的截图）。

**严重度**：P1

---

### D-03 Dialog 按钮行为

**期望**：
- 「返回修正」按钮：`<Button variant="ghost">`，点击后关闭 Dialog，不触发下载。
- 「确认导出」按钮：`<Button variant="default">`（主色蓝），点击后关闭 Dialog 并执行文件下载。

**判定方式**：交互核对（分别点击两个按钮验证行为）+ 静态核对（按钮 variant 值）。

**严重度**：P1

---

### D-04 Dialog 标题与图标

**期望**：Dialog 标题「确认导出」，样式 `text-base font-semibold`；标题旁有警告图标（`text-status-warn-badge` 颜色，`w-5 h-5`）；摘要文字 `text-sm text-foreground`：「以下字段存在缺失，导出后需在学习计划系统手动补填：」。

**判定方式**：截图核对 + 静态核对。

**严重度**：P2

---

## 第八组：整体一致性（共 7 项）

### G-01 焦点态全局一致

**期望**：页面上所有可交互控件（Button、Input、Tooltip 触发元素等）获得键盘焦点时，均显示 `ring-2 ring-ring ring-offset-2`（蓝色焦点环，`--ring: 214 77% 42%`），不出现浏览器默认的蓝色/黑色 outline（应通过 shadcn 的 `focus-visible:ring-*` 覆盖）。

**判定方式**：交互核对（Tab 键遍历各控件，截图焦点态）。

**严重度**：P1

---

### G-02 页面标题字号

**期望**：页面标题（如「课表转换工具」或「转换结果」区块标题）使用 `text-xl font-semibold`（20px，600 字重）；区块标题（如学员姓名）用 `text-base font-semibold`（16px）；不混用。

**判定方式**：截图核对 + 静态核对（`App.tsx` 或顶层布局组件中标题元素的 className）。

**严重度**：P2

---

### G-03 shadcn 组件未过度自定义

**期望**：`apps/converter/src/components/ui/` 下的 shadcn 基础组件文件（button.tsx、badge.tsx、alert.tsx、dialog.tsx、input.tsx 等）只包含 shadcn CLI 生成的原始代码，不额外添加非规范的颜色/间距/圆角覆盖；定制通过 CSS 变量 + tailwind extend 完成，不在 shadcn 组件文件内硬编码。

**判定方式**：静态核对（快速浏览 `components/ui/*.tsx`，确认无异常内联样式或魔法颜色类）。

**严重度**：P1

---

### G-04 对比度：置灰列文字

**期望**：置灰文字 `hsl(220,10%,60%)` 在背景 `hsl(220,14%,93%)` 上的对比度约 3.2:1，满足 WCAG AA UI 元素标准（≥ 3:1，正文 ≥ 4.5:1）。置灰列内容是「恒为空」的列，没有实质文字内容需要阅读，UI 元素标准（3:1）合理。

**判定方式**：对比度工具核验。将 HSL 值转换后输入 WebAIM 对比度检查器，确认 ≥ 3.0:1。

**严重度**：P1

---

### G-05 对比度：可编辑空值文字

**期望**：深棕字 `hsl(30,80%,28%)` 在黄底 `hsl(45,100%,94%)` 上对比度约 5.4:1，满足 WCAG AA 正文标准（≥ 4.5:1）。

**判定方式**：对比度工具核验。

**严重度**：P1

---

### G-06 对比度：失败行文字

**期望**：深红字 `hsl(0,65%,38%)` 在极淡红底 `hsl(0,86%,97%)` 上对比度约 5.0:1，满足 WCAG AA 正文标准（≥ 4.5:1）。

**判定方式**：对比度工具核验。

**严重度**：P1

---

### G-07 无游离 CSS 类与内联 style

**期望**：`apps/converter/src/components/` 下自写组件 TSX 中，不出现 `style={{ ... }}` 内联样式块（除非是动态宽度等无法用 Tailwind 实现的极端情况，且必须有注释说明原因）；也不出现非 Tailwind、非 shadcn 的自定义 CSS class 名（即 `className` 中无 `xxx-custom`、`my-red-thing` 等游离类名）。

**判定方式**：静态核对。grep `apps/converter/src/components/`（排除 `ui/`）中的 `style={{`，期望 0 命中（或有注释说明的合理例外）。

**严重度**：P2

---

---

## 第九组（M4b 新增）：WizardStepper — 三步向导步骤指示器（共 5 项）

> 对应规范：component-visual-spec.md 第八-A 节

### W-01 三态视觉区分：completed / current / upcoming

**期望**：
- `completed` 态：`bg-primary text-primary-foreground`（实心主色蓝圆 + 白色勾号图标），步骤文字 `text-xs text-muted-foreground`。
- `current` 态：`bg-primary text-primary-foreground`（实心主色蓝圆 + 数字）+ 圆形外围 `ring-2 ring-ring ring-offset-2`（蓝色焦点环强调），步骤文字 `text-xs font-semibold text-foreground`（加粗深色）。
- `upcoming` 态：`border-2 border-border bg-card text-muted-foreground`（空心白圆 + 灰色数字），步骤文字 `text-xs text-muted-foreground`（灰色）。
- 三态圆形尺寸均为 `w-8 h-8 rounded-full`（32px 圆形）。

**判定方式**：截图核对（Step 2 激活时的 Stepper，此时 Step 1 = completed，Step 2 = current，Step 3 = upcoming）+ 静态核对（WizardStepper.tsx 中三个 step 的条件 className）。

**严重度**：P1（三态混淆会导致用户不知当前在哪步）

---

### W-02 连接线颜色随进度更新

**期望**：Step 1 → Step 2 之间的连接线，当 Step 1 已完成（currentStep >= 2）时颜色为 `bg-primary`（主色蓝）；否则为 `bg-border`（浅灰）。Step 2 → Step 3 之间的连接线，当 Step 2 已完成（currentStep >= 3）时变蓝，否则灰色。连接线高度 `h-0.5`（2px），在两圆之间水平延伸，两端边距 `mx-2`，与圆形垂直对齐（`mb-4` 下移使线与圆心平齐）。

**判定方式**：截图核对（分别在 Step 1、Step 2、Step 3 激活时各截图一张，确认连接线颜色正确）。

**严重度**：P2

---

### W-03 前进/后退按钮出现条件与样式

**期望**：
- Step 1：只显示「下一步」（`<Button variant="default">`，主色蓝），无「上一步」（DOM 中不存在该按钮）。
- Step 2：「上一步」（`<Button variant="outline">`）居左 + 「下一步」（`variant="default"`）居右；两步内容区底部行 `flex justify-between mt-6`。
- Step 3：「上一步」（`variant="outline"`）居左；无「下一步」（换成 ExportBar 的导出按钮，独立于 Stepper 导航按钮）。

**判定方式**：静态核对（WizardStepper.tsx 或各 Step 容器中按钮的条件渲染）+ 截图核对（三步各截图一张）。

**严重度**：P1

---

### W-04 Step 2「下一步」校验禁用态

**期望**：当 Step 2 存在任意学员姓名为空时，「下一步」按钮为 `<Button variant="default" disabled>`（`opacity-50 cursor-not-allowed`），按钮左侧（`mr-3`）显示提示文字 `text-xs text-status-fail-fg`：「请先填写所有学员姓名」。姓名全部填写后按钮立即恢复可用，提示文字消失。

**判定方式**：截图核对（批量模式下故意留空一个姓名，截图确认按钮禁用 + 红字提示）+ 交互核对（补填姓名后按钮恢复）。

**严重度**：P0（姓名为空是阻止级校验，Step2 必须拦截）

---

### W-05 Stepper 居中与整体间距

**期望**：WizardStepper 组件水平居中，外边距 `py-4 mb-6`（上下内边距 16px，距下方内容 24px）。步骤单元（圆 + 文字）竖向排列（`flex-col items-center gap-1`，间距 4px），同一步内圆与文字间距为 4px，清晰可读。整个 Stepper 宽度不超过内容区宽度。

**判定方式**：截图核对（确认 Stepper 不左对齐、不贴顶）+ 静态核对（WizardStepper.tsx 外层容器 className）。

**严重度**：P2

---

## 第十组（M4b 新增）：StudentInfoStep / StudentInfoForm — Step2 学员信息填写（共 13 项）

> 对应规范：component-visual-spec.md 第八-B 节

### I-01 单文件模式容器与标题

**期望**：单文件模式下，Step2 显示单条表单容器（`rounded-lg border border-border bg-card p-6 max-w-lg mx-auto`，居中、白卡片），顶部标题「学员信息填写」（`text-base font-semibold text-foreground mb-4`），标题下方文件名行（`text-sm text-muted-foreground mb-4`，前缀「文件：」）。

**判定方式**：截图核对 + 静态核对（StudentInfoFormSingle.tsx 容器 className）。

**严重度**：P2

---

### I-02 学员姓名 Label 必填星号样式

**期望**：学员姓名 Label 文字后跟 `*` 号，颜色 `text-status-fail-fg`（深红 `hsl(0,65%,38%)`），间距 `ml-0.5`（2px），字号继承 Label 的 `text-sm font-medium`。学员群名称 Label 无星号。

**判定方式**：截图核对 + 静态核对（StudentInfoFormSingle.tsx / StudentInfoFormBatch.tsx 中 Label 的渲染）。

**严重度**：P1

---

### I-03 姓名 Input 默认有值态

**期望**：姓名 Input 有派生默认值时，使用 shadcn `<Input>` 默认样式（`bg-background border-input`），无特殊底色，字号 `text-sm`；用户可点击编辑，聚焦后显示标准焦点环 `ring-2 ring-ring ring-offset-2`。

**判定方式**：截图核对（默认值已填入时的单文件 / 批量列表）。

**严重度**：P2

---

### I-04 姓名 Input 必填空态——红色边框（单文件模式）

**期望**：单文件模式下，学员姓名 Input 内容为空时，Input 边框变为 `border-status-fail-border ring-1 ring-status-fail-border`（红色边框）；Input 下方显示错误文字 `text-xs text-status-fail-fg mt-1`：「姓名为必填项，请填写」。错误提示在用户清空内容或文件名无法派生姓名时即时触发，不需要等到点击「下一步」。

**判定方式**：截图核对（清空姓名 Input 后截图，确认红框 + 错误文字）+ 静态核对（StudentInfoFormSingle.tsx 的错误态 className 逻辑）。

**严重度**：P0（姓名阻止级校验，需即时视觉反馈）

---

### I-05 姓名 Input 必填空态——红色边框（批量模式）

**期望**：批量模式列表中，任一行的学员姓名 Input 为空时，仅该行的姓名 Input 加 `border border-status-fail-border rounded-md`（红框）；该行整体**不**改变背景色（不整行变红，以免与 ResultTable 的失败行整行红混淆）；错误统计在列表顶部以 shadcn `<Alert variant="destructive">` 展示总数，Alert 样式 `py-2 text-sm mb-3`。

**判定方式**：截图核对（批量模式下留空一个姓名，截图确认：该行 Input 红框 + 行背景不变 + 顶部 Alert）+ 静态核对（StudentInfoRow.tsx 的条件 className 与 StudentInfoFormBatch.tsx 的顶部 Alert 条件渲染）。

**严重度**：P0

---

### I-06 批量 Alert 顶部错误统计

**期望**：批量模式下，当存在 N 个姓名为空时，列表上方显示 shadcn `<Alert variant="destructive">`，AlertTitle 文字：「{N} 个文件的学员姓名未填写，填写后方可进入下一步」，N 动态更新；无空姓名时 Alert 从 DOM 消失（非 `hidden`）。

**判定方式**：截图核对（有/无空姓名两种状态截图）+ 静态核对（StudentInfoFormBatch.tsx 中 Alert 的条件渲染与 N 的计算逻辑）。

**严重度**：P0

---

### I-07 群名 Input 空值无特殊样式

**期望**：单文件和批量模式下，学员群名称 Input 为空时**不显示红框、不显示错误文字**（群名为警告级，非阻止级），Input 使用默认 shadcn 样式，`placeholder="留空则跳过手机号提取"`（`text-muted-foreground`，12px 以内）。

**判定方式**：截图核对（群名为空时截图，确认 Input 无红边框）+ 静态核对（无错误态 className 施加在群名 Input 上）。

**严重度**：P1（群名空态若显示红框会误导用户认为是阻止项）

---

### I-08 手机号回显——提取成功态（单文件）

**期望**：手机号 Input（`readOnly`）有提取结果时，背景 `bg-editable-normal-bg`（`hsl(214,40%,97%)` 极淡蓝），边框 `border-editable-normal-border`，文字 `text-foreground`。Label 文字「学员手机号（从群名称自动提取）」，`text-sm font-medium`，无星号。视觉语义：有值、自动来源、只读但不置灰（Step3 可手改）。

**判定方式**：截图核对（群名称含手机号时，手机号回显框截图）。

**严重度**：P1

---

### I-09 手机号回显——提取失败态（单文件）

**期望**：手机号 Input（`readOnly`）无提取结果时，背景 `bg-editable-bg`（`hsl(45,100%,94%)` 琥珀黄），边框 `border-editable-border`，文字 `text-editable-fg`（深棕）；Input 右侧行内显示 `⚠` 字符或 lucide `AlertTriangle` 图标（`text-status-warn-badge text-xs`）。视觉语义：自动提取失败，Step3 可手填。不显示「自动解析失败，请手动填写」Tooltip（该提示留给 Step3 ResultTable 的 editable-empty 单元格），Step2 失败态靠黄底 + 图标传达即可。

**判定方式**：截图核对（群名称不含手机号时截图）。

**严重度**：P1

---

### I-10 手机号回显——批量列表（成功/失败两态）

**期望**：批量列表中手机号列每行独立显示回显态，规则与单文件相同（成功淡蓝，失败琥珀黄 + `⚠`）。手机号列单元格无 Input 控件（直接渲染 `<td>` 内联文本 + 状态底色），`px-3 py-2 text-sm`。同一列表中成功行和失败行可同时存在，视觉上两种状态明确区分。

**判定方式**：截图核对（部分文件含手机号、部分不含的批量列表截图，确认成功行淡蓝、失败行琥珀黄，色相差异清晰）。

**严重度**：P1

---

### I-11 群名实时联动手机号提取——过渡态

**期望**：群名 Input 失焦后（或 300ms 防抖），手机号回显区域在提取期间显示「提取中…」文字，颜色 `text-muted-foreground`，背景维持上一次结果态（不清空、不闪烁）；提取完成后平滑切换到成功态或失败态（底色改变，无跳动）。「提取中」状态无需 loading 旋转图标。

**判定方式**：交互核对（编辑群名后快速截图，或在 DevTools 中模拟延迟后确认过渡文字存在）。

**严重度**：P2

---

### I-12 批量列表列宽与滚动

**期望**：批量列表文件名列 `min-w-[160px]`，姓名列 `min-w-[120px]`，群名列 `min-w-[160px]`，手机号列 `min-w-[140px]`；列表容器 `overflow-y-auto max-h-[60vh]`，超过视口 60% 高度时纵向滚动，表头固定在顶部（`sticky top-0 bg-muted z-10`）；水平方向不出现滚动条（列宽之和不超过容器）。

**判定方式**：截图核对（超过 8 行的批量列表截图，确认纵向滚动条出现且表头不跟随滚动）+ 静态核对（列表容器与表头 className）。

**严重度**：P1（超长列表无滚动则无法完整操作所有学员）

---

### I-13 批量列表行独立性——逐行纠正互不干扰

**期望**：批量模式下，修改第 N 行的姓名/群名，只触发第 N 行的手机号重提，其他行的手机号回显保持原值不变。视觉上每行完全独立——一行处于红框错误态，其他行不受影响（无全局红背景、无其他行 Input 变色）。

**判定方式**：交互核对（修改一行群名，确认其他行手机号不变）+ 截图核对（其中一行姓名为空时，其他行 Input 正常）。

**严重度**：P1（串行干扰会严重破坏批量纠正的可用性）

---

## 汇总索引

| 编号 | 组 | 标题 | 判定方式 | 严重度 |
|------|----|------|----------|--------|
| T-01 | Token | 状态色无魔法数字 | 静态 | P1 |
| T-02 | Token | 无内置颜色替代语义 token | 静态 | P1 |
| T-03 | Token | Tailwind extend.colors 注册完整 | 静态 | P1 |
| T-04 | Token | 主色 HSL 值正确 | 静态 | P0 |
| T-05 | Token | 暗色变量块存在 | 静态 | P2 |
| T-06 | Token | --radius 值与圆角档位正确 | 静态 | P2 |
| T-07 | Token | 间距只用规定刻度 | 静态 | P2 |
| T-08 | Token | 字号只用规定档位 | 静态 | P2 |
| U-01 | UploadZone | 默认态外框 | 截图+静态 | P2 |
| U-02 | UploadZone | 拖拽悬停态 | 截图+静态 | P1 |
| U-03 | UploadZone | 上传中 Loading 态 | 截图 | P1 |
| U-04 | UploadZone | 按钮为 outline variant | 静态 | P2 |
| U-05 | UploadZone | 图标颜色与尺寸 | 静态+截图 | P2 |
| S-01 | StudentCard | 卡片容器样式 | 截图+静态 | P2 |
| S-02 | StudentCard | 学员列表间距 | 静态 | P2 |
| S-03 | StudentCard | Badge 颜色与出现条件 | 截图+静态 | P1 |
| S-04 | StudentCard | 学员姓名与文件名层级 | 截图+静态 | P2 |
| S-05 | StudentCard | 批量填写 Dialog 触发与样式 | 截图+静态 | P2 |
| S-06 | StudentCard | 批量填写 Dialog 覆盖说明 | 静态 | P1 |
| S-07 | StudentCard | 页面背景与卡片背景可区分 | 截图 | P2 |
| R-01 | ResultTable | 置灰列视觉规范 | 截图+静态 | P0 |
| R-02 | ResultTable | 置灰列 vs 可编辑空值颜色区分量化 | 截图 | P0 |
| R-03 | ResultTable | 可编辑有值单元格（editable-normal） | 截图+静态 | P1 |
| R-04 | ResultTable | 失败行整行优先级 | 截图+静态 | P0 |
| R-05 | ResultTable | 可编辑单元格 focus 态 | 截图+静态 | P1 |
| R-06 | ResultTable | Tooltip 在 editable-empty 单元格 | 截图+静态 | P1 |
| R-07 | ResultTable | 话术列自动换行 | 截图+静态 | P1 |
| R-08 | ResultTable | 表头样式 | 截图+静态 | P2 |
| R-09 | ResultTable | 数据行悬停态限制 | 静态 | P2 |
| R-10 | ResultTable | 表格容器圆角与滚动 | 截图+静态 | P2 |
| R-11 | ResultTable | 数据单元格内边距一致 | 静态 | P2 |
| R-12 | ResultTable | 可编辑空值警示图标 | 截图+静态 | P1 |
| E-01 | ExportBar | 阻止态——容器背景 | 截图+静态 | P0 |
| E-02 | ExportBar | 阻止态——说明文字 | 截图+静态 | P0 |
| E-03 | ExportBar | 阻止态——导出按钮禁用 | 截图+静态 | P0 |
| E-04 | ExportBar | 警告态——容器背景 | 截图+静态 | P1 |
| E-05 | ExportBar | 警告态——警告摘要文字 | 截图+静态 | P1 |
| E-06 | ExportBar | 正常态——默认白色背景 | 截图 | P1 |
| E-07 | ExportBar | sticky 不遮挡内容 | 截图+静态 | P1 |
| A-01 | Alert | 位置与触发条件 | 截图+静态 | P1 |
| A-02 | Alert | 内容格式 | 截图+静态 | P1 |
| A-03 | Alert | 失败条目折叠展开 | 截图+静态 | P2 |
| A-04 | Alert | 消失条件 | 交互 | P1 |
| D-01 | Dialog | 无警告直接下载不弹 Dialog | 交互 | P1 |
| D-02 | Dialog | 有警告时弹 Dialog 并正确统计 | 截图 | P1 |
| D-03 | Dialog | Dialog 按钮行为 | 交互+静态 | P1 |
| D-04 | Dialog | Dialog 标题与图标 | 截图+静态 | P2 |
| G-01 | 整体 | 焦点态全局一致 | 交互 | P1 |
| G-02 | 整体 | 页面标题字号 | 截图+静态 | P2 |
| G-03 | 整体 | shadcn 组件未过度自定义 | 静态 | P1 |
| G-04 | 整体 | 对比度：置灰列文字 | 工具核验 | P1 |
| G-05 | 整体 | 对比度：可编辑空值文字 | 工具核验 | P1 |
| G-06 | 整体 | 对比度：失败行文字 | 工具核验 | P1 |
| G-07 | 整体 | 无游离 CSS 类与内联 style | 静态 | P2 |
| W-01 | WizardStepper | 三态视觉区分 completed/current/upcoming | 截图+静态 | P1 |
| W-02 | WizardStepper | 连接线颜色随进度更新 | 截图 | P2 |
| W-03 | WizardStepper | 前进/后退按钮出现条件与样式 | 截图+静态 | P1 |
| W-04 | WizardStepper | Step2「下一步」校验禁用态 | 截图+交互 | P0 |
| W-05 | WizardStepper | Stepper 居中与整体间距 | 截图+静态 | P2 |
| I-01 | StudentInfoStep | 单文件模式容器与标题 | 截图+静态 | P2 |
| I-02 | StudentInfoStep | 姓名 Label 必填星号样式 | 截图+静态 | P1 |
| I-03 | StudentInfoStep | 姓名 Input 默认有值态 | 截图 | P2 |
| I-04 | StudentInfoStep | 姓名必填空态红框（单文件） | 截图+静态 | P0 |
| I-05 | StudentInfoStep | 姓名必填空态红框（批量） | 截图+静态 | P0 |
| I-06 | StudentInfoStep | 批量 Alert 顶部错误统计 | 截图+静态 | P0 |
| I-07 | StudentInfoStep | 群名空值无特殊样式 | 截图+静态 | P1 |
| I-08 | StudentInfoStep | 手机号回显提取成功态（单文件） | 截图 | P1 |
| I-09 | StudentInfoStep | 手机号回显提取失败态（单文件） | 截图 | P1 |
| I-10 | StudentInfoStep | 手机号回显批量列表（成功/失败） | 截图 | P1 |
| I-11 | StudentInfoStep | 群名联动手机号过渡态 | 交互 | P2 |
| I-12 | StudentInfoStep | 批量列表列宽与滚动 | 截图+静态 | P1 |
| I-13 | StudentInfoStep | 批量行独立性逐行纠正 | 交互+截图 | P1 |

**共 72 项**（原 54 项 + M4b 新增 18 项：WizardStepper 5 项 + StudentInfoStep 13 项）。

---

## P0 项速查（阻止导出/最高优先级，共 11 项）

> M4b 新增 4 项 P0（W-04 / I-04 / I-05 / I-06）

| 编号 | 所属里程碑 | 说明 |
|------|-----------|------|
| T-04 | M4 | 主色 HSL 值正确 |
| R-01 | M4 | 置灰列视觉规范（恒为空列不可编辑） |
| R-02 | M4 | 置灰列 vs 可编辑空值颜色区分量化 |
| R-04 | M4 | 失败行整行背景优先级最高 |
| E-01 | M4 | ExportBar 阻止态容器背景 |
| E-02 | M4 | ExportBar 阻止态说明文字 |
| E-03 | M4 | ExportBar 阻止态导出按钮禁用 |
| W-04 | M4b | Step2「下一步」校验禁用态（姓名空时不可进入 Step3） |
| I-04 | M4b | 姓名必填空态红框 + 错误文字（单文件模式） |
| I-05 | M4b | 姓名必填空态红框（批量模式，行级 Input + 顶部 Alert） |
| I-06 | M4b | 批量 Alert 顶部错误统计动态更新 |

P0 项任一未通过，视觉走查结论为**不通过**：
- M4 G4 门禁：P0 项 T-04、R-01、R-02、R-04、E-01、E-02、E-03 任一未通过不放行。
- M4b G4b 门禁：P0 项 W-04、I-04、I-05、I-06 任一未通过不放行。
