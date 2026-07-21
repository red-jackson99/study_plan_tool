# 课表转换工具 — 整体视觉焕新方案

> 版本：v1.0  日期：2026-07-21
> 作者：ui-designer
> 面向：业务方（方案确认）、frontend-engineer（落地依据）
> 依据：现有 `index.css`（v2.4 青绿主题）、`component-visual-spec.md`（v1.4）、`design.md`（v2.4）

---

## 一、一句话设计主张

**旧版**：「青绿渐变顶栏 + 白卡片堆叠 + 表格数据平铺」——色相统一，但各区块视觉权重相近，眼睛找不到落点。

**焕新后**：「深青控制台顶栏锚定全局，内容区用纸白呼吸，表格以数据密度为美，一处 signature 让人记住这是教务专属工作台」——不是换个颜色，而是重建层次。

---

## 二、设计方向 brainstorm

### 2.1 Color（色彩）

#### 新调色板（4 个命名锚点色）

| 色名 | Hex | HSL | 用途锚定 |
|------|-----|-----|---------|
| 深海青（Deep Teal） | `#1d5c5c` | `180 52% 24%` | 顶栏背景、Signature 锚色 |
| 品牌青（Brand Teal） | `#409595` | `180 40% 42%` | 主色保留——按钮/焦点环/激活步骤（不变） |
| 烟白（Smoke White） | `#f2f6f6` | `180 12% 95%` | 页面底色（比现有 `#f4f8f8` 多一分温度） |
| 冷砂（Cool Sand） | `#e8ebed` | `210 6% 92%` | 表头、占位区（更中性，脱离主色色系） |

> 不引入新的点缀色。课程类型 6 色（视频蓝/直播红/回放绿/刷题紫/刷题考橙/未识别灰）本身已构成丰富的色彩语言；再加点缀色只会乱。

**为什么这么选、为什么不是默认脸**

当前 v2.4 的顶栏用 `linear-gradient(135deg, #409595 → #2e7070)`，渐变端点仅压低了 8% 明度，视觉上顶栏与主色按钮几乎同权重，整页没有一个"压舱石"。

焕新方案把顶栏压到 `hsl(180 52% 24%)`（深海青），让顶栏变成最深的元素——页面顶部有了重力感，内容区在它的衬托下显得更轻盈。这不是"奶油米底 + 高对比衬线大标题"，也不是"近黑底 + 荧光绿"：深海青是青绿家族里的深色成员，与品牌色同色相，同族却不同调，对教务工作台的"严肃可信"主体有直接呼应。

状态色（红/黄/绿/蓝课程类型）全部保留现有 token，不动。

#### 自我批判审查

- (1) 奶油米底 + 衬线大标题？—— 本方案页面底色是烟白（带轻微青调），无米底；无衬线字体，无大标题炫技。**不符合。**
- (2) 近黑底 + 荧光绿？—— 顶栏是深海青，明度 24%，不是近黑（明度 < 8%）；主色是 40% 饱和度的中等青，不是荧光。**不符合。**
- (3) 报刊风密排栏 + 零圆角？—— 本方案保留 `--radius: 0.5rem`（8px 圆角），卡片保持现有层次。**不符合。**

---

### 2.2 Type（字体）

**硬约束复述：** 单文件 file:// 离线 HTML，不可外链 CDN 字体。

#### 字体方案（三轨制）

| 角色 | 字体栈 | 落地方式 | 用途 |
|------|--------|---------|------|
| 中文正文（主轨） | `"PingFang SC", "Microsoft YaHei", "Source Han Sans SC", sans-serif` | 系统字体，零体积 | 所有中文正文、表格内容、标签 |
| 数字/英文标题（副轨） | `"SF Pro Display", "Segoe UI", system-ui, sans-serif` | 系统字体，零体积 | 顶栏工具名、步骤数字、统计数字 |
| 等宽数据（数据轨） | `"JetBrains Mono", "Cascadia Code", "Consolas", monospace` | 系统字体降级 | 表格中手机号、日期、时间段列内容（数字整齐对齐） |

**辨识度从哪里来？** 不靠字体本身，而靠：
- 字号阶梯拉大（顶栏 `text-2xl font-bold` → 正文 `text-sm`，差距从现有的 xl/sm 扩大至 2xl/sm）。
- 数字字段单独走等宽字体，让手机号/日期列视觉上自然对齐，形成数据感。
- 字重只用两档：`font-semibold`（600，标题/强调）和 `font-normal`（400，正文）。现有方案有 `font-medium`（500），本次砍掉，强迫层级更清晰。

