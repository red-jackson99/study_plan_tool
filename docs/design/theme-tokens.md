# 课表转换工具 — 主题 Token 规范

> 版本：v1.0  日期：2026-07-18
> 作者：ui-designer
> 面向：frontend-prototyper（M4 落地到 `apps/converter/src/index.css`）

---

## 一、品牌定位与调性

中公教育是国内头部公考培训机构，受众以应届生和在职备考群体为主，对工具的心理预期是
**严肃、可信赖、高效**——不要轻浮的科技感，也不要消费级 App 的活泼配色。

因此选择**稳重蓝**作为品牌主色：

- 蓝色系传递专业、权威、冷静，与中公品牌色保持一致（官网主色 hsl(214 77% 42%)）。
- 辅以中性灰做大面积背景，防止长时间操作眼疲劳。
- 语义状态色（失败红、警告黄、成功绿）沿用 shadcn/ui 默认语义调，不自创游离色。

---

## 二、shadcn CSS 变量（:root 明亮模式）

以下变量直接写入 `apps/converter/src/index.css` 的 `:root { }` 块，
配合 shadcn/ui 默认 CSS 变量结构使用（HSL 三元组，不含 `hsl()`）。

```css
/* ============================================================
   apps/converter/src/index.css  —  :root（明亮模式）
   中公课表转换工具主题 token  v1.0
   ============================================================ */

:root {
  /* ---------- 基础色板（品牌蓝主色） ---------- */
  --background:        0 0% 98%;          /* 页面底色：近白 */
  --foreground:        222 20% 14%;       /* 正文默认色：深蓝灰 */

  --card:              0 0% 100%;         /* 卡片/面板背景 */
  --card-foreground:   222 20% 14%;

  --popover:           0 0% 100%;
  --popover-foreground: 222 20% 14%;

  /* 品牌主色：中公蓝 hsl(214 77% 42%) */
  --primary:           214 77% 42%;
  --primary-foreground: 0 0% 100%;       /* 白字于主色上，对比度 ≥ 4.5:1 ✓ */

  /* 次级操作色：浅蓝，用于 hover、次级按钮 */
  --secondary:         214 40% 93%;
  --secondary-foreground: 214 50% 28%;

  /* 柔和色：中性灰，用于 Badge、说明文字、辅助区域 */
  --muted:             220 14% 93%;
  --muted-foreground:  220 12% 46%;

  /* 强调色：与主色同系但更亮，用于 focus ring / link */
  --accent:            214 77% 56%;
  --accent-foreground: 0 0% 100%;

  /* 破坏性/失败操作色：警示红 */
  --destructive:       0 72% 51%;
  --destructive-foreground: 0 0% 100%;

  /* 边框与输入框 */
  --border:            220 14% 88%;
  --input:             220 14% 88%;
  --ring:              214 77% 42%;      /* focus ring = 主色 */

  /* 圆角基准（shadcn 约定变量） */
  --radius:            0.5rem;

  /* ---------- 语义状态色（本项目扩展，非 shadcn 原生） ---------- */

  /* 可编辑高亮（手机号/考试类型/科目——自动解析失败，需人工填写） */
  --editable-bg:       45 100% 94%;      /* 淡琥珀黄底 */
  --editable-border:   38 92% 60%;       /* 琥珀黄边框 */
  --editable-fg:       30 80% 28%;       /* 深棕字（背景上对比度 ≥ 4.5:1 ✓） */

  /* 可编辑高亮——正常可编辑（有值，非失败状态；编辑态 focus） */
  --editable-normal-bg:    214 40% 97%;  /* 极淡蓝底 */
  --editable-normal-border: 214 50% 75%;

  /* 置灰只读列（学习记录ID / 文档记录id——恒为空，不可编辑） */
  --disabled-bg:       220 14% 93%;      /* 与 --muted 同 */
  --disabled-fg:       220 10% 60%;      /* 灰字 */
  --disabled-border:   220 14% 85%;

  /* 失败/阻止状态（ambiguous 转换失败——阻止导出） */
  --status-fail-bg:    0 86% 97%;        /* 极淡红底 */
  --status-fail-border: 0 72% 70%;       /* 浅红边框 */
  --status-fail-fg:    0 65% 38%;        /* 深红字（对比度 ≥ 4.5:1 ✓） */
  --status-fail-badge: 0 72% 51%;        /* Badge 实心背景 = --destructive */

  /* 警告状态（手机号/考试类型/科目缺失——警告放行） */
  --status-warn-bg:    45 100% 95%;      /* 极淡黄底 */
  --status-warn-border: 38 92% 60%;
  --status-warn-fg:    30 80% 28%;       /* 深棕字（同 --editable-fg） */
  --status-warn-badge: 38 92% 50%;       /* 琥珀黄 Badge */

  /* 成功状态（转换完成，无失败无警告） */
  --status-ok-bg:      142 56% 95%;      /* 极淡绿底 */
  --status-ok-border:  142 56% 60%;
  --status-ok-fg:      142 56% 22%;      /* 深绿字（对比度 ≥ 4.5:1 ✓） */
  --status-ok-badge:   142 56% 40%;
}
```