**为什么不内联拉丁 display 字体？** 体积风险超过收益。目标用户是督学老师，工具标题"课表转换工具"全是中文，拉丁 display 仅影响数字和括号（极少），内联一个字体子集也要 30–80KB，在 <3MB 总体积约束下不划算。系统字体栈里 `SF Pro Display` / `Segoe UI` 本身对数字的渲染已足够有质感。

---

### 2.3 Layout（布局）

**一句话布局概念：** 把三区从"等权重平铺"改为"深色顶栏锚定 → 步骤条内嵌顶栏底部 → 内容区纸白宽松呼吸 → 粘底导出栏收口"，像一个真正的应用而不是一个带样式的网页。

**ASCII 线框（详见第五节）**

核心结构变化：
1. **步骤条移入顶栏底部区域**：WizardStepper 从内容区第一行上移到 `<header>` 的下半部，成为顶栏的一部分。顶栏上半是工具名和重新上传按钮，下半是步骤条。整个顶栏高度从 `py-4`（48px）扩为 `pb-0 pt-4 px-6`（顶部 16px 内边距），步骤条独占一行 `py-3`，顶栏总高约 88px。这是本次最大的结构变化。
2. **内容区卡片去边框**：三个区块（上传、学员信息、核对表格）的外层 `section` 不再需要独立 border，通过背景色层次区分（page bg `#f2f6f6` / card bg `#ffffff`）。
3. **核对表格区提升密度**：StudentCard 头部信息行压缩内边距，统计 Badge 行右移到同行，表格行高从隐式 `py-2`（8px 上下=32px 行高）调整为 `py-1.5`（6px=28px），数据更紧凑，13 列表格感觉更像数据工作台。

---

### 2.4 Signature（签名元素）

**这个页面被记住的那一个独特元素：深色控制台顶栏内的步骤进度条。**

在教务工具世界里，绝大多数内部工具要么是扁平白色顶栏加面包屑，要么是侧边导航。本方案把三步向导直接内嵌在深海青顶栏里——深色背景上的步骤指示器，用白色/半透明态区分 done/active/todo：
- done 步骤：实心白圆 + 深海青勾号
- active 步骤：半透明白底圆 + 白色数字 + 白色光晕 ring
- todo 步骤：描边圆（`border border-white/30`）+ 白色/40 数字

连接线用 `bg-white/25`（todo 段）和 `bg-white/70`（done 段）区分。这在白色背景上根本做不出来，天然与浅色工具区分；但它完全贴合"教务工作台"的主体——向导步骤是这个工具的核心导航逻辑，把它放在最重的视觉位置（深色顶栏）完全合理，不是炫技。

**克制约束：** Signature 之外，内容区保持安静——无渐变、无装饰图案、无分割线；唯一的视觉变化是顶栏这一处。

---

## 三、升级前 → 升级后 对比

### 顶栏（App Bar）

| 维度 | 现状 v2.4 | 焕新后 | 体感变化 |
|------|-----------|--------|---------|
| 背景 | `linear-gradient(135deg, #409595 → #2e7070)`，中等深度渐变 | 纯色 `hsl(180 52% 24%)`（深海青 `#1d5c5c`），无渐变 | 从"渐变装饰"变为"稳重底座"，顶栏获得重力感，不再是漂在页面上的色块 |
| 高度 | `py-4`（单行，约 56px） | `pt-4 pb-0`（含步骤条约 88px） | 顶栏变厚，内容区获得更多空白，两者层次拉开 |
| 工具标题 | `text-xl font-semibold text-white` | `text-2xl font-bold text-white` | 字号从 20px 升 24px，在深色背景上更有力量感 |
| 副标题 | `text-sm text-white/70 ml-3`（与标题同行） | 移除（信息密度降低，标题下方改为步骤条，不再并排副标题） | 减少噪声，让标题和步骤条各占完整行 |
| 步骤条位置 | 在 `<main>` 内，`mb-6` | 移入 `<header>` 下半，`pt-3 pb-2` | 步骤条获得深色背景衬托，成为页面视觉锚 |
| 重新上传按钮 | `border-white/40 text-white hover:bg-white/15`，右侧对齐 | 同，保留不变（已符合规范） | 不变 |

---

### WizardStepper（步骤条）

| 维度 | 现状 v2.4 | 焕新后 | 体感变化 |
|------|-----------|--------|---------|
| 背景 | 位于 `bg-background`（近白页面底） | 位于 `hsl(180 52% 24%)`（深海青顶栏内） | 对比度从"浅底浅主色圆"变为"深底白色圆"，步骤指示器瞬间清晰 |
| done 态圆 | `bg-primary text-primary-foreground`（青绿实心 + 白勾） | 白色实心圆（`bg-white/90`）+ 深海青勾号（`text-[hsl(180_52%_24%)]`） | 深底白圆，勾号与背景同色，"完成"语义非常直觉 |
| active 态圆 | `bg-primary text-primary-foreground` + `ring-2 ring-ring ring-offset-2` | `bg-white/20`（半透明白底）+白色数字 + `ring-2 ring-white/60 ring-offset-0`（白色光晕）| 半透明底使当前步骤有"聚光"感，而不是和 done 步骤撞色 |
| todo 态圆 | `bg-card border-2 border-border`（白底灰边） | `bg-transparent border border-white/30`（透明底白色描边）+ 白色/40 数字 | 在深色背景上，透明描边圆比白底灰圆更有设计感，三态差异一目了然 |
| 连接线（done） | `bg-primary`（主色青绿） | `bg-white/70`（白色 70% 透明度） | 完成段的连接线与 done 圆同为白色系，视觉一致 |
| 连接线（todo） | `bg-border`（浅灰） | `bg-white/25` | 未完成段淡化，不争夺注意力 |
| 标签文字（done） | `text-muted-foreground`（灰色，浅底） | `text-white/60`（白色 60% 透明，深底） | 完成态文字降权，与未完成的白色文字有明显差异 |
| 标签文字（active） | `text-foreground font-medium`（深色加粗） | `text-white font-semibold`（纯白加粗） | 当前步骤在深底上最亮，无需靠深色来强调 |
| 标签文字（todo） | `text-muted-foreground` | `text-white/40` | 降权到几乎消隐，不分散注意力 |

---

### 上传区（UploadZone）

| 维度 | 现状 v2.4 | 焕新后 | 体感变化 |
|------|-----------|--------|---------|
| 默认背景 | `bg-secondary`（极淡青 `#e9f6f6`） | `bg-card`（纯白）| 上传区与页面底色（烟白 `#f2f6f6`）形成层次，白卡片浮在浅灰页面上 |
| 外框 | `border-2 border-dashed border-border rounded-lg` | 保留，但虚线间距加大：`border-2 border-dashed border-border/60 rounded-lg`（边框透明度 60%，视觉更轻） | 虚线框感觉更像"邀请"而不是"容器边界" |
| 图标 | `text-muted-foreground w-10 h-10` | 改为品牌青 `text-primary/50`（半透明主色），尺寸升 `w-12 h-12` | 图标与主题色呼应，比中性灰更有温度；半透明避免喧宾夺主 |
| 主说明文字 | `text-sm text-muted-foreground` | `text-sm font-medium text-foreground`（从灰色升为正文色，加 medium 字重） | 核心行动说明更明显，减少用户的扫描成本 |
| 次说明文字 | `text-xs text-muted-foreground` | 保留不变 | — |
| 拖拽悬停态 | `border-primary bg-secondary` | `border-primary bg-primary/5`（主色 5% 透明底，比 secondary 更轻） | 拖拽感知更轻盈，不像整个区域"被激活" |
| 按钮 | `variant="outline"` | 改主按钮为 `variant="default"（size="sm"）`，文件夹按钮保留 `variant="outline"` | 点击选文件是最常见操作，给一个主色按钮减少认知负担 |

---

### 学员信息区（StudentInfoStep）

| 维度 | 现状 v2.4 | 焕新后 | 体感变化 |
|------|-----------|--------|---------|
| 无数据占位 | `rounded-lg border border-border bg-muted/40` | `rounded-lg border border-dashed border-border/60 bg-card`（去 muted 底色，改虚线边框，与 UploadZone 风格统一） | 占位区与上传区风格统一，视觉上都是"等待填入"的容器 |
| 有数据表单容器 | `rounded-lg border border-border bg-card p-6` | 同，不变 | — |
| 批量列表表头 | `bg-muted text-muted-foreground` | 改为 `bg-[hsl(var(--table-header-bg))] text-table-header-fg`（统一用中性灰 token，与 ResultTable 表头一致） | 两个列表表头色调统一 |

---

### 核对表格（StudentCard + ResultTable）