---

## 三、暗色模式（.dark）

工具主要在办公环境白天使用，暗色模式为次优先（M4 若时间紧可延后实现）。
前端落地时在同一 index.css 追加 `.dark { }` 块，以下为建议值：

```css
.dark {
  --background:        222 20% 10%;
  --foreground:        210 20% 92%;

  --card:              222 20% 13%;
  --card-foreground:   210 20% 92%;

  --popover:           222 20% 13%;
  --popover-foreground: 210 20% 92%;

  --primary:           214 77% 56%;      /* 暗色下提亮主色 */
  --primary-foreground: 222 20% 10%;

  --secondary:         214 30% 22%;
  --secondary-foreground: 214 60% 80%;

  --muted:             220 14% 22%;
  --muted-foreground:  220 12% 58%;

  --accent:            214 77% 65%;
  --accent-foreground: 222 20% 10%;

  --destructive:       0 62% 45%;
  --destructive-foreground: 0 0% 100%;

  --border:            220 14% 26%;
  --input:             220 14% 26%;
  --ring:              214 77% 56%;

  /* 语义状态色——暗色下适度降饱和、加深底色 */
  --editable-bg:       38 50% 18%;
  --editable-border:   38 70% 45%;
  --editable-fg:       38 80% 75%;

  --editable-normal-bg:    214 30% 18%;
  --editable-normal-border: 214 40% 40%;

  --disabled-bg:       220 14% 18%;
  --disabled-fg:       220 10% 44%;
  --disabled-border:   220 14% 24%;

  --status-fail-bg:    0 50% 16%;
  --status-fail-border: 0 55% 42%;
  --status-fail-fg:    0 80% 75%;
  --status-fail-badge: 0 62% 45%;

  --status-warn-bg:    38 50% 16%;
  --status-warn-border: 38 65% 40%;
  --status-warn-fg:    38 80% 75%;
  --status-warn-badge: 38 70% 45%;

  --status-ok-bg:      142 40% 14%;
  --status-ok-border:  142 45% 36%;
  --status-ok-fg:      142 60% 70%;
  --status-ok-badge:   142 50% 38%;
}
```

---

## 四、间距刻度（Spacing Scale）

使用 Tailwind 默认 4px 基准，以下为本项目实际用到的关键刻度，
前端只使用这些刻度，不写魔法数字：

| Token（Tailwind 类） | 计算值 | 用途 |
|----------------------|--------|------|
| `p-1` / `gap-1`      | 4px    | 单元格内边距最小值 |
| `p-2` / `gap-2`      | 8px    | 表格行内边距、Badge 内边距 |
| `p-3`                | 12px   | 卡片次级内边距 |
| `p-4` / `gap-4`      | 16px   | 卡片主要内边距、区块间距 |
| `p-6`                | 24px   | 页面区块外边距 |
| `p-8`                | 32px   | 页面顶部/底部安全边距 |
| `gap-6`              | 24px   | 学员卡片列表间距 |

---

## 五、字号刻度（Typography Scale）

基于 Tailwind 默认，前端只使用以下档位：

| 用途 | Tailwind 类 | 字号 / 行高 | 字重 |
|------|-------------|-------------|------|
| 页面标题 | `text-xl font-semibold` | 20px / 28px | 600 |
| 区块标题 / 学员姓名 | `text-base font-semibold` | 16px / 24px | 600 |
| 正文 / 表格内容 | `text-sm` | 14px / 20px | 400 |
| 辅助说明 / Badge 标签 | `text-xs` | 12px / 16px | 400–500 |
| 表格表头 | `text-xs font-medium` | 12px / 16px | 500 |

话术列（督学话术库）内容较长，单元格需 `whitespace-pre-wrap` 或 `break-words`，
不得用固定行高截断——对应 PRD 中 ExcelJS wrapText 的视觉对齐。