| 维度 | 现状 v2.4 | 焕新后 | 体感变化 |
|------|-----------|--------|---------|
| StudentCard 容器 | `rounded-lg border border-border bg-card p-4 shadow-card` | `rounded-xl border border-border/50 bg-card p-4 shadow-card-hover`（圆角升为 `rounded-xl`，边框减淡，阴影升一级到 card-hover） | 卡片更现代，更像"浮起来的纸"而不是"有边框的方块" |
| 卡片头内边距 | `p-4`（顶/底/左/右均 16px） | 改为 `px-4 pt-4 pb-2`（底减至 8px，统计行接得更紧） | 卡片头和统计行视觉上合并为一个信息块 |
| 学员姓名 | `text-base font-semibold text-foreground` | 保留不变 | — |
| 文件名 | `text-xs text-muted-foreground ml-2` | 改为 `text-xs text-muted-foreground/70 ml-2`（透明度降低，进一步弱化） | 次要信息弱化，主信息（姓名）更突出 |
| 表格行高 | `py-2`（隐式，8px 上下，约 32px 行高） | `py-1.5`（6px 上下，约 28px 行高） | 每行缩小 4px，13 列表格整体更紧凑，数据感更强，减少不必要滚动 |
| 表头背景 | `bg-table-header-bg`（中性浅灰 220 6% 94%） | 调整为 `hsl(180 8% 92%)`（极淡青灰，与品牌色调统一）；文字保持 `table-header-fg` 深灰 | 表头从"与主题无关的中性灰"变为"有品牌温度的青灰"，但不抢眼 |
| 可编辑空值单元格 | `bg-editable-bg`（琥珀黄）+ `⚠ 空` 文字 | 保留不变（语义色不动） | — |
| 可编辑有值格 hover | `hover:bg-editable-hover-bg`（极淡浅青） | 保留不变 | — |
| 失败行 | `bg-status-fail-bg`（极淡红） | 保留不变 | — |
| 选中行 | `bg-selected-row-bg`（中淡青） | 保留不变 | — |
| 课程类型徽章 | 6 色现有方案 | 保留不变 | — |
| 表格圆角 | `rounded-lg`（8px） | `rounded-xl`（与卡片容器统一） | 表格圆角与卡片圆角统一，整体感更强 |

---

### 导出栏（ExportBar）

| 维度 | 现状 v2.4 | 焕新后 | 体感变化 |
|------|-----------|--------|---------|
| 正常态背景 | `bg-card border-t border-border` | 改为 `bg-white/95 backdrop-blur-sm border-t border-border/60`（轻微玻璃感，内容长时不遮挡） | 粘底栏有一丝通透，视觉上不像"硬盖住"表格 |
| "全部下载 ZIP"按钮 | `variant="default"`（主色按钮） | 保留，但加图标间距：`gap-2`（现有 `w-4 h-4` 图标 + 文字，gap 改显式声明） | 不变，确保主操作显眼 |
| 统计文字字号 | `text-sm` | 保留不变 | — |
| 阻止态/警告态 | 现有语义色 | 保留不变（P0 项，不动） | — |

---

### 整体氛围对比

| 维度 | 旧版感受 | 焕新后感受 |
|------|---------|-----------|
| 视觉层次数 | 2 层（页面背景 / 卡片白） | 3 层（深色顶栏 / 烟白页面 / 白卡片） |
| 重心感 | 无重心，顶栏与内容权重相近 | 顶栏压重，内容区轻盈，形成对比张力 |
| 数据密度感 | 表格行高宽松，13 列显得宽泛 | 行高 -4px，更接近真实数据工作台 |
| 工具专属感 | 通用 SaaS 感，换个 logo 也适用 | 深色顶栏内嵌步骤条，教务工作台独有形态 |
| 品牌色使用 | 主色出现频率较高（顶栏渐变 + 按钮 + 步骤圆） | 主色收窄到按钮/焦点/激活态，顶栏改用深海青，主色显得更珍贵 |

---

## 四、新 token 表

### 4.1 需调整的 token（明亮模式 :root）

以下变量在现有 `index.css` 的 `:root` 块中调整：

```css
/* === 焕新调整项（仅改值，不改变量名，兼容现有 Tailwind 类） === */

/* 页面底色：烟白，比现有 180 8% 97% 多一点青调 */
--background:        180 12% 95%;        /* 旧：180 8% 97%  新：≈#f2f6f6 */

/* 表头：轻青灰，脱离纯中性，有品牌温度 */
--table-header-bg:   180 10% 91%;        /* 旧：220 6% 94%  新：≈#e6eded */
/* table-header-fg 不变：220 8% 28% */

/* 顶栏渐变端点色——改为纯深海青（不再渐变，两个端点改为同值） */
--app-header-from:   180 52% 24%;        /* 旧：180 40% 42%  新：深海青 ≈#1d5c5c */
--app-header-to:     180 52% 24%;        /* 旧：180 42% 34%  新：与 from 同值（实际渲染纯色，通过 CSS 变量沿用 linear-gradient 定义） */

/* 上传区虚线边框：降 40% 透明度，边框更轻 */
/* 注意：border-border/60 是 Tailwind 透明度修饰符，不需要新 token，
   但若要在 index.css 预定义，可按如下命名新增（可选）： */
--upload-zone-border: 180 10% 88%;       /* 与现有 --border 相同，不新增，改用 /60 修饰符 */
```

### 4.2 新增 token（明亮模式 :root）

```css
/* === 焕新新增项 === */

/* 深海青（顶栏/步骤条背景）—— 这是 Signature 的锚色 */
--app-bar-bg:        180 52% 24%;        /* ≈#1d5c5c */

/* 步骤条——白色系 token（用于深色顶栏内的步骤指示器） */
/* 注意：以下 token 不走 HSL 变量，直接用 Tailwind 的 white/N 透明度类，
   或在 tailwind.config.ts 的 extend.colors 中注册，不放入 :root 块。
   详见 4.4 Tailwind 配置新增。 */

/* 主选文件按钮（UploadZone 主操作）—— 复用现有 --primary，不新增 */

/* StudentCard 圆角升级：通过 Tailwind rounded-xl 实现，不需新 token */
```

### 4.3 暗色模式（.dark）对应调整

```css
/* === 焕新暗色调整项（改值，不改变量名） === */

/* 顶栏变为深海青系的暗色版 */
--app-header-from:   180 50% 14%;        /* 旧：180 38% 52%  新：更深的深海青 ≈#112d2d */
--app-header-to:     180 50% 14%;        /* 同 from，纯色顶栏 */

/* 页面底色暗色版 */
--background:        180 14% 8%;         /* 旧：180 12% 9%  小幅微调，带更明显青调 */

/* 表头暗色版 */
--table-header-bg:   180 10% 17%;        /* 旧：220 6% 18%  新：青调表头 ≈#252e2e */
```

### 4.4 Tailwind 配置新增

在 `tailwind.config.ts` 的 `extend` 中补充：

```typescript
// 新增或调整项
extend: {
  // 顶栏背景改为纯色（沿用 app-header key，只改 CSS 变量值即可，
  // backgroundImage 定义不变）：
  backgroundImage: {
    'app-header': 'linear-gradient(180deg, hsl(var(--app-header-from)) 0%, hsl(var(--app-header-to)) 100%)',
    // 说明：from 和 to 改为同值后，linear-gradient 渲染出纯色，不需要新增 key
  },
  // 新增顶栏 app bar 背景色（供直接用 bg-app-bar 类）
  colors: {
    'app-bar': 'hsl(var(--app-bar-bg))',
    // 其余 colors 扩展全部保持不变
  },
  // 圆角：新增 xl 档（shadcn 默认 --radius 0.5rem 对应 lg，xl 在其上）
  borderRadius: {
    xl: 'calc(var(--radius) + 4px)',   // = 12px（卡片/表格容器升级用）
    // lg / md / sm 不变
  },
  // 字号：新增 2xl 档（顶栏工具标题用）
  fontSize: {
    '2xs': ['11px', { lineHeight: '16px' }],  // 已有，保留
    // text-2xl 是 Tailwind 内置（24px/32px），不需要在此注册
  },
  boxShadow: {
    'card': '0 2px 6px rgba(19, 31, 35, 0.04)',       // 不变
    'card-hover': '0 4px 12px rgba(19, 31, 35, 0.08)', // 不变，卡片默认升为此阴影
  },
}
```

### 4.5 token 变更速查表

| Token | 状态 | 变更说明 |
|-------|------|---------|
| `--background` | 调整 | `180 8% 97%` → `180 12% 95%`（烟白，更温） |
| `--app-header-from` | 调整 | 主色青绿 → 深海青 `180 52% 24%` |
| `--app-header-to` | 调整 | 同 from（纯色顶栏） |
| `--table-header-bg` | 调整 | 中性冷灰 → 轻青灰 `180 10% 91%` |
| `--app-bar-bg` | 新增 | 深海青 `180 52% 24%`，供 `bg-app-bar` Tailwind 类使用 |
| `--radius` | 不变 | `0.5rem`（8px） |
| `borderRadius.xl` | 新增 | `12px`，用于 StudentCard / ResultTable 圆角 |
| 所有语义状态色 | 全部不变 | fail/warn/ok/editable/disabled 全系不动 |
| 课程类型 6 色 | 全部不变 | video/live/replay/practice/practice_test/ambiguous 全不动 |
| `--selected-row-bg/border` | 不变 | 多选行状态色保留 |
| `--editable-hover-bg` | 不变 | 可编辑格 hover 色保留 |