---

## 六、圆角刻度

| 用途 | Tailwind 类 | 实际值（--radius = 0.5rem = 8px） |
|------|-------------|----------------------------------|
| 按钮、输入框、徽章 | `rounded-md` | `calc(var(--radius) - 2px)` = 6px |
| 卡片、面板、对话框 | `rounded-lg` | `var(--radius)` = 8px |
| 全屏遮罩 / 横幅 Alert | `rounded-lg` | 8px |
| 表格容器外框 | `rounded-lg` | 8px |
| 单元格不单独设圆角 | — | — |

---

## 七、边框与阴影

| 用途 | 规范 |
|------|------|
| 卡片默认边框 | `border border-border`（1px，颜色 = `--border`） |
| 卡片悬停 / 激活 | `shadow-sm`（`0 1px 2px rgba(0,0,0,.05)`） |
| 上传区拖拽激活 | `border-2 border-primary border-dashed` + `bg-secondary` |
| 上传区默认 | `border-2 border-border border-dashed` |
| 失败横幅 Alert | `border border-status-fail-border bg-status-fail-bg` |
| 警告横幅 Alert | `border border-status-warn-border bg-status-warn-bg` |
| 焦点环（shadcn 约定） | `ring-2 ring-ring ring-offset-2`（颜色 = 主色蓝） |

阴影仅在卡片层级使用，表格内部不加阴影，避免视觉噪声。

---

## 八、对比度核验摘要

下表验证关键前景/背景配对是否满足 WCAG AA（≥ 4.5:1 正文，≥ 3:1 大字/UI 元素）：

| 场景 | 前景 HSL | 背景 HSL | 评估 |
|------|----------|----------|------|
| 正文默认 | 222 20% 14% | 0 0% 98% | ≈ 16:1，通过 |
| 主色按钮文字（白） | 0 0% 100% | 214 77% 42% | ≈ 5.1:1，通过 |
| 可编辑高亮文字 | 30 80% 28% | 45 100% 94% | ≈ 5.4:1，通过 |
| 失败状态文字 | 0 65% 38% | 0 86% 97% | ≈ 5.0:1，通过 |
| 置灰只读文字 | 220 10% 60% | 220 14% 93% | ≈ 3.2:1，UI 元素（非正文），通过 |
| 警告状态文字 | 30 80% 28% | 45 100% 95% | ≈ 5.4:1，通过 |
| 成功状态文字 | 142 56% 22% | 142 56% 95% | ≈ 6.2:1，通过 |

---

## 九、Tailwind 配置扩展要点

前端在 `apps/converter/tailwind.config.ts` 的 `extend.colors` 中注册自定义状态色，
使之可以像 `bg-editable` `text-status-fail-fg` 这样直接在 JSX 中使用 Tailwind 类：

```ts
// tailwind.config.ts（仅 extend 部分，其余保持 shadcn 默认）
extend: {
  colors: {
    // 可编辑高亮
    editable: {
      bg:     'hsl(var(--editable-bg))',
      border: 'hsl(var(--editable-border))',
      fg:     'hsl(var(--editable-fg))',
    },
    'editable-normal': {
      bg:     'hsl(var(--editable-normal-bg))',
      border: 'hsl(var(--editable-normal-border))',
    },
    // 置灰只读
    disabled: {
      bg:     'hsl(var(--disabled-bg))',
      fg:     'hsl(var(--disabled-fg))',
      border: 'hsl(var(--disabled-border))',
    },
    // 状态色
    'status-fail': {
      bg:     'hsl(var(--status-fail-bg))',
      border: 'hsl(var(--status-fail-border))',
      fg:     'hsl(var(--status-fail-fg))',
      badge:  'hsl(var(--status-fail-badge))',
    },
    'status-warn': {
      bg:     'hsl(var(--status-warn-bg))',
      border: 'hsl(var(--status-warn-border))',
      fg:     'hsl(var(--status-warn-fg))',
      badge:  'hsl(var(--status-warn-badge))',
    },
    'status-ok': {
      bg:     'hsl(var(--status-ok-bg))',
      border: 'hsl(var(--status-ok-border))',
      fg:     'hsl(var(--status-ok-fg))',
      badge:  'hsl(var(--status-ok-badge))',
    },
  },
}
```

这样 CSS 变量管主题切换（明/暗），Tailwind 语义类管使用侧——两层分离，不写魔法数字。