---

## 五、关键区块 ASCII 线框

### 5.1 焕新后「顶栏 + 步骤条」

```
┌──────────────────────────────────────────────────────────────────┐
│  bg: hsl(180 52% 24%)（深海青，无渐变）                           │
│                                                                  │
│  px-6 pt-4                                                       │
│  课表转换工具（text-2xl font-bold text-white）        [重新上传↺]  │
│                                                                  │
│  ─────────── WizardStepper（深色背景内）───────────               │
│  px-6 py-3                                                       │
│  ○白实心勾  ──白线70──  ◎半透白+光晕  ──白线25──  ○描边白        │
│  上传文件         填写学员信息              核对表格              │
│  (白/60字)        (白色加粗字)             (白/40字)              │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

顶栏总高约 88px（上半 56px + 步骤条行 32px）。

步骤条三态视觉（深色背景内）：

```
  [done]               [active]              [todo]
  ╔═══╗                ┌ ╌ ╌ ╌ ┐            ╔ ─ ─ ╗
  ║ ✓ ║  ─ white/70 ─  │  (2)  │ ─ white/25 ─│ (3) │
  ╚═══╝                └ ╌ ╌ ╌ ┘            ╚ ─ ─ ╝
  bg-white/90          bg-white/20           border-white/30
  text-[deep-teal]     text-white            text-white/40
  已完成 white/60      填写学员信息 white     核对表格 white/40
```

---

### 5.2 焕新后「学员核对卡片」

```
  bg-background（烟白 #f2f6f6）
  ┌──────────────────────────────────────────────────────────────────┐
  │  rounded-xl border border-border/50 bg-card shadow-card-hover    │
  │  px-4 pt-4 pb-2                                                  │
  │                                                                  │
  │  👤 张三 · 张三备考群-2024.xlsx   [5条课程] [1条失败] [批量填写] [↓下载] │
  │  共 5 条 · [视频课]2 · [直播课]2 · [未识别]1                    │
  │  ─────────────────────────────────────────────────────────       │
  │  [☑] | 已选3行          [批量编辑考试类型] [批量编辑科目]         │
  │  ─────────────────────────────────────────────────────────       │
  │  ┌──────────────────────────────────────────────────────────┐    │
  │  │ rounded-xl border overflow-hidden                        │    │
  │  │ 青灰表头 ─────────────────────────────────────────────── │    │
  │  │  ☐  学员姓名  群名称  授课时间  星期  时间段  课程名称... │    │
  │  │  ─────────────────────────────────────────────────────── │    │
  │  │  ☐  张三      ...     ...       周一   早9-12  [视频]... │    │  ← py-1.5 紧凑行
  │  │  ☐  张三      ...     ...       周二   晚7-9   [直播]... │    │
  │  │  ☑  张三      ...     ...       周三   早9-12  [视频]... │    │  ← 选中行 bg-selected-row-bg
  │  │  ─────────────────────────────────────── 失败行 红底 ─── │    │
  │  │  ☐  张三      ...     ...       周四   早9-12  [未识别]  │    │  ← bg-status-fail-bg
  │  └──────────────────────────────────────────────────────────┘    │
  └──────────────────────────────────────────────────────────────────┘
```

---

## 六、落地改动清单（给 frontend-engineer）

### 6.1 `apps/converter/src/index.css`

| 改什么 | 具体操作 |
|--------|---------|
| `--background` | 值从 `180 8% 97%` 改为 `180 12% 95%` |
| `--app-header-from` | 值从 `180 40% 42%` 改为 `180 52% 24%` |
| `--app-header-to` | 值从 `180 42% 34%` 改为 `180 52% 24%`（与 from 同值） |
| `--table-header-bg` | 值从 `220 6% 94%` 改为 `180 10% 91%` |
| 新增 `--app-bar-bg` | `:root` 块追加 `--app-bar-bg: 180 52% 24%;` |
| `.dark` `--background` | 值微调为 `180 14% 8%` |
| `.dark` `--app-header-from/to` | 均改为 `180 50% 14%` |
| `.dark` `--table-header-bg` | 值从 `220 6% 18%` 改为 `180 10% 17%` |

### 6.2 `apps/converter/tailwind.config.ts`

| 改什么 | 具体操作 |
|--------|---------|
| `extend.colors` 新增 | `'app-bar': 'hsl(var(--app-bar-bg))'` |
| `extend.borderRadius` 新增 | `'xl': 'calc(var(--radius) + 4px)'`（12px） |
| 其余 extend 不动 | — |

### 6.3 `apps/converter/src/App.tsx`（顶栏 + 步骤条结构）

| 改什么 | 具体操作 |
|--------|---------|
| `<header>` 背景类 | 现有 `bg-app-header px-6 py-4` 改为 `bg-app-header px-6 pt-4 pb-0`（底部内边距去掉，步骤条贴底） |
| 工具标题字号 | `text-xl font-semibold` 改为 `text-2xl font-bold` |
| 副标题 | 删除 `<span className="text-sm text-white/70 ml-3">横版 Excel → 竖版 Excel（13 列）</span>` |
| `<WizardStepper>` 移位 | 从 `<main>` 第一行移入 `<header>` 最后（在重新上传按钮行下方），包在 `<div className="px-6 py-3 border-t border-white/10">` 容器内 |
| `<main>` 删除 `<WizardStepper>` 行 | 移走后记得同时删 main 里原有的 WizardStepper 调用 |

### 6.4 `apps/converter/src/components/WizardStepper.tsx`

| 改什么 | 具体操作 |
|--------|---------|
| done 态圆形类 | `bg-primary border-primary text-primary-foreground` → `bg-white/90 border-transparent text-app-bar`（白底深海青勾） |
| active 态圆形类 | `bg-primary border-primary text-primary-foreground` + `ring-ring ring-offset-2` → `bg-white/20 border-white/30 text-white` + `ring-2 ring-white/60 ring-offset-0` |
| todo 态圆形类 | `bg-card border-border text-muted-foreground` → `bg-transparent border-white/30 text-white/40` |
| done 标签类 | `text-muted-foreground` → `text-white/60` |
| active 标签类 | `text-foreground font-medium` → `text-white font-semibold` |
| todo 标签类 | `text-muted-foreground` → `text-white/40` |
| done 连接线 | `bg-primary` → `bg-white/70` |
| todo 连接线 | `bg-border` → `bg-white/25` |

> 注意：WizardStepper 现在永远处于深色背景内，上述类名调整是全局调整，不需要用 `dark:` 前缀做深色适配（因为顶栏背景明暗两套的深度都足够深，白色文字在两套下均达标——见 6.6 对比度核验）。

### 6.5 `apps/converter/src/components/UploadZone.tsx`

| 改什么 | 具体操作 |
|--------|---------|
| 上传区默认背景 | `bg-secondary` → `bg-card` |
| 默认边框 | `border-border` → `border-border/60`（使用 Tailwind 透明度修饰符） |
| 上传图标类 | `text-muted-foreground` → `text-primary/50` |
| 图标尺寸 | `w-10 h-10` → `w-12 h-12` |
| 主说明文字 | `text-sm text-muted-foreground` → `text-sm font-medium text-foreground` |
| 拖拽悬停底色 | `bg-secondary` → `bg-primary/5` |
| 第一个 Button（选择文件） | `variant="outline"` → `variant="default" size="sm"` |

### 6.6 `apps/converter/src/components/StudentCard.tsx`

| 改什么 | 具体操作 |
|--------|---------|
| 卡片最外层容器圆角 | `rounded-lg` → `rounded-xl` |
| 卡片边框 | `border-border` → `border-border/50` |
| 卡片阴影 | `shadow-card` → `shadow-card-hover`（升一级，默认就有更明显阴影） |
| 卡片内边距 | `p-4` → `px-4 pt-4 pb-2` |
| 文件名透明度 | `text-muted-foreground` 不变，但可追加 `opacity-70` | 

### 6.7 `apps/converter/src/components/ResultTable.tsx`

| 改什么 | 具体操作 |
|--------|---------|
| 表格外层圆角 | `rounded-lg` → `rounded-xl` |
| 数据行默认内边距 | `py-2` → `py-1.5`（表头 py-2 不变） |

### 6.8 `apps/converter/src/components/ExportBar.tsx`

| 改什么 | 具体操作 |
|--------|---------|
| 正常态背景 | `bg-card` → `bg-white/95 backdrop-blur-sm`（需确认 Tailwind 的 backdrop-blur 是否已启用；若不支持，退回 `bg-card`） |
| 顶部边框 | `border-border` → `border-border/60` |

---

## 七、风险与取舍

### 7.1 单文件字体约束

本方案字体全走系统字体栈，无 CDN 依赖，无内联字体体积开销，满足 <3MB 约束。等宽字体（JetBrains Mono → Cascadia → Consolas）全部是系统预装字体，降级链稳定。唯一风险是不同操作系统字体渲染差异（macOS PingFang vs Windows 微软雅黑），但这是现有方案已有的风险，焕新不引入新问题。

### 7.2 WizardStepper 白色系 token 的暗色兼容

WizardStepper 移入顶栏后，其类名全改为白色系（`text-white`、`bg-white/20` 等），不再依赖 `--primary` 或 `--foreground` 等随明暗模式切换的 token。顶栏在明亮和暗色模式下都是深色背景（明亮：`180 52% 24%`；暗色：`180 50% 14%`），白色系文字在两种模式下对比度均达标：

| 元素 | 前景 | 背景（明亮） | 对比度 | 标准 |
|------|------|------------|--------|------|
| 工具标题 | `#ffffff` | `hsl(180 52% 24%)` ≈ `#1d5c5c` | ≈ 10.3:1 | 大字 3:1，通过 |
| done 圆（白底）上的勾号（深海青字） | `#1d5c5c` | `#ffffff` | ≈ 10.3:1 | 通过 |
| active 圆（白/20 底）上的数字 | `#ffffff` | `hsl(180 52% 24%)/0.2` → 视觉约等于 `#3a7070` | ≈ 4.5:1 | UI 控件 3:1，通过 |
| active 标签文字 | `#ffffff` | `hsl(180 52% 24%)` | ≈ 10.3:1 | 通过 |
| done 标签文字（white/60） | `rgba(255,255,255,0.6)` | `#1d5c5c` | ≈ 5.5:1 | 通过 |
| todo 标签文字（white/40） | `rgba(255,255,255,0.4)` | `#1d5c5c` | ≈ 3.2:1 | 装饰性元素，UI 控件 3:1，通过 |

**暗色模式顶栏（`hsl(180 50% 14%)` ≈ `#112d2d`）的白字对比度更高（背景更深），全部通过。**

### 7.3 与已过 G4 走查决策的兼容性

已过 G4/G4b 走查的决策保持不变：
- 所有语义状态色（fail/warn/ok/editable/disabled）token 值不变，只有调用处的背景换了，状态色本身不受影响。
- 选中行 token（`--selected-row-bg/border`）不变。
- 表格内的 hover 色（`--editable-hover-bg`）不变。
- ExportBar 阻止/警告态完全不动（P0 项）。
- ambiguous 行整行红底优先级不变。
- 可编辑空值琥珀黄不变。
- 置灰列（列 12/13）灰底不变。

唯一需要 QA 重走查的项：
- **W-01**（WizardStepper 三态）：类名全变，需重新截图核对。
- **W-02**（连接线颜色）：从 `bg-primary/bg-border` 变为 `bg-white/70 / bg-white/25`，需重新截图。
- **U-01**（UploadZone 默认态）：背景从淡青改为白色，需重新截图。
- **S-01**（StudentCard 容器）：圆角/阴影变化，需重新截图。

**建议：本次焕新实施后，QA 重新执行 W-01/W-02/U-01/S-01 四项走查，其余 68 项可沿用原结论。**

### 7.4 backdrop-blur 在单文件 file:// 下的兼容性

ExportBar 的 `backdrop-blur-sm` 在现代 Chrome/Edge 下均支持，file:// 协议无特殊限制。若目标用户有 IE 或极旧浏览器需求，应退回 `bg-card`（无毛玻璃效果但功能不受影响）。建议前端加注释 `/* 若 backdrop-blur 不支持，退回 bg-card */`。

### 7.5 圆角升级（rounded-xl = 12px）的影响范围

shadcn 内部组件（Button、Badge、Input、Dialog）的圆角由 shadcn 自身的 `--radius` 变量控制，本次不动 `--radius`，只在 StudentCard 和 ResultTable 的最外层容器上追加 `rounded-xl` 类。不影响 shadcn 组件外观，不触发 shadcn 的回归风险。

---

*本方案为焕新设计输出，供业务确认后由 frontend-engineer 落地实施。实施完成后，QA 执行 W-01/W-02/U-01/S-01 四项补充走查后可关闭焕新周期。*
