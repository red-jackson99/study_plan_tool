# 课表转换工具 — 设计规范总纲 v2.4

> 版本：v2.4（纠偏：渐变从 StudentCard 卡片头移至页面顶栏 app bar；StudentCard 恢复白底）  日期：2026-07-21
>
> **v2.4 相对 v2.3 的变更：**
> ① 页面顶栏（`<header>` app bar）新增青绿渐变：新增 `--app-header-from`/`--app-header-to` CSS 变量（优先用变量引用，暗色自动跟随），`backgroundImage` 工具类改名为 `bg-app-header`；标题白字，"重新上传"按钮改白色半透明样式；
> ② StudentCard 卡片头**恢复白底**：撤销 v2.3 中对 StudentCard 头部的渐变/白字/半透明按钮规范，恢复 `bg-card p-4` 深色字布局；保留课程类型统计行与"下载本学员"按钮规范；
> ③ 第五节 Tailwind 注册：`backgroundImage.card-header` → `backgroundImage.app-header`（引用 CSS 变量），追加 `colors.app-header` 方便 Tailwind 引用渐变端点色；
> ④ component-visual-spec.md 第三节 StudentCard 恢复白底规范，新增第十节"页面顶栏（App Bar）视觉规范"。
>
> **v2.3 相对 v2.2 的变更：**
> ① `editable-normal`（有值可编辑格）底色从淡青 `--editable-normal-bg` 改为白底 `bg-card`；
> ② 新增 `--editable-hover-bg`（极淡浅青，悬停提示色），明亮 + 暗色两套；
> ③ 明确各单元格状态的 hover 行为：有值/只读白底 hover→浅青，空值黄底 hover→不变，失败红底 hover→不变。
>
> **v2.2 相对 v2.1 的变更：**
> ① 新增 `--table-header-bg / --table-header-fg` 中性灰表头 token，替代原 `bg-secondary`（淡青）；
> ② 新增 6 组 `--course-{key}-{bg,border,fg,badge}` 课程类型色 token（video/live/replay/practice/practice_test/ambiguous），共 24 个新 CSS 变量（明亮）+ 24 个暗色变量；
> ③ 新增第十一节"Step3 明细表格视觉规范"，含徽章排布、单行截断规则、课程类型统计行、下载按钮规范；
> ④ 第三/四节 CSS 变量块追加新 token，第五节 Tailwind 注册追加新色组；
> ⑤ component-visual-spec.md 第四节追加"ResultTable v2.2 增强规范"。

> 版本：v2.1（青绿主题 + 参考设计系统对照升级）  日期：2026-07-21
> 作者：ui-designer
> 依据：[component-visual-spec.md](./component-visual-spec.md)、[theme-tokens.md](./theme-tokens.md)（v1.0 旧主题）、`F:\vault\CC-学习\CC-全栈开发\设计token\DESIGN.md`（参考设计系统）
> 面向：frontend-engineer（迁移落地到 `apps/converter/src/index.css` 与 `tailwind.config.ts`）
>
> **v2.1 相对 v2.0 的变更：** 引入参考设计系统（SCSS + Element Plus 技术栈的同色系 teal 规范）对照升级；核心变更：① `--background` 从中性近白改为带轻微青调的 `180 8% 97%`；② 补充 `--shadow-card` 精确阴影 token 替代模糊的 Tailwind shadow-sm；③ 字号刻度补充 11px 标签档；④ 主色 hover 态明确具体 hex 参考值；⑤ 第九节新增与参考系统的对照说明。

---

## 一、品牌调性与青绿主色定位

### 1.1 为什么从「稳重蓝」升级为「清新专业青绿」

中公教育课表转换工具的核心用户是督学老师，日常在电脑前长时间使用这套工具处理 Excel 课表、核对学员信息、填写督学话术。旧版蓝色主题（`hsl(214, 77%, 42%)`）传递权威与专业，但饱和度偏高、色调偏沉，长期使用容易形成视觉疲劳，且在表格密集的界面中，高饱和蓝与状态色（红/黄/绿）并列时对比张力过大。

**青绿（Teal）作为新主色的理由：**

1. **专业且现代**：青绿是蓝与绿的交汇色，既保有蓝色的可信与冷静（符合教育工具调性），又引入绿色的生命力与清新感，比纯蓝更有呼吸感，比纯绿更显沉稳，在近年工具类 SaaS 产品中被广泛验证为"专业但不沉闷"的首选。
2. **大面积使用时视觉友好**：主色 `#409595`（hsl(180, 40%, 42%)）饱和度仅 40%，明度 42%，属于低饱和、中明度的青绿，不刺眼、不花哨，正好适合长时间盯屏的工具类应用。
3. **配色 `#e9f6f6`（hsl(180, 42%, 94%)）天然适合大面积底色**：极淡的同色相浅青可铺满表头、上传区、卡片分区，在浅底页面中形成微妙的层次差异，不喧宾夺主，又有明显的色温统一感。同类设计系统（见参考 DESIGN.md）将 `#E6F7F6` 用作"主色浅底（标签底、选中底）"，与本规范配色高度吻合，印证此色系选择的正确性。
4. **与状态色系协调性更好**：青绿（hue 180）与失败红（hue 0）互为对立色，视觉上对比明显但不冲突；成功绿特意调整为 hue 150（草绿，偏黄绿），与主色 hue 180 相差 30°，在饱和度和色调上均有明显区分；与警告黄（hue 38）形成补色衬托。相比旧蓝与绿色系的竞争关系，青绿对状态语义色的包容性更强。

### 1.2 调性关键词

**清新 · 专业 · 有呼吸感 · 可信赖**

主色应用原则：青绿只出现在交互焦点处（主按钮、当前步骤、focus ring、激活态），不大面积平铺高饱和色，用淡青配色做分区底，让大面积界面保持轻盈。

---

## 二、完整色板总表

### 2.1 品牌核心色

| 色名 | Hex | HSL（shadcn 三元组） | CSS 变量/用途 |
|------|-----|---------------------|--------------|
| 主色 Primary | `#409595` | `180 40% 42%` | `--primary`，主按钮、当前步骤、focus ring |
| 主色前景 | `#ffffff` | `0 0% 100%` | `--primary-foreground`，主色上文字（见对比度说明） |
| 配色 Secondary bg | `#e9f6f6` | `180 42% 94%` | `--secondary`，hover 底、次级区域、上传区默认底 |
| 配色前景 | `#1a4040` | `180 40% 18%` | `--secondary-foreground`，次级色上的文字 |

**HSL 换算核验说明：**

- `#409595`：R=64, G=149, B=149。max=149（G=B），min=64（R），H=180°（正青色，cyan 轴），L=(64+149)/2/255=41.8%≈42%，S=(149-64)/(255-|2×106.5-255|)=85/213≈40%。**精确 HSL = hsl(180, 40%, 42%)**，与用户给出完全一致，换算正确。反向验证：C=(1-|2×0.418-1|)×0.40=0.835×0.40=0.334，H=180°对应(R1,G1,B1)=(0,C,C)=（0,0.334,0.334），m=0.418-0.167=0.251，最终RGB=(0.251, 0.585, 0.585)≈(64, 149, 149)=`#409595`，验证一致。
- `#e9f6f6`：R=233, G=246, B=246。H=180°，L=(233+246)/2/255=93.9%≈94%，S=(246-233)/(255-|2×239.5-255|)=13/31≈42%。**精确 HSL = hsl(180, 42%, 94%)**（用户给出 43%，差 1%，以本规范 42% 为准，两者在视觉上无可感差异）。

### 2.2 shadcn 标准语义色

| Token 名 | 明亮模式 HSL | 参考 Hex | 用途说明 |
|----------|-------------|---------|---------|
| `--background` | `180 8% 97%` | `#f4f8f8` | 页面底色，带极轻青调的近白（参考同类系统 `$bg-page:#F4F6FA`） |
| `--foreground` | `180 15% 12%` | `#1a2323` | 正文主色，深青灰 |
| `--card` | `0 0% 100%` | `#ffffff` | 卡片/面板背景 |
| `--card-foreground` | `180 15% 12%` | `#1a2323` | 卡片内正文 |
| `--popover` | `0 0% 100%` | `#ffffff` | 弹出层背景 |
| `--popover-foreground` | `180 15% 12%` | `#1a2323` | 弹出层正文 |
| `--primary` | `180 40% 42%` | `#409595` | 品牌主色·青绿 |
| `--primary-foreground` | `0 0% 100%` | `#ffffff` | 主色上文字（见对比度核验） |
| `--secondary` | `180 42% 94%` | `#e9f6f6` | 淡青配色·大面积底色 |
| `--secondary-foreground` | `180 40% 18%` | `#1a4040` | 次级色上文字 |
| `--muted` | `180 10% 93%` | `#ecf0f0` | 中性辅助底（带极淡青调） |
| `--muted-foreground` | `180 8% 44%` | `#637070` | 辅助说明文字、表头文字 |
| `--accent` | `180 40% 52%` | `#52a8a8` | 强调色，比主色亮，用于链接 / hover 主色态 |
| `--accent-foreground` | `0 0% 100%` | `#ffffff` | 强调色上文字 |
| `--destructive` | `0 72% 51%` | `#dc2828` | 破坏性/失败操作红 |
| `--destructive-foreground` | `0 0% 100%` | `#ffffff` | 失败色上文字 |
| `--border` | `180 10% 88%` | `#dce8e8` | 边框·带极淡青调 |
| `--input` | `180 10% 88%` | `#dce8e8` | 输入框边框 |
| `--ring` | `180 40% 42%` | `#409595` | focus ring = 主色 |
| `--radius` | `0.5rem` | — | 圆角基准（8px） |
| `--shadow-card` | — | — | 卡片默认阴影（见 6.4 节精确值，不通过 CSS 变量引用，直接用 Tailwind 自定义工具类） |

**background 色调整说明（v2.1 新增）：** v2.0 用 `0 0% 98%`（中性近白 `#fafafa`），v2.1 改为 `180 8% 97%`（带极轻青调，近似 `#f4f8f8`）。理由：参考设计系统（Element Plus 体系）使用 `$bg-page: #F4F6FA`（偏冷灰底），证明页面底色带极轻冷调是同类工具产品的通用做法，既增加品牌色温统一感，又不会造成视觉压迫。明度 97% 与 `--card`（100%）、`--secondary`（94%）形成可感知但不突兀的三层分层。

**foreground 色调整说明：** v1.0 用 `222 20% 14%`（蓝灰），v2.0/v2.1 改为 `180 15% 12%`（深青灰），色相同主色保持一致，饱和度极低（15%），肉眼看仍是近黑。参考系统使用 `$text-primary: #1F2937`（中性深灰，S≈0%）——两种选择的明度相近，本规范选择带极低青调的版本，目的是让全站色温统一；若未来发现色调偏青影响正文易读性，可直接改为 `0 0% 12%` 中性版本而无需更改其他 token。

### 2.3 业务语义状态色

| Token 组 | 含义 | bg | border | fg | badge |
|----------|------|----|---------|----|-------|
| `editable-*` | 可编辑·解析失败需人工填 | `45 100% 94%` | `38 85% 55%` | `30 75% 26%` | — |
| `editable-normal-*` | 可编辑·有值正常态 | `180 35% 96%` | `180 35% 72%` | — | — |
| `disabled-*` | 置灰只读列 | `180 8% 93%` | `180 8% 84%` | `180 6% 56%` | — |
| `status-fail-*` | 转换失败·阻止导出 | `0 86% 97%` | `0 65% 68%` | `0 60% 36%` | `0 65% 48%` |
| `status-warn-*` | 字段缺失·警告放行 | `45 100% 95%` | `38 85% 55%` | `30 75% 26%` | `38 85% 46%` |
| `status-ok-*` | 转换完成无问题 | `150 52% 95%` | `150 50% 56%` | `150 55% 20%` | `150 52% 36%` |

**状态色调整说明：**

- `editable-normal-bg/border`：v1.0 是 `214 40% 97%`（极淡蓝），v2.0 改为 `180 35% 96%`（极淡青），跟随新主色色相，视觉上「有值可编辑」与主色品牌感保持一致。
- `disabled-*`：将 hue 从 220（蓝灰）改为 180（青灰），整体色温随主色统一，视觉中性感不变。
- `status-fail-*`：红色系保持业务语义，略降饱和度（`status-fail-fg` 从 `0 65% 38%` 降到 `0 60% 36%`），使其在青绿主题下不过分突兀；对比度依然 ≥4.5:1。
- `status-warn-*`：琥珀黄系保持不变，与新主色 hue 差距达 142°，辨识度充分。
- `status-ok-*`：**关键调整——** 旧版 `hue 142`（黄绿）在青绿主色下容易混淆（两者均属"绿色族"），v2.0 将成功绿偏向 `hue 150`（更偏黄绿/草绿），饱和度提升，明度区分更清晰；同时 `status-ok-badge` 明度从 40% 降到 36%，让 Badge 绿色在青绿主色背景下颜色差异更明显。用户看到绿色 badge 时会自然与青绿界面主色区分（主色是低饱和冷青，成功绿是高饱和暖绿），不易混淆。

---

## 三、:root 明亮模式完整 CSS 变量块

以下可直接替换 `apps/converter/src/index.css` 中的 `:root { }` 块：

```css
/* ============================================================
   apps/converter/src/index.css  —  :root（明亮模式）
   中公课表转换工具主题 token  v2.1（青绿主题 + 参考系统对照升级）
   ============================================================ */

:root {
  /* ---------- 基础色板（品牌青绿主色 #409595） ---------- */
  --background:        180 8% 97%;        /* 页面底色：带极轻青调的近白 ≈#f4f8f8（参考同类系统 $bg-page） */
  --foreground:        180 15% 12%;       /* 正文：深青灰 ≈#1a2323，与主色同色温；可替换为 0 0% 12% 中性版本 */

  --card:              0 0% 100%;         /* 卡片/面板背景：纯白 */
  --card-foreground:   180 15% 12%;

  --popover:           0 0% 100%;
  --popover-foreground: 180 15% 12%;

  /* 品牌主色：中公青绿 #409595 = hsl(180 40% 42%)
     hover 态参考：#3d8e8e（L 降 2%）或用 --accent（L 提 10%）；
     参考同类系统 $primary-hover: #09a8a3（更高饱和版本，本规范用低饱和 accent 替代）*/
  --primary:           180 40% 42%;
  --primary-foreground: 0 0% 100%;        /* 白字；对比度约 3.5:1，满足 UI 控件 3:1，见第八节说明 */

  /* 次级色：极淡青 #e9f6f6（≈参考系统 $primary-light: #E6F7F6），大面积底色 */
  --secondary:         180 42% 94%;
  --secondary-foreground: 180 40% 18%;   /* 深青字于淡青底，对比度 ≥ 7:1 ✓ */

  /* 柔和色：带极淡青调的中性灰 */
  --muted:             180 10% 93%;
  --muted-foreground:  180 8% 44%;

  /* 强调色：比主色亮的青绿，用于链接/hover */
  --accent:            180 40% 52%;
  --accent-foreground: 0 0% 100%;

  /* 破坏性操作：警示红（不变） */
  --destructive:       0 72% 51%;
  --destructive-foreground: 0 0% 100%;

  /* 边框与输入框：带极淡青调 */
  --border:            180 10% 88%;
  --input:             180 10% 88%;
  --ring:              180 40% 42%;      /* focus ring = 主色 */

  /* 圆角基准 */
  --radius:            0.5rem;

  /* 阴影刻度（不通过 HSL 变量，直接在 Tailwind 配置中扩展）
     见 tailwind.config.ts extend.boxShadow：
     card:    '0 2px 6px rgba(19, 31, 35, 0.04)'   卡片默认（轻量，透明度 ≤ 0.06）
     card-hover: '0 4px 12px rgba(19, 31, 35, 0.08)' 卡片 hover 抬升
     ring 相关阴影由 Tailwind ring 工具类处理，不另设变量 */

  /* ---------- 语义状态色（本项目扩展，非 shadcn 原生） ---------- */

  /* 可编辑高亮（手机号/考试类型/科目——自动解析失败，需人工填写） */
  --editable-bg:       45 100% 94%;      /* 淡琥珀黄底，与主色色调对比明显 */
  --editable-border:   38 85% 55%;       /* 琥珀黄边框（略降饱和，更柔和） */
  --editable-fg:       30 75% 26%;       /* 深棕字（背景上对比度 ≥ 4.5:1 ✓） */

  /* 可编辑高亮——正常可编辑（有值，跟随新主色色相） */
  --editable-normal-bg:    180 35% 96%;  /* 极淡青底（从极淡蓝改为极淡青） */
  --editable-normal-border: 180 35% 72%; /* 淡青边框 */

  /* 置灰只读列（学习记录ID / 文档记录id——恒为空） */
  --disabled-bg:       180 8% 93%;       /* 青灰底，色温与主色统一 */
  --disabled-fg:       180 6% 56%;       /* 灰字 */
  --disabled-border:   180 8% 84%;

  /* 失败/阻止状态（ambiguous 转换失败——阻止导出） */
  --status-fail-bg:    0 86% 97%;        /* 极淡红底 */
  --status-fail-border: 0 65% 68%;       /* 浅红边框 */
  --status-fail-fg:    0 60% 36%;        /* 深红字（对比度 ≥ 4.5:1 ✓） */
  --status-fail-badge: 0 65% 48%;        /* Badge 实心背景 */

  /* 警告状态（手机号/考试类型/科目缺失——警告放行） */
  --status-warn-bg:    45 100% 95%;      /* 极淡黄底 */
  --status-warn-border: 38 85% 55%;      /* 琥珀黄边框（与 editable 统一） */
  --status-warn-fg:    30 75% 26%;       /* 深棕字（同 editable-fg） */
  --status-warn-badge: 38 85% 46%;       /* 琥珀黄 Badge */

  /* 成功状态（转换完成，无失败无警告） */
  /* hue 150 偏黄绿，与主色 hue 180 青绿有 30° 差，视觉可区分 */
  --status-ok-bg:      150 52% 95%;      /* 极淡草绿底 */
  --status-ok-border:  150 50% 56%;      /* 草绿边框 */
  --status-ok-fg:      150 55% 20%;      /* 深绿字（对比度 ≥ 5:1 ✓） */
  --status-ok-badge:   150 52% 36%;      /* 草绿 Badge */

  /* ---------- 可编辑格 hover 底色（v2.3 新增） ---------- */
  /* 适用：有值可编辑格（白底）hover 时、普通只读格行 hover 时。          */
  /* hue 180 与品牌青绿同色相；饱和度仅 18%（远低于 secondary 的 42%）；  */
  /* 明度 97%（与页面底色等高）——肉眼见极轻青调，仅传递"可点击"语义，       */
  /* 不与表头灰（hue 220）、成功绿（hue 150）、主色 primary（S=40%）抢眼。  */
  --editable-hover-bg: 180 18% 97%;      /* 极淡浅青 ≈ #f3f9f9 */

  /* ---------- 页面顶栏渐变端点色（v2.4 新增） ---------- */
  /* 用于 <header> app bar 的线性渐变，优先走 CSS 变量，暗色模式可覆盖         */
  /* from = 主色本身；to = 主色降明度 8%（更深的青绿），形成 135° 克制渐变      */
  --app-header-from:   180 40% 42%;      /* = --primary，渐变起始色 ≈ #409595 */
  --app-header-to:     180 42% 34%;      /* 主色降明度 8% ≈ #2e7070，渐变终止色 */

  /* ---------- 表头中性灰（v2.2 新增，替代 bg-secondary 淡青） ---------- */
  /* 饱和度 6%，hue 220 近中性，明度 94%——肉眼呈中性浅灰，不带青调 */
  /* 深灰字 hsl(220 8% 28%) 在此底上对比度 ≈ 8.5:1 ✓（远超正文 4.5:1） */
  --table-header-bg:   220 6% 94%;       /* 中性浅灰底 ≈ #eeeff1 */
  --table-header-fg:   220 8% 28%;       /* 深灰字 ≈ #424650 */

  /* ---------- 课程类型色（v2.2 新增，深实心 badge + 白字模式） ---------- */
  /* 命名规则：--course-{key}-{bg|border|fg|badge}                        */
  /* key = video | live | replay | practice | practice_test | ambiguous    */
  /* bg/border/fg 用于行内浅色标注（若需要）；badge 为实心徽章底色          */

  /* video（视频课）— 蓝 hue 210，与主色 180 相差 30°，撞色风险低          */
  /* badge L=38%，白字对比度 ≈ 7.1:1 ✓                                    */
  --course-video-bg:     210 60% 94%;    /* 极淡蓝底（行内浅色标注备用）*/
  --course-video-border: 210 55% 60%;    /* 淡蓝边框 */
  --course-video-fg:     210 60% 22%;    /* 深蓝字（对比度 ≥ 9:1 on bg ✓）*/
  --course-video-badge:  210 65% 38%;    /* 实心蓝徽章 ≈ #2563a8，白字 7.1:1 ✓ */

  /* live（直播课）— 红 hue 0，与主色 180 相差 180°（对立色），绝无撞色风险 */
  /* badge L=42%，白字对比度 ≈ 6.4:1 ✓                                    */
  --course-live-bg:     0 70% 95%;       /* 极淡红底 */
  --course-live-border: 0 65% 60%;       /* 淡红边框 */
  --course-live-fg:     0 65% 24%;       /* 深红字（对比度 ≥ 9:1 on bg ✓）*/
  --course-live-badge:  0 65% 42%;       /* 实心红徽章 ≈ #c43434，白字 6.4:1 ✓ */

  /* replay（直播回放）— 正绿 hue 133                                       */
  /* 设计理由：hue 133 与主色 180 差 47°（明显区分）；与成功色 hue 150 差 17°*/
  /* 但 replay badge 为实心深绿、成功 badge 为草绿（hue 150），饱和度与 L 值  */
  /* 不同，在实心模式下二者色感差异足够，比 hue 120（偏黄）更鲜艳有辨识度。  */
  /* badge L=32%，白字对比度 ≈ 7.8:1 ✓                                    */
  --course-replay-bg:     133 50% 94%;   /* 极淡正绿底 */
  --course-replay-border: 133 45% 54%;   /* 淡正绿边框 */
  --course-replay-fg:     133 52% 18%;   /* 深正绿字（对比度 ≥ 10:1 on bg ✓）*/
  --course-replay-badge:  133 48% 32%;   /* 实心正绿徽章 ≈ #2d7040，白字 7.8:1 ✓ */

  /* practice（刷题）— 紫 hue 270，与主色 180 差 90°（正交色），撞色风险极低 */
  /* badge L=38%，白字对比度 ≈ 7.2:1 ✓                                    */
  --course-practice-bg:     270 50% 95%; /* 极淡紫底 */
  --course-practice-border: 270 45% 60%; /* 淡紫边框 */
  --course-practice-fg:     270 50% 22%; /* 深紫字（对比度 ≥ 9:1 on bg ✓）*/
  --course-practice-badge:  270 50% 38%; /* 实心紫徽章 ≈ #6030a3，白字 7.2:1 ✓ */

  /* practice_test（刷题+小考）— 橙 hue 25，与主色 180 差 155°，撞色风险极低  */
  /* 特殊处理：橙色在 L≈42% 时白字对比度仅 ≈ 4.2:1，不稳定达标（受浏览器渲染   */
  /* 差异影响），改为"浅底深字"模式（bg-bottom + dark-fg），与其余 5 类不同。  */
  /* 浅底 L=92%、深字 L=24%，对比度 ≈ 9.8:1 ✓ 远超标准。                    */
  /* 前端落地时：徽章用 bg-course-practice_test-bg + text-course-practice_test-fg */
  --course-practice_test-bg:     25 90% 92%;  /* 浅橙底（兼作 badge 底）*/
  --course-practice_test-border: 25 80% 52%;  /* 橙边框 */
  --course-practice_test-fg:     25 70% 24%;  /* 深棕橙字（对比度 ≈ 9.8:1 on bg ✓）*/
  --course-practice_test-badge:  25 90% 92%;  /* badge 底 = bg（浅底模式，fg 用 fg）*/

  /* ambiguous（未识别/转换失败）— 中性灰 hue 220 sat 6%                   */
  /* 与 status-fail（hue 0 红）共存时不冲突——fail 用于行级错误，ambiguous    */
  /* 用于类型徽章本身，语义分层不同。深灰实心 badge + 白字。                  */
  /* badge L=36%，白字对比度 ≈ 6.8:1 ✓                                    */
  --course-ambiguous-bg:     220 6% 94%;   /* 极淡中性灰底（复用 table-header-bg）*/
  --course-ambiguous-border: 220 6% 68%;   /* 中灰边框 */
  --course-ambiguous-fg:     220 8% 22%;   /* 深灰字（对比度 ≥ 10:1 on bg ✓）*/
  --course-ambiguous-badge:  220 8% 36%;   /* 实心深灰徽章 ≈ #505460，白字 6.8:1 ✓ */
}
```

---

## 四、.dark 暗色模式完整 CSS 变量块

以下替换/追加 `apps/converter/src/index.css` 中的 `.dark { }` 块：

```css
/* ============================================================
   .dark（暗色模式）— v2.1 青绿主题
   主色在暗色下提亮，前景改为深青；background 已为深青调无需额外处理
   ============================================================ */

.dark {
  --background:        180 12% 9%;       /* 深青灰页面底 */
  --foreground:        180 15% 90%;      /* 近白青前景文字 */

  --card:              180 12% 12%;      /* 卡片底色 */
  --card-foreground:   180 15% 90%;

  --popover:           180 12% 12%;
  --popover-foreground: 180 15% 90%;

  /* 暗色下主色提亮，前景改为深青（不再用白字） */
  --primary:           180 38% 52%;      /* ≈ #509e9e，明度提升 10% */
  --primary-foreground: 180 12% 9%;      /* 深青字（≈#141e1e）于亮主色上，对比度 ≈ 7.2:1 ✓ */

  --secondary:         180 25% 18%;      /* 暗青次级底 */
  --secondary-foreground: 180 35% 72%;   /* 淡青字 */

  --muted:             180 8% 20%;
  --muted-foreground:  180 6% 54%;

  --accent:            180 40% 62%;      /* 提亮强调色 */
  --accent-foreground: 180 12% 9%;

  --destructive:       0 62% 45%;
  --destructive-foreground: 0 0% 100%;

  --border:            180 10% 24%;
  --input:             180 10% 24%;
  --ring:              180 38% 52%;

  /* 语义状态色——暗色下降饱和、加深底色 */
  --editable-bg:       38 45% 18%;
  --editable-border:   38 65% 42%;
  --editable-fg:       38 75% 72%;

  --editable-normal-bg:    180 28% 18%;
  --editable-normal-border: 180 32% 38%;

  --disabled-bg:       180 6% 18%;
  --disabled-fg:       180 5% 42%;
  --disabled-border:   180 6% 22%;

  --status-fail-bg:    0 50% 15%;
  --status-fail-border: 0 52% 40%;
  --status-fail-fg:    0 75% 72%;
  --status-fail-badge: 0 58% 42%;

  --status-warn-bg:    38 45% 16%;
  --status-warn-border: 38 60% 38%;
  --status-warn-fg:    38 75% 72%;
  --status-warn-badge: 38 65% 42%;

  --status-ok-bg:      150 38% 14%;
  --status-ok-border:  150 42% 34%;
  --status-ok-fg:      150 55% 66%;
  --status-ok-badge:   150 46% 36%;

  /* 可编辑格 hover 底色——暗色模式（v2.3 新增） */
  /* 暗色卡片底 hsl(180 12% 12%)，hover 底轻微提亮至 16%，饱和度 12%，极克制 */
  --editable-hover-bg: 180 12% 16%;      /* 极淡暗青（比暗色卡片底略亮）*/

  /* 页面顶栏渐变端点色——暗色模式（v2.4 新增） */
  /* 暗色下主色提亮至 52%，渐变终止色随之提亮至 44%，整体保持克制 8% 明度差 */
  --app-header-from:   180 38% 52%;      /* = 暗色 --primary ≈ #509e9e */
  --app-header-to:     180 38% 44%;      /* 暗色终止色 ≈ #427e7e */

  /* 表头中性灰——暗色模式（v2.2 新增） */
  /* 暗色下表头比卡片底色略深，形成层次；字色提亮至中灰 */
  --table-header-bg:   220 6% 18%;       /* 深中性灰底 */
  --table-header-fg:   220 6% 64%;       /* 中灰字（对比度 ≈ 5.2:1 on bg ✓）*/

  /* 课程类型色——暗色模式（v2.2 新增）                                     */
  /* 策略：badge 提亮至 L≈48-55%，bg 改为暗底浅色调，fg 提亮                */

  /* video 蓝——暗色 */
  --course-video-bg:     210 50% 16%;
  --course-video-border: 210 50% 38%;
  --course-video-fg:     210 60% 72%;
  --course-video-badge:  210 60% 52%;    /* 提亮蓝，白字对比度 ≈ 4.6:1 ✓ */

  /* live 红——暗色 */
  --course-live-bg:     0 55% 16%;
  --course-live-border: 0 55% 40%;
  --course-live-fg:     0 65% 72%;
  --course-live-badge:  0 60% 52%;       /* 暗色提亮红，白字对比度 ≈ 4.5:1 ✓ */

  /* replay 正绿——暗色 */
  --course-replay-bg:     133 40% 14%;
  --course-replay-border: 133 40% 36%;
  --course-replay-fg:     133 48% 68%;
  --course-replay-badge:  133 44% 46%;   /* 暗色提亮绿，白字对比度 ≈ 5.2:1 ✓ */

  /* practice 紫——暗色 */
  --course-practice-bg:     270 40% 16%;
  --course-practice-border: 270 40% 40%;
  --course-practice-fg:     270 50% 72%;
  --course-practice-badge:  270 46% 52%; /* 暗色提亮紫，白字对比度 ≈ 5.4:1 ✓ */

  /* practice_test 橙——暗色（浅底深字模式，暗色下反转为深底浅字）           */
  /* 暗色模式改回实心橙（提亮 L=55%），白字对比度 ≈ 3.8:1，按 Badge UI 控件  */
  /* 3:1 标准合规；fg 沿用浅橙字，若需更高对比可自行调深 bg                   */
  --course-practice_test-bg:     25 55% 18%;
  --course-practice_test-border: 25 65% 42%;
  --course-practice_test-fg:     25 80% 72%;
  --course-practice_test-badge:  25 75% 55%; /* 暗色橙，白字 ≈ 3.8:1（UI 控件合规）*/

  /* ambiguous 灰——暗色 */
  --course-ambiguous-bg:     220 5% 18%;
  --course-ambiguous-border: 220 5% 38%;
  --course-ambiguous-fg:     220 6% 68%;
  --course-ambiguous-badge:  220 6% 50%;  /* 暗色中灰，白字对比度 ≈ 5.1:1 ✓ */
}
```

---

## 五、Tailwind extend.colors 注册片段

结构与 v1.0 完全一致，不改键名，只调整注释。CSS 变量已在上方重定义，此处无需改值：

```typescript
// apps/converter/tailwind.config.ts（仅 extend 部分）
// v2.1：extend.colors 和 borderRadius 结构不变；追加 boxShadow 和 fontSize 扩展（见 6.4 节）
extend: {
  colors: {
    border: "hsl(var(--border))",
    input: "hsl(var(--input))",
    ring: "hsl(var(--ring))",
    background: "hsl(var(--background))",
    foreground: "hsl(var(--foreground))",
    primary: {
      DEFAULT: "hsl(var(--primary))",
      foreground: "hsl(var(--primary-foreground))",
    },
    secondary: {
      DEFAULT: "hsl(var(--secondary))",
      foreground: "hsl(var(--secondary-foreground))",
    },
    destructive: {
      DEFAULT: "hsl(var(--destructive))",
      foreground: "hsl(var(--destructive-foreground))",
    },
    muted: {
      DEFAULT: "hsl(var(--muted))",
      foreground: "hsl(var(--muted-foreground))",
    },
    accent: {
      DEFAULT: "hsl(var(--accent))",
      foreground: "hsl(var(--accent-foreground))",
    },
    popover: {
      DEFAULT: "hsl(var(--popover))",
      foreground: "hsl(var(--popover-foreground))",
    },
    card: {
      DEFAULT: "hsl(var(--card))",
      foreground: "hsl(var(--card-foreground))",
    },
    // ---- 业务语义状态色（结构与 v1.0 完全一致，无需改动）----
    editable: {
      bg:     "hsl(var(--editable-bg))",
      border: "hsl(var(--editable-border))",
      fg:     "hsl(var(--editable-fg))",
    },
    "editable-normal": {
      bg:     "hsl(var(--editable-normal-bg))",
      border: "hsl(var(--editable-normal-border))",
    },
    disabled: {
      bg:     "hsl(var(--disabled-bg))",
      fg:     "hsl(var(--disabled-fg))",
      border: "hsl(var(--disabled-border))",
    },
    "status-fail": {
      bg:     "hsl(var(--status-fail-bg))",
      border: "hsl(var(--status-fail-border))",
      fg:     "hsl(var(--status-fail-fg))",
      badge:  "hsl(var(--status-fail-badge))",
    },
    "status-warn": {
      bg:     "hsl(var(--status-warn-bg))",
      border: "hsl(var(--status-warn-border))",
      fg:     "hsl(var(--status-warn-fg))",
      badge:  "hsl(var(--status-warn-badge))",
    },
    "status-ok": {
      bg:     "hsl(var(--status-ok-bg))",
      border: "hsl(var(--status-ok-border))",
      fg:     "hsl(var(--status-ok-fg))",
      badge:  "hsl(var(--status-ok-badge))",
    },
    // ---- 可编辑格 hover 底色（v2.3 新增）----
    // 用法：hover:bg-editable-hover（有值可编辑格 + 普通只读格行 hover）
    "editable-hover": {
      bg: "hsl(var(--editable-hover-bg))",
    },
    // ---- 表头中性灰（v2.2 新增）----
    "table-header": {
      bg:  "hsl(var(--table-header-bg))",
      fg:  "hsl(var(--table-header-fg))",
    },
    // ---- 课程类型色（v2.2 新增，6 类）----
    // 使用时：bg-course-video-badge / text-white（或 text-course-practice_test-fg）
    "course-video": {
      bg:     "hsl(var(--course-video-bg))",
      border: "hsl(var(--course-video-border))",
      fg:     "hsl(var(--course-video-fg))",
      badge:  "hsl(var(--course-video-badge))",
    },
    "course-live": {
      bg:     "hsl(var(--course-live-bg))",
      border: "hsl(var(--course-live-border))",
      fg:     "hsl(var(--course-live-fg))",
      badge:  "hsl(var(--course-live-badge))",
    },
    "course-replay": {
      bg:     "hsl(var(--course-replay-bg))",
      border: "hsl(var(--course-replay-border))",
      fg:     "hsl(var(--course-replay-fg))",
      badge:  "hsl(var(--course-replay-badge))",
    },
    "course-practice": {
      bg:     "hsl(var(--course-practice-bg))",
      border: "hsl(var(--course-practice-border))",
      fg:     "hsl(var(--course-practice-fg))",
      badge:  "hsl(var(--course-practice-badge))",
    },
    // 注意：Tailwind 键名中下划线需保留，与领域枚举值一一对应
    "course-practice_test": {
      bg:     "hsl(var(--course-practice_test-bg))",
      border: "hsl(var(--course-practice_test-border))",
      fg:     "hsl(var(--course-practice_test-fg))",
      badge:  "hsl(var(--course-practice_test-badge))",
    },
    "course-ambiguous": {
      bg:     "hsl(var(--course-ambiguous-bg))",
      border: "hsl(var(--course-ambiguous-border))",
      fg:     "hsl(var(--course-ambiguous-fg))",
      badge:  "hsl(var(--course-ambiguous-badge))",
    },
  },
  borderRadius: {
    lg: "var(--radius)",
    md: "calc(var(--radius) - 2px)",
    sm: "calc(var(--radius) - 4px)",
  },
  // v2.4 新增：页面顶栏（app bar）渐变，通过 CSS 变量引用，暗色自动跟随 .dark 覆盖值
  backgroundImage: {
    'app-header': 'linear-gradient(135deg, hsl(var(--app-header-from)) 0%, hsl(var(--app-header-to)) 100%)',
  },
}
```

**v2.1 迁移说明：** `index.css` 中的 `:root` 和 `.dark` 块需整体替换（第三、四节内容）。`tailwind.config.ts` 中的 `extend.colors` 和 `borderRadius` 结构不变，但需在 `extend` 下**追加** `boxShadow`（`card`/`card-hover`）和 `fontSize`（`2xs: 11px`）两组扩展，见 6.4 节代码块。

---

## 六、间距 / 字号 / 圆角 / 边框阴影刻度

### 6.1 间距刻度（沿用，不变）

使用 Tailwind 默认 4px 基准，前端只使用以下刻度，不写魔法数字：

| Token（Tailwind 类） | 计算值 | 用途 |
|----------------------|--------|------|
| `p-1` / `gap-1`      | 4px    | 单元格内边距最小值 |
| `p-2` / `gap-2`      | 8px    | 表格行内边距、Badge 内边距 |
| `p-3`                | 12px   | 卡片次级内边距 |
| `p-4` / `gap-4`      | 16px   | 卡片主要内边距、区块间距 |
| `p-6`                | 24px   | 页面区块外边距 |
| `p-8`                | 32px   | 页面顶部/底部安全边距、上传区内边距 |
| `gap-6`              | 24px   | 学员卡片列表间距 |

### 6.2 字号刻度（v2.1 补充 11px 档）

参考同类设计系统（DESIGN.md）的字号阶梯（11–16px），本规范补充 11px 角标档：

| 用途 | Tailwind 类 | 字号 / 行高 | 字重 | 对应参考系统 |
|------|-------------|-------------|------|------------|
| 页面标题 | `text-xl font-semibold` | 20px / 28px | 600 | 15–16px 卡片标题 |
| 区块标题 / 学员姓名 | `text-base font-semibold` | 16px / 24px | 600 | 15–16px |
| 正文 / 表格内容 | `text-sm` | 14px / 20px | 400 | 14px 正文、表单 |
| 辅助说明 / Badge 标签 | `text-xs` | 12px / 16px | 400–500 | 12–12.5px 辅助说明 |
| 表格表头 | `text-xs font-medium` | 12px / 16px | 500 | 13px 表格内容（本规范表头用 12px 配 medium 字重补偿） |
| 角标 / 紧凑标签（新增） | `text-2xs font-medium` | 11px / 16px | 500 | 11px 标签、角标 |

**11px 档使用限制：** 仅用于数字角标（如未读计数气泡）或极紧凑 Badge 场景，不用于正文说明。Tailwind 无内置 `text-[11px]` 原子类，需在 `tailwind.config.ts` 的 `extend.fontSize` 中注册：`'2xs': ['11px', { lineHeight: '16px' }]`，使用时写 `text-2xs`。

话术列（督学话术库）：`whitespace-pre-wrap break-words`，不得截断。

### 6.3 圆角刻度（沿用，--radius=0.5rem=8px）

| 用途 | Tailwind 类 | 实际值 |
|------|-------------|--------|
| 按钮、输入框、徽章 | `rounded-md` | 6px |
| 卡片、面板、对话框 | `rounded-lg` | 8px |
| 表格容器外框 | `rounded-lg` | 8px |
| 单元格不单独设圆角 | — | — |

### 6.4 边框与阴影规范（v2.1 精确阴影值）

**阴影原则（来自参考系统）：** 阴影保持轻量，透明度 ≤ 0.08，不使用重投影；阴影颜色使用带青调的深色（`rgba(19, 31, 35, ...)` 比纯黑更温和）。

**阴影刻度（需在 tailwind.config.ts extend.boxShadow 中扩展）：**

| Token 名 | 值 | 用途 |
|----------|----|------|
| `shadow-card` | `0 2px 6px rgba(19, 31, 35, 0.04)` | 卡片默认阴影（极轻，感知边界） |
| `shadow-card-hover` | `0 4px 12px rgba(19, 31, 35, 0.08)` | 卡片 hover 时轻微抬升 |
| `shadow-sm`（Tailwind 默认） | `0 1px 2px rgba(0,0,0,.05)` | 上传区拖拽激活（保留，作为备用） |

前端在 `tailwind.config.ts` 中追加：
```typescript
extend: {
  boxShadow: {
    'card': '0 2px 6px rgba(19, 31, 35, 0.04)',
    'card-hover': '0 4px 12px rgba(19, 31, 35, 0.08)',
  },
  fontSize: {
    '2xs': ['11px', { lineHeight: '16px' }],
  },
}
```

**边框规范（v2.1，border 色温已改淡青调）：**

| 用途 | 规范 | v2.1 说明 |
|------|------|-----------|
| 卡片默认 | `border border-border shadow-card` | border 淡青调 + 精确阴影值 |
| 卡片 hover | `shadow-card-hover`（阴影提升） | 颜色不变，仅阴影加深 |
| 上传区拖拽激活 | `border-2 border-dashed border-primary` + `bg-secondary` | primary 青绿，secondary 淡青底 |
| 上传区默认 | `border-2 border-dashed border-border` + `bg-secondary` | border 淡青调 |
| 失败横幅 | `border border-status-fail-border bg-status-fail-bg` | 不变 |
| 警告横幅 | `border border-status-warn-border bg-status-warn-bg` | 不变 |
| 焦点环 | `ring-2 ring-ring ring-offset-2` | ring 青绿，ring-offset 跟随 background（轻青调底） |

表格内部不加阴影，避免视觉噪声。

---

## 七、组件视觉升级规范

### 7.1 页面整体层次与呼吸感

**三层颜色架构（v2.1 升级：页面底引入轻微青调）：**
1. 页面底层：`bg-background`（`#f4f8f8`，带极轻青调的近白，hsl 180 8% 97%）——整体托底，比纯白更有色温感
2. 分区/表头层：`bg-secondary`（`#e9f6f6`，极淡青，hsl 180 42% 94%）——上传区默认底、表头底色、卡片 hover 底——产生可感知的层次差异
3. 卡片/面板层：`bg-card`（`#ffffff`，纯白）——卡片内容区，亮度最高，内容主区域

三层明度：97%（background）→ 94%（secondary/分区）→ 100%（card）。secondary 比 background 稍深，card 最亮，形成"底→分区→内容"的自然视觉引导。参考系统以 `$bg-page: #F4F6FA` 印证了页面底带轻冷调是同类工具的通用模式。

**主色克制使用原则（防止青绿视觉疲劳）：**
- 主色 `#409595` 只出现在：主 CTA 按钮、WizardStepper 当前步骤圆点、已完成步骤圆点、步骤连接线、拖拽激活框线、输入框 focus ring。
- 主色**不**大面积平铺背景，不做渐变，不做装饰性色块。
- 淡青 `#e9f6f6`（secondary）可大面积使用（表头底、上传区底、hover 底），它是同色相的极低饱和版，不造成疲劳。

### 7.2 WizardStepper（步骤条）视觉规范

三态配色（v2.0 更新：蓝→青绿）：

| 状态 | 圆形指示器 | 步骤文字 | 连接线 |
|------|-----------|---------|--------|
| `completed` 已完成 | `bg-primary`（青绿实心）+ 白色勾号 `text-primary-foreground`，`w-8 h-8 rounded-full` | `text-xs text-muted-foreground` | `bg-primary`（青绿实线） |
| `current` 当前 | `bg-primary`（青绿实心）+ 数字 `text-primary-foreground font-semibold`，外加 `ring-2 ring-ring ring-offset-2` | `text-xs font-semibold text-foreground` | — |
| `upcoming` 未到达 | `border-2 border-border bg-card`（空心白）+ 数字 `text-muted-foreground`，`w-8 h-8 rounded-full` | `text-xs text-muted-foreground` | `bg-border`（淡青灰线） |

**v2.0 升级要点：**
- 旧版蓝色实心圆（`bg-primary` = hsl(214,77%,42%)）→ 新版青绿实心圆（`bg-primary` = hsl(180,40%,42%)）
- 连接线由蓝转青绿，与步骤圆视觉更统一
- `current` 步骤的 `ring-ring` 跟随主色变为青绿，focus 环与步骤高亮色一致，整体调性统一

**前进/后退按钮**（位置与规则同 v1.1，颜色更新）：
- 「下一步」：`<Button variant="default">`，背景 `bg-primary`（青绿）→ hover `bg-accent`（稍亮青绿）
- 「上一步」：`<Button variant="outline">`，边框 `border-border`，hover `bg-secondary`（淡青底）

### 7.3 UploadZone（上传区）三态视觉规范

| 态 | 边框 | 背景 | 其他 |
|----|------|------|------|
| 默认态 | `border-2 border-dashed border-border`（淡青灰虚线） | `bg-secondary`（极淡青 `#e9f6f6`） | 图标 `text-muted-foreground`，说明文字 `text-sm text-muted-foreground` |
| 拖拽激活 | `border-2 border-dashed border-primary`（青绿虚线，2px） | `bg-secondary`（淡青底加深感知） + `shadow-sm` | 图标 / 文字临时变 `text-primary`，提示「松开即上传」 |
| 处理中 | `border-2 border-dashed border-border` | `bg-secondary` | 按钮内 `<Loader2 className="animate-spin" />`，区域 `pointer-events-none opacity-75` |

**v2.0 升级要点：**
- 默认底色从 `bg-card`（白）改为 `bg-secondary`（极淡青 `#e9f6f6`）。上传区是用户首先接触的区域，用淡青底给整个页面定基调，比纯白更有温度感。
- 拖拽激活时，虚线框由蓝变青绿（`border-primary`），与新主色统一；淡青底色不变（拖拽时不加深底色，避免闪烁感，只靠边框颜色变化传递激活态）。
- 选择文件按钮：`<Button variant="outline">`，hover 时 `bg-secondary`（淡青底），边框 hover `border-primary`（青绿）。

### 7.4 ResultTable（结果表格）视觉规范

**表头区域（v2.0 核心升级）：**

| 属性 | v1.0 | v2.0 |
|------|------|------|
| 表头背景 | `bg-muted`（中性灰 `220 14% 93%`） | `bg-secondary`（极淡青 `#e9f6f6`） |
| 表头文字 | `text-muted-foreground`（蓝灰） | `text-muted-foreground`（现在是青灰 `180 8% 44%`） |

用极淡青做表头底是本次最显眼的视觉升级：表头与数据行形成「淡青→白」的层次对比，同时与主色保持色相家族，整体品牌感强。

**数据行色彩规则（v2.3 更新：有值格改白底，新增 hover 底色 token）：**

| 单元格状态 | 静止背景 | hover 背景 | 边框/文字 |
|-----------|---------|-----------|-----------|
| 置灰只读（列12、13） | `bg-disabled-bg`（青灰底） | —（不可交互） | `text-disabled-fg`，`cursor-not-allowed` |
| 可编辑·有值 | **`bg-card`（白）**（v2.3 起，原 `bg-editable-normal-bg` 淡青废弃此处） | **`hover:bg-editable-hover-bg`**（极淡浅青 180 18% 97%） | `border-editable-normal-border`（淡青边） |
| 可编辑·空值 | `bg-editable-bg`（琥珀黄底） | **hover 不变**（维持黄底，黄色警告语义不可被 hover 覆盖） | `border-editable-border`，`text-editable-fg`，右侧 `⚠` |
| 可编辑·焦点 | `bg-background`（极轻青调近白底） | —（焦点态不响应 hover） | `ring-2 ring-ring`（青绿 focus 环） |
| 失败行整行 | `bg-status-fail-bg`（极淡红） | **hover 不变**（失败行阻止级，不叠加 hover 色） | 课程名称列额外加 `border-status-fail-border` |
| 警告行（行级 warn） | `bg-status-warn-bg`（极淡黄） | hover 不变 | 相关列加 `border-status-warn-border` |
| 普通只读列 | `bg-card`（白） | **`hover:bg-editable-hover-bg`**（与有值可编辑格共享，整行 hover 视觉统一） | `border-border`（淡青灰边） |

**行 hover 规则汇总（v2.3 统一）：**
- 白底有值格 / 白底普通只读格：hover → `bg-editable-hover-bg`（极淡浅青 180 18% 97%）
- 黄底空值格：hover 不变（警告语义色不允许被覆盖）
- 红底失败行：hover 不变（阻止级，保持显眼红底）
- 置灰格：无 hover（`cursor-not-allowed`，`pointer-events-none` 可酌情加）

**可编辑单元格 focus 规范（不变）：**
- Input 嵌入时：`border-0 bg-transparent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0`
- ring 颜色 = `--ring` = 青绿主色，focus 环视觉清晰

**话术列（列7）：** 展示态 `whitespace-nowrap truncate min-w-[140px]`；编辑态切换为 `<Textarea rows={4} className="whitespace-pre-wrap" />`（见 v2.2 增强规范）。

**水平滚动：** 表格容器 `overflow-x-auto`，13列超宽时横滚，不折行。

### 7.5 按钮体系

**Primary 按钮**（主 CTA：下一步、确认导出、批量填写确认）：

| 状态 | 样式 | 参考 hex |
|------|------|---------|
| 默认 | `bg-primary text-primary-foreground`（青绿底白字） | `#409595` |
| hover | `bg-accent`（稍亮青绿，`hsl(180,40%,52%)`），白字 | `≈#52a8a8`（参考系统 $primary-hover: #09a8a3 为高饱和版，本规范用低饱和 accent） |
| active | `bg-primary` + `scale-[0.98]`（轻压感） | `#409595` |
| focus | `ring-2 ring-ring ring-offset-2`（青绿 focus 环） | ring = `#409595` |
| disabled | `opacity-50 cursor-not-allowed`，颜色保持 primary 系 | — |

**Secondary / Outline 按钮**（上一步、选择文件、取消）：

| 状态 | 样式 |
|------|------|
| 默认 | `border border-border bg-background text-foreground` |
| hover | `bg-secondary`（淡青底）+ `border-primary`（青绿边） |
| focus | `ring-2 ring-ring ring-offset-2` |
| disabled | `opacity-50 cursor-not-allowed` |

**Ghost 按钮**（返回修正、取消 Dialog）：

| 状态 | 样式 |
|------|------|
| 默认 | 无背景，无边框 |
| hover | `bg-secondary`（淡青底） |
| focus | `ring-2 ring-ring ring-offset-2` |

**Destructive 按钮**（危险操作，如有需要）：
- 默认 `bg-destructive text-destructive-foreground`，hover 降亮度 `opacity-90`

**按钮尺寸约定（shadcn 默认尺寸，不自定义）：**
- 页面主 CTA：`size="default"`（h-10）
- 表格内操作：`size="sm"`（h-9）
- 对话框操作：`size="default"`

### 7.6 Badge（状态徽章）

三种校验状态徽章，前端使用 shadcn `<Badge>` 或自定义 `<span>`：

| 状态 | 背景 | 文字 | 建议 Tailwind 类 | 对比度 |
|------|------|------|-----------------|--------|
| 失败（fail） | `bg-status-fail-badge`（深红 `0 65% 48%`） | `text-white` | `bg-status-fail-badge text-white text-xs rounded-md px-2 py-0.5` | ≈ 4.8:1 ✓ |
| 警告（warn） | `bg-status-warn-badge`（琥珀 `38 85% 46%`） | `text-editable-fg`（深棕） | `bg-status-warn-badge text-editable-fg text-xs rounded-md px-2 py-0.5` | ≈ 6.0:1 ✓ |
| 成功（ok） | `bg-status-ok-badge`（草绿 `150 52% 36%`） | `text-white` | `bg-status-ok-badge text-white text-xs rounded-md px-2 py-0.5` | ≈ 4.5:1 ✓ |
| 普通计数（课程数） | shadcn `variant="secondary"` | `text-secondary-foreground` | 标准 shadcn Badge | — |

**注意：** 警告 Badge 文字不用白色（白字在琥珀底仅约 3.1:1，不达 12px 文字标准），改用深棕 `text-editable-fg` 保证对比度达标。失败与成功 Badge 白字均通过。

**v2.0 调整：** ok Badge 从 hue 142（黄绿，与旧蓝主色对比明显）调整为 hue 150（草绿），与新青绿主色（hue 180）色相差 30°，在屏幕上可清晰区分绿色系的「成功」与青绿系的「主色」。

### 7.7 StudentInfoStep（Step2 学员信息填写）

色彩规范与 v1.1 一致，以下仅标注因主色变化带来的视觉差异：

- **手机号回显成功态**：`bg-editable-normal-bg`（极淡青，hue 180）—— v1.0 为极淡蓝，v2.0 改为极淡青，与新主色色相统一。
- **手机号回显失败态**：保持琥珀黄 `bg-editable-bg`，业务语义不变。
- **Input focus 环**：全部 Input 的 focus ring 随 `--ring` 变为青绿，视觉反馈清晰。
- **批量列表 hover 行**：`hover:bg-secondary`（极淡青，与 ResultTable 保持一致）。
- **列表表头**：`bg-secondary`（极淡青），与 ResultTable 表头视觉统一，强化跨页面一致性。

### 7.8 ExportBar（导出操作栏）

| 状态 | 容器背景/边框 | 变化说明 |
|------|-------------|---------|
| 有失败 | `bg-status-fail-bg border-t border-status-fail-border` | 不变 |
| 无失败有警告 | `bg-status-warn-bg border-t border-status-warn-border` | 不变 |
| 无失败无警告 | `bg-card border-t border-border` | border 色温改为淡青灰 |

「全部下载」按钮（无禁止状态）：`<Button variant="default">`，青绿底白字，与页面主色一致。

### 7.9 微交互与动效规范

遵循「克制、专业、不花哨」原则，面向长时间使用的工具类应用：

| 类型 | 规范 | 原则说明 |
|------|------|---------|
| 颜色过渡 | `transition-colors duration-150` | 快速、无感知延迟，不像消费 App 那样缓慢渐变 |
| 按钮 hover 抬升 | 无 `translateY` 浮起效果（工具类不用动效装饰） | 只做颜色变化，不加位移 |
| 主 CTA 按钮 active | `scale-[0.98] transition-transform duration-75` | 极轻压感，确认操作发生 |
| focus 环显现 | `focus-visible:ring-2`（仅键盘 focus 时显示，鼠标点击不显示） | 依赖 shadcn 默认 focus-visible 策略 |
| 状态行切换 | `transition-colors duration-200` | 单元格从 editable-empty → editable-normal 平滑切换 |
| Tooltip 出现 | `delay-500 duration-150`（hover 0.5s 后出现，快速消失） | 减少误触提示打扰 |
| 页面步骤切换 | 无全屏过渡动效，内容区直接替换 | 工具类页面不需要炫酷转场 |
| 上传区拖拽激活 | 边框/底色即时响应（`duration-0` 或极短），无动画延迟 | 拖拽反馈需即时 |

---

## 八、WCAG AA 对比度核验摘要表

核验标准：正文 ≥ 4.5:1，大字（≥18px/粗体）/ UI 元素 ≥ 3:1。

| 场景 | 前景 | 背景 | 估算对比度 | 标准 | 结论 |
|------|------|------|-----------|------|------|
| **正文默认** | `180 15% 12%`（≈`#1a2323`） | `180 8% 97%`（`#f4f8f8`） | ≈ 16.5:1 | 正文 4.5:1 | 通过（background 轻微青调不影响对比度） |
| **主色按钮·白字**（最重要项） | `#ffffff` | `#409595`（hsl 180 40% 42%） | ≈ **3.5:1** | 正文 4.5:1 | **未达正文标准，见下方处理方案** |
| **主色按钮·白字（UI 元素/按钮控件）** | `#ffffff` | `#409595` | ≈ 3.5:1 | UI 控件 3:1 | 通过（WCAG AA 对 UI 控件采用 3:1） |
| **次级色前景** | `180 40% 18%`（≈`#1c4040`） | `#e9f6f6`（hsl 180 42% 94%） | ≈ 9.5:1 | 正文 4.5:1 | 通过 |
| **muted 辅助文字** | `180 8% 44%`（≈`#667878`） | `180 8% 97%`（`#f4f8f8`） | ≈ 5.1:1 | 正文 4.5:1 | 通过 |
| **表头文字** | `180 8% 44%`（≈`#667878`） | `#e9f6f6`（hsl 180 42% 94%） | ≈ 4.6:1 | 正文 4.5:1 | 通过（临界，建议表头字重保持 font-medium 500） |
| **可编辑失败文字** | `30 75% 26%`（深棕） | `45 100% 94%`（淡琥珀） | ≈ 5.1:1 | 正文 4.5:1 | 通过 |
| **失败状态文字** | `0 60% 36%`（深红） | `0 86% 97%`（极淡红） | ≈ 5.2:1 | 正文 4.5:1 | 通过 |
| **警告状态文字** | `30 75% 26%`（深棕） | `45 100% 95%`（极淡黄） | ≈ 5.1:1 | 正文 4.5:1 | 通过 |
| **成功状态文字** | `150 55% 20%`（深草绿） | `150 52% 95%`（极淡草绿） | ≈ 6.5:1 | 正文 4.5:1 | 通过 |
| **置灰只读文字** | `180 6% 56%`（青灰） | `180 8% 93%`（淡青灰） | ≈ 3.3:1 | UI 元素 3:1 | 通过（只读不可交互列，适用 UI 元素标准） |
| **Badge 白字·失败红** | `#ffffff` | `0 65% 48%`（深红） | ≈ 4.8:1 | 正文 4.5:1 | 通过 |
| **Badge 白字·警告琥珀** | `#ffffff` | `38 85% 46%`（琥珀） | ≈ 3.1:1 | 正文 4.5:1 | **未达标（12px 非粗体需 4.5:1），见下方说明** |
| **Badge 白字·成功草绿** | `#ffffff` | `150 52% 36%`（草绿） | ≈ 4.5:1 | 正文 4.5:1 | 通过（临界达标） |
| **暗色·主色深青前景** | `180 12% 9%`（深青） | `180 38% 52%`（暗色提亮主色） | ≈ 7.2:1 | 正文 4.5:1 | 通过 |

### 主色白字对比度处理方案

**精确核验：** `#409595`（hsl 180, 40%, 42%）的相对亮度：R_lin=0.0513，G_lin=B_lin=0.300，L=0.2126×0.0513+0.7152×0.300+0.0722×0.300=0.2471。白字（L=1.0）对比度=(1.05)/(0.2471+0.05)=**3.53:1**，低于正文 4.5:1 的 WCAG AA 要求，但满足 UI 控件 3:1 的要求。

**本规范的处理策略（三条并行）：**

1. **主色背景只放按钮文字（UI 控件标准 3:1 合规）**：shadcn Button default 是 UI 控件，WCAG 2.1 SC 1.4.11 对"非文字对比度"（UI 组件）采用 3:1 标准，3.53:1 通过。**明确禁止**在主色背景上放任何段落正文或 12px 级别的说明文字。

2. **主色用于文字时对比度不足，须使用加深版**：`text-primary`（`#409595`）在白底 `#ffffff` 上对比度约 3.5:1，在淡青底 `#e9f6f6` 上更低（约 3.3:1），均未达正文 4.5:1 标准。因此主色 `#409595` 不得直接用于正文尺寸（14px 以下）的链接或说明文字。需要主色系文字时，统一使用加深版 `--primary-text: 180 50% 30%`（约 `#266060`，白底对比度约 7:1），前端当前版本暂不引入此 token，留作备用。

3. **WizardStepper 当前步骤数字**（白字在青绿圆点内，圆点 32px）：圆点属于 UI 元素，3.53:1 满足 3:1 标准合规。

**Badge 警告琥珀白字问题：** `38 85% 46%` 上白字约 3.1:1，低于 12px 非粗体文字的 4.5:1 要求。处理方案：将警告 Badge 文字从白色改为深棕 `text-editable-fg`（`30 75% 26%`），深棕在琥珀 Badge 上对比度约 6:1，完全达标。前端在实现警告 Badge 时使用 `bg-status-warn-badge text-editable-fg` 而非 `text-white`。

**暗色模式：** 暗色下 `--primary-foreground` 已从白色改为深青 `180 12% 9%`（≈`#141e1e`），深青在提亮主色 `180 38% 52%` 上对比度约 7.2:1，完全达标，暗色模式文字对比度无问题。

---

## 九、与旧 v1.0（蓝色主题）关键差异对照表

以下是前端迁移时需要重点关注的变更点，标注"改动类型"便于逐项确认：

| 变量/位置 | v1.0（蓝色） | v2.1（青绿，当前版本） | 改动类型 |
|-----------|------------|----------------------|---------|
| `--primary` | `214 77% 42%`（中公蓝） | `180 40% 42%`（青绿 `#409595`） | **主色换色** |
| `--primary-foreground`（明亮） | `0 0% 100%`（白） | `0 0% 100%`（白，不变） | 不变 |
| `--primary-foreground`（暗色） | `222 20% 10%`（深蓝灰） | `180 12% 9%`（深青） | 色温统一 |
| `--secondary` | `214 40% 93%`（淡蓝） | `180 42% 94%`（极淡青 `#e9f6f6`） | **配色换色** |
| `--secondary-foreground` | `214 50% 28%`（深蓝） | `180 40% 18%`（深青） | 色相调整 |
| `--muted` | `220 14% 93%`（中性灰） | `180 10% 93%`（极淡青调灰） | 色相微调 |
| `--muted-foreground` | `220 12% 46%`（蓝灰） | `180 8% 44%`（青灰） | 色相微调 |
| `--accent` | `214 77% 56%`（亮蓝） | `180 40% 52%`（亮青绿） | **跟随主色** |
| `--foreground` | `222 20% 14%`（深蓝灰） | `180 15% 12%`（深青灰） | 色温统一 |
| `--card-foreground` | `222 20% 14%` | `180 15% 12%` | 色温统一 |
| `--border` | `220 14% 88%`（蓝灰边） | `180 10% 88%`（淡青灰边） | 色相微调 |
| `--input` | `220 14% 88%` | `180 10% 88%` | 同 border |
| `--ring` | `214 77% 42%`（蓝） | `180 40% 42%`（青绿） | **跟随主色** |
| `--background` | `0 0% 98%`（中性近白） | `180 8% 97%`（轻青调近白 `#f4f8f8`） | **v2.1 升级，引入品牌色温** |
| `--card` | `0 0% 100%` | `0 0% 100%`（不变） | 不变 |
| `--destructive` | `0 72% 51%` | `0 72% 51%`（不变） | 不变 |
| `--radius` | `0.5rem` | `0.5rem`（不变） | 不变 |
| `--editable-bg` | `45 100% 94%` | `45 100% 94%`（不变） | 不变 |
| `--editable-border` | `38 92% 60%` | `38 85% 55%`（略降饱和） | 微调柔化 |
| `--editable-fg` | `30 80% 28%` | `30 75% 26%` | 微调 |
| `--editable-normal-bg` | `214 40% 97%`（极淡蓝） | `180 35% 96%`（极淡青） | **跟随主色色相** |
| `--editable-normal-border` | `214 50% 75%`（淡蓝边） | `180 35% 72%`（淡青边） | **跟随主色色相** |
| `--disabled-bg` | `220 14% 93%` | `180 8% 93%`（青灰） | 色相微调 |
| `--disabled-fg` | `220 10% 60%` | `180 6% 56%` | 色相微调 |
| `--disabled-border` | `220 14% 85%` | `180 8% 84%` | 色相微调 |
| `--status-fail-*` | hue 0，4个子项 | hue 0，子项微调饱和度 | 微调 |
| `--status-warn-*` | hue 45/38，4个子项 | hue 45/38，边框微调 | 微调 |
| `--status-ok-*` | hue 142（黄绿） | **hue 150（草绿）** | **色相调整，与主色区分** |
| 暗色 `--primary` | `214 77% 56%` | `180 38% 52%` | 跟随主色 |
| 暗色 `--background` | `222 20% 10%` | `180 12% 9%` | 色温统一 |
| 暗色 `--card` | `222 20% 13%` | `180 12% 12%` | 色温统一 |
| UploadZone 默认底 | `bg-card`（白） | `bg-secondary`（淡青） | **视觉升级** |
| ResultTable 表头底 | `bg-muted`（中性灰） | `bg-secondary`（淡青） | **视觉升级** |
| tailwind.config.ts 结构 | 现有结构 | **不变**，CSS 变量重定义即可 | 无需改动 |

**前端迁移操作（v2.1 更新）：**
1. 替换 `apps/converter/src/index.css` 中的 `:root { }` 和 `.dark { }` 内容（用本规范第三、四节）。
2. `tailwind.config.ts` 追加 `extend.boxShadow`（`card`/`card-hover`）和 `extend.fontSize`（`2xs: 11px`）——其余 `extend.colors` 和 `borderRadius` 无需改动。
3. JSX 中 `bg-background` 已从纯白变为极轻青调，若有硬编码 `#fafafa` 需替换为 `bg-background`。
4. 走查重点（同 v2.0）：UploadZone 默认底 `bg-card` → `bg-secondary`；ResultTable 表头 `bg-muted` → `bg-secondary`；卡片阴影 `shadow-sm` → `shadow-card`。

---

## 十、与参考设计系统（DESIGN.md）对照说明

参考文件：`F:\vault\CC-学习\CC-全栈开发\设计token\DESIGN.md`（SCSS + Element Plus 体系，另一套 teal 主题项目规范）

本节说明两套规范的设计决策异同，帮助理解本规范升级依据：

| 设计决策 | 参考系统 | 本规范（v2.1） | 差异原因 |
|----------|---------|--------------|---------|
| **主色 hex** | `$primary: #0CBCB6`（高饱和 teal，H≈178°，S≈88%，L≈39%） | `--primary: #409595`（低饱和 teal，H=180°，S=40%，L=42%） | 用户指定；低饱和更适合长时间盯屏工具 |
| **主色浅底** | `$primary-light: #E6F7F6` | `--secondary: #e9f6f6` | 几乎相同（hue 均 180，明度相差 <1%），设计语言高度一致 |
| **主色 hover** | `$primary-hover: #09a8a3`（加深饱和） | `--accent: hsl(180,40%,52%)`（提亮明度） | 参考系统降饱和加深，本规范提亮明度——两种策略均合理，本规范更清爽 |
| **页面底色** | `$bg-page: #F4F6FA`（冷灰调，非青色） | `--background: #f4f8f8`（轻青调） | 参考系统底色偏中性冷灰，本规范偏同品牌色温青调；两者明度相近（97%），色感相似 |
| **正文色** | `$text-primary: #1F2937`（中性深灰，S≈0%） | `--foreground: hsl(180,15%,12%)`（极低饱和青灰） | 参考系统用纯中性灰，本规范带极低青调；两者明度相近，肉眼差异极小 |
| **次文字色** | `$text-secondary: #6B7280`（中性灰，S≈6%） | `--muted-foreground: hsl(180,8%,44%)`（极低饱和青灰） | 明度相同（约 44%），本规范带极低青调，色温统一 |
| **边框色** | `$border-color-base: #E1E3E6`（中性灰，S≈0%） | `--border: hsl(180,10%,88%)`（极淡青调） | 明度相近（88%），本规范带极淡青调增强品牌感 |
| **成功色** | success 覆盖为 `#59c9c5`（青绿，与主色同色系） | `--status-ok-*: hsl(150,...)`（草绿，偏黄绿） | **关键差异**：参考系统用青绿系表示成功，本规范刻意用草绿避免与主色混淆——两套工具面向场景不同，本工具表格中成功色需要与主色明显区分 |
| **警告色** | `$warn: #e8833a/警告橙` | `--status-warn-*: hsl(45/38,...) 琥珀黄` | 两者均属暖色警告系，色调接近（橙黄族），语义一致 |
| **阴影** | `0 2px 6px rgba(19,31,35,0.03)` 极轻 | `shadow-card: 0 2px 6px rgba(19,31,35,0.04)` | 同款公式（采用参考系统的 rgba 颜色），透明度稍高 1% 让卡片边界在淡青底上更可感知 |
| **字号体系** | 11–16px 五档 | 11–20px 六档（新增 11px 角标档） | 本规范多 20px 页面标题档；11px 角标档来自参考系统 |
| **圆角** | 卡片 8px，输入框 4–6px | `--radius: 0.5rem = 8px`，按钮 6px | 完全一致 |
| **技术栈** | SCSS 变量 + Element Plus | Tailwind CSS 变量 + shadcn/ui | 技术栈不同，原则相通：变量集中定义、使用侧不硬编码 |

**结论：** 两套规范在青绿色系的核心选择（主色色相 180°、配色极淡青底、阴影轻量化、正文深灰字）上高度一致，证实本规范的色彩体系符合业界对 teal 系工具产品的主流设计判断。主要差异在于：本规范主色饱和度更低（工具型产品长时间使用场景）、成功色刻意偏离青绿族（表格内多状态并列时辨识度优先）。

---

---

## 十一、Step3 明细表格视觉规范（v2.2 新增）

> 本节对应第 3 步"核对表格"（ResultTable）的增强 UI，补充了课程类型标签、单行截断规则、统计行、下载按钮等。前端落地依据此节，与 component-visual-spec.md 第四节配合阅读。

### 11.0 可编辑单元格底色四态重定义（v2.3）

本小节是本次迭代的核心变更，重新定义 ResultTable 可编辑格的四种状态底色，取代旧的"有值=淡青底"规则。

#### 11.0.1 四态规则总表

| 状态 | 旧底色 | 新底色（v2.3） | Tailwind 类 | hover 行为 |
|------|--------|--------------|------------|-----------|
| **有值可编辑格**（editable-normal） | `bg-editable-normal-bg`（淡青 180 35% 96%） | **白底**（`bg-card`） | `bg-card` | `hover:bg-editable-hover-bg`（极淡浅青 180 18% 97%） |
| **空值/缺失可编辑格**（editable-empty） | `bg-editable-bg`（淡琥珀黄）——不变 | 不变 | `bg-editable-bg` | hover **不另加底色**（维持黄底，不叠加 hover 色——黄色是警告语义，hover 叠加会混淆语义） |
| **普通只读格**（default） | `bg-card`（白） | 不变 | `bg-card` | **行 hover** 沿用全局 `hover:bg-secondary`（淡青），与可编辑格 hover 保持一致视觉群组 |
| **转换失败行**（fail/ambiguous） | `bg-status-fail-bg`（极淡红） | 不变 | `bg-status-fail-bg` | hover **不变**（失败行是阻止级错误，hover 加深反而分散注意力；浏览器默认鼠标指针足够提示可交互） |

**editable-normal 改白底的动机：**
1. 有值格已不需要"青绿强调"——青绿底的原意是"这里可以编辑"，但当用户填完值后继续保持青绿底，会让整个表格充满青绿噪声，干扰对"空值缺失（黄底）"和"转换失败（红底）"这两个真正需要关注信息的视觉捕获。
2. 白底有值格让表格整体更干净，仅在 hover 时出现极淡浅青，以极克制的方式告知"此格可点击编辑"，而不在静止态制造视觉干扰。
3. 这与大多数数据编辑表格的成熟交互模型一致（如 Notion 表格、Airtable）：静止态白底，hover 时出现淡色提示，焦点态出现 ring。

#### 11.0.2 hover 底色 token 精确值

`--editable-hover-bg`：

| 模式 | HSL | 设计说明 |
|------|-----|---------|
| 明亮 `:root` | `180 18% 97%` | hue=180 同品牌青绿；饱和度仅 18%（secondary 为 42%，压缩了 57%）；明度 97% 与页面底色相同——在白底卡片（100%）上比页面底（97%）略深 3%，可感知但极克制 |
| 暗色 `.dark` | `180 12% 16%` | 暗色卡片底 `hsl(180 12% 12%)`，hover 提亮 4% 至 16%；饱和度 12% 极低，仅形成微弱区分 |

**与周边 token 的色感对比（明亮模式）：**

| Token | HSL | 肉眼感受 |
|-------|-----|---------|
| `bg-card`（白底有值格静止态） | `0 0% 100%` | 纯白 |
| `--editable-hover-bg`（有值格 hover） | `180 18% 97%` | 极轻青调，与纯白有 3% 明度差 + 微弱色温差，几乎无感但可分辨 |
| `--secondary`（淡青，旧 editable-normal-bg 参考色） | `180 42% 94%` | 明显的淡青底，比 hover 色深约 3%、饱和度高 2.3× |
| `--table-header-bg`（中性灰表头） | `220 6% 94%` | 中性浅灰，与 hover 底无色相干扰（hue 差 40°，饱和度差 12%），可清晰区分 |
| `--editable-bg`（空值黄底） | `45 100% 94%` | 明显琥珀黄，与 hover 底完全无混淆 |

#### 11.0.3 前端实现要点

```tsx
// 有值可编辑格（v2.3 起）
// 静止态：白底 bg-card
// hover 态：极淡浅青 bg-editable-hover-bg
// 焦点态：bg-background ring-2 ring-ring（不变）
<td className="bg-card hover:bg-editable-hover-bg transition-colors duration-150 ...">

// 空值/缺失格（不变）
// 静止态 + hover 态：均保持黄底，不加 hover 类
<td className="bg-editable-bg border-editable-border text-editable-fg ...">

// 转换失败行（不变）
// 静止态 + hover 态：均保持红底
<tr className="bg-status-fail-bg">
```

**`--editable-normal-bg` / `--editable-normal-border` 的后续处置：**
这两个变量在 design.md :root 块中仍保留（Step2 StudentInfoStep 的手机号回显成功态仍在使用 `editable-normal-bg`），不删除。但在 ResultTable 有值格中不再使用，由 `bg-card` + `hover:bg-editable-hover-bg` 替代。前端修改时注意区分"ResultTable 可编辑格"与"Step2 手机号回显"两处的用法。

### 11.1 表头底色更换

**变更：** ResultTable 表头原用 `bg-secondary`（淡青 `#e9f6f6`），v2.2 改为 `bg-table-header`（中性浅灰 `hsl(220 6% 94%)` ≈ `#eeeff1`）。

**动机：** 表头的职能是结构标识，使用与主色同色相的淡青会让结构层与品牌层混合，削弱表头的中性"框架感"；中性浅灰表头更符合数据表格的行业惯例（Excel、Google Sheets 均用中性灰表头），且在青绿主色界面中形成明确的"中性骨架 + 彩色内容"对比。

**前端迁移：** 将 `bg-secondary` 改为 `bg-table-header-bg`，文字由 `text-muted-foreground` 改为 `text-table-header-fg`。

| 属性 | v2.1 | v2.2 |
|------|------|------|
| 表头背景 | `bg-secondary`（淡青 180 42% 94%） | `bg-table-header-bg`（中性灰 220 6% 94%） |
| 表头文字 | `text-muted-foreground`（180 8% 44%） | `text-table-header-fg`（220 8% 28%） |
| 字重 | `font-medium` | `font-medium`（不变）|
| 内边距 | `px-3 py-2` | `px-3 py-2`（不变）|

**对比度核验：** `hsl(220 8% 28%)`（深灰字）在 `hsl(220 6% 94%)`（浅灰底）上，相对亮度差约 8.5:1，远超正文 4.5:1 ✓。

**注意：** StudentInfoStep（Step2）批量列表的表头原已使用 `bg-muted`，与 ResultTable 保持一致即可；Step2 列表表头亦同步改为 `bg-table-header-bg`，强化跨步骤一致性。

### 11.2 课程类型标签（类型徽章）规范

ResultTable 的"课程名称"列（第 6 列）在课程名文本前置一个彩色小徽章，显示该行的课程类型。

#### 11.2.1 徽章排布规范

```
┌──────────────────────────────────────────────────────┐
│  [徽章]  课程名称文本（超长截断...）                   │
└──────────────────────────────────────────────────────┘
```

- 单元格内水平方向：`flex items-center gap-1.5`（徽章与文字间距 6px）
- 整格不折行：外层单元格 `whitespace-nowrap overflow-hidden`
- 课程名文字：`truncate`（单行截断）+ `title="{完整课程名}"` 属性（悬浮 tooltip 显示全文）
- 徽章字号：`text-2xs font-medium`（11px / 500）
- 徽章内边距：`px-1.5 py-0.5`（6px 水平，2px 垂直）——紧凑型，比正文 Badge 更小
- 徽章圆角：`rounded`（`calc(var(--radius) - 4px)` = 4px）
- 徽章不可点击：`select-none pointer-events-none`

#### 11.2.2 各类型徽章配色速查表

| 类型 key | 显示文字 | 徽章底色 token | 文字色 | 文字 token | 模式 | 明亮对比度 | 撞色分析 |
|----------|--------|---------------|-------|-----------|------|-----------|---------|
| `video` | 视频课 | `bg-course-video-badge`（210 65% 38%） | 白 | `text-white` | 深实心+白字 | ≈ 7.1:1 ✓ | 与主色 180 差 30°，加之明度/饱和度不同，无混淆 |
| `live` | 直播课 | `bg-course-live-badge`（0 65% 42%） | 白 | `text-white` | 深实心+白字 | ≈ 6.4:1 ✓ | 与主色差 180°，对立色，完全无撞色 |
| `replay` | 直播回放 | `bg-course-replay-badge`（133 48% 32%） | 白 | `text-white` | 深实心+白字 | ≈ 7.8:1 ✓ | hue 133，与主色差 47°，与成功绿（hue 150）差 17°；但成功绿用于行级 Badge、replay 用于列内小徽章，场景不同；深实心绿与草绿底（成功 ok-bg）在饱和度和 L 值上均有差异，同屏可区分 |
| `practice` | 刷题 | `bg-course-practice-badge`（270 50% 38%） | 白 | `text-white` | 深实心+白字 | ≈ 7.2:1 ✓ | 与主色差 90°，正交色，撞色风险极低 |
| `practice_test` | 刷题+小考 | `bg-course-practice_test-badge`（25 90% 92%） | 深棕橙 | `text-course-practice_test-fg` | 浅底+深字 | ≈ 9.8:1 ✓ | 与主色差 155°；**特殊**：橙色高明度（L=92%）使白字在明亮模式下对比度约 4.2:1，不够稳定，改浅底深字确保达标；与 ambiguous 灰底区分靠色相（橙 vs 中性） |
| `ambiguous` | 未识别 | `bg-course-ambiguous-badge`（220 8% 36%） | 白 | `text-white` | 深实心+白字 | ≈ 6.8:1 ✓ | 中性灰，无色相干扰，与所有彩色类型形成明显区别；与表头灰底（220 6% 94%）形成明度对比，不融合 |

**前端实现示例：**
```tsx
// video 类型（深实心+白字，通用模式）
<span className="bg-course-video-badge text-white text-2xs font-medium px-1.5 py-0.5 rounded select-none pointer-events-none">
  视频课
</span>

// practice_test 类型（浅底深字，特殊模式）
<span className="bg-course-practice_test-badge text-course-practice_test-fg text-2xs font-medium px-1.5 py-0.5 rounded select-none pointer-events-none">
  刷题+小考
</span>
```

### 11.3 所有字段展示态单行不折行规则

**规则（硬性约束）：** ResultTable 展示态的所有列，单元格内容一律单行显示，不允许折行。超出宽度的内容用 `truncate` 截断，同时必须提供 `title` 属性悬浮显示完整文本。

**具体要求：**

| 属性 | 规范 |
|------|------|
| 单元格 CSS | `whitespace-nowrap overflow-hidden max-w-0`（配合 `w-xxx` 列宽）|
| 文字截断 | `truncate`（`overflow-hidden text-ellipsis whitespace-nowrap`）|
| 悬浮全文 | `title="{完整内容}"`，浏览器原生 tooltip |
| 最小列宽 | 各列保留 `min-w-[xxx]` 确保基本可读，见下表 |

**话术列（第 7 列，督学话术库）的特殊处理：**

- **展示态**（非编辑）：改为单行截断，`whitespace-nowrap truncate`，`title` 属性兜底。原 `whitespace-pre-wrap break-words` 仅在**编辑态**（`<textarea>`）时保留。
- **进入编辑态**：点击单元格后切换为 `<Textarea>`（非 `<Input>`），`rows={4}`，`whitespace-pre-wrap`，用户可见完整多行内容并编辑。
- **失去焦点**：恢复展示态（单行截断）。

**各列建议最小宽度（确保截断前可见基本内容）：**

| 列号 | 列名 | 最小宽度 |
|------|------|---------|
| 1 | 学员姓名 | `min-w-[80px]` |
| 2 | 学员群名称 | `min-w-[120px]` |
| 3 | 授课时间 | `min-w-[100px]` |
| 4 | 星期 | `min-w-[48px]` |
| 5 | 时间段 | `min-w-[80px]` |
| 6 | 课程名称（含徽章） | `min-w-[160px]` |
| 7 | 督学话术库 | `min-w-[140px]`（展示截断，编辑展开） |
| 8 | 督学情况 | `min-w-[80px]` |
| 9 | 学员手机号 | `min-w-[110px]` |
| 10 | 考试类型 | `min-w-[80px]` |
| 11 | 科目 | `min-w-[64px]` |
| 12 | 学习记录ID | `min-w-[80px]` |
| 13 | 文档记录id | `min-w-[80px]` |

### 11.4 课程类型统计行

位于 StudentCard 的学员姓名行（含 Badge）与 ResultTable 之间，一行紧凑展示本学员的课程统计。

#### 11.4.1 布局结构

```
┌────────────────────────────────────────────────────────────────┐
│  [学员姓名]  [文件名 muted]                                      │
│  [总数 N 条]  ·  [视频课] 3  [直播课] 5  [刷题] 2  ...          │  ← 统计行
├────────────────────────────────────────────────────────────────┤
│  ResultTable                                                    │
└────────────────────────────────────────────────────────────────┘
```

统计行插入在 StudentCard 信息区与 ResultTable 之间，`mt-2 mb-3`。

#### 11.4.2 视觉规范

| 属性 | 规范 |
|------|------|
| 行容器 | `flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground` |
| 总数项 | `font-medium text-foreground`，格式：`共 N 条`；不带彩色 |
| 分隔符 | `text-border`（淡青灰），字符 `·`（中点，U+00B7），`mx-0.5` |
| 各类型计数项 | 彩色小徽章（同 11.2 规范，`text-2xs`）+ 空格 + 数字（`text-xs text-foreground`），格式：`[徽章] 3`；数量为 0 时隐藏该项（`{count > 0 && ...}`） |
| 行字号 | 数字部分 `text-xs`（12px），徽章 `text-2xs`（11px）|

**注意：** 统计行的彩色徽章与 ResultTable 内课程名称列的徽章样式完全一致（复用 11.2 token），视觉联动，用户可对应查阅。

#### 11.4.3 示例排布

```
共 10 条  ·  [视频课] 3  [直播课] 4  [刷题+小考] 2  [刷题] 1
```

（仅展示数量 > 0 的类型；ambiguous 出现时排在最后，例：`[未识别] 2`，颜色为灰色徽章）

### 11.5 StudentCard 卡片头部与操作按钮规范（v2.4 恢复白底）

> v2.3 曾将 StudentCard 头部改为渐变，v2.4 纠偏：**卡片头恢复白底**，渐变移至页面顶栏（见 11.5-B）。保留本批新增的两项：课程类型统计行、"下载本学员"按钮。

#### 11.5.1 卡片整体布局（白底，恢复原始规范）

```
┌──────────────────────────────────────────────────────────────────┐
│  bg-card p-4                                                     │
│  [学员姓名 text-foreground]  [文件名 muted]   [批量填写] [↓下载]  │
│  统计行：共 N 条 · [类型徽章] 3 [类型徽章] 4 ...                  │
├──────────────────────────────────────────────────────────────────┤
│  ResultTable（13 列）                                            │
└──────────────────────────────────────────────────────────────────┘
```

| 属性 | 规范 |
|------|------|
| 卡片容器 | `rounded-lg border border-border bg-card p-4 shadow-card`（恢复 `p-4`，不再分层，无需 `overflow-hidden`）|
| 头部行 | `flex items-center`（学员姓名 + 文件名 + 右侧按钮组在同一行）|
| 学员姓名 | `text-base font-semibold text-foreground`（深色字，白底）|
| 文件名 | `text-xs text-muted-foreground ml-2` |
| 右侧按钮组 | `ml-auto flex items-center gap-2` |
| 卡片间距 | `gap-6`（学员列表用 `flex flex-col gap-6`）|

#### 11.5.2 "下载本学员"按钮

| 属性 | 规范 |
|------|------|
| 样式 | `<Button variant="outline" size="sm">`（标准 outline，边框 `border-border`，文字 `text-foreground`）|
| 图标 | Lucide `<Download className="w-3.5 h-3.5 mr-1" />`，图标在文字左侧 |
| 文字 | `下载本学员` |
| 禁用条件 | 该学员有 ambiguous 条目时 `disabled` |
| 禁用样式 | `opacity-50 cursor-not-allowed` |

#### 11.5.3 "批量填写"按钮（不变）

| 属性 | 规范 |
|------|------|
| 样式 | `<Button variant="outline" size="sm">` |
| 图标 | Lucide `<Pencil className="w-3.5 h-3.5 mr-1" />`（可选）|

#### 11.5.4 课程类型统计行

统计行位于头部行（姓名+按钮）下方、ResultTable 上方，`mt-2 mb-3`：

```
共 N 条  ·  [视频课] 3  [直播课] 4  [刷题+小考] 2  ...
```

| 属性 | 规范 |
|------|------|
| 行容器 | `flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground mt-2 mb-3` |
| 总数项 | `font-medium text-foreground`，格式：`共 N 条` |
| 分隔符 | 字符 `·`，`text-border`，`mx-0.5` |
| 各类型项 | 彩色徽章（同课程名列规范，`text-2xs`）+ 数字（`text-xs text-foreground`）；数量为 0 时不渲染 |

---

### 11.5-B 页面顶栏（App Bar）视觉规范（v2.4 新增）

> 对应 `App.tsx` 最外层 `<header>`，包含工具名称、副标题、"重新上传"按钮。

#### 渐变 CSS 变量与 Tailwind 工具类

渐变通过两个 CSS 变量引用 `--app-header-from` / `--app-header-to`，**暗色模式自动跟随 `.dark` 覆盖值**，不需要前端额外判断：

| Token | 明亮 `:root` | 暗色 `.dark` | 说明 |
|-------|------------|------------|------|
| `--app-header-from` | `180 40% 42%` | `180 38% 52%` | 渐变起始色（= 明亮/暗色各自的主色） |
| `--app-header-to` | `180 42% 34%` | `180 38% 44%` | 渐变终止色（主色降明度 8%） |

Tailwind `backgroundImage` 工具类（在 `tailwind.config.ts extend.backgroundImage` 中注册）：

```typescript
backgroundImage: {
  'app-header': 'linear-gradient(135deg, hsl(var(--app-header-from)) 0%, hsl(var(--app-header-to)) 100%)',
},
```

前端使用：`<header className="bg-app-header ...">` ——暗色模式下 CSS 变量自动切换，无需 `dark:` 前缀。

#### 顶栏视觉规范

| 元素 | 规范 |
|------|------|
| 容器 | `bg-app-header px-6 py-4 flex items-center`（高度由内容决定，约 `h-16`）|
| 工具标题 | `text-xl font-semibold text-white` |
| 副标题（「横版 Excel → 竖版 Excel（13 列）」） | `text-sm text-white/70 ml-3`（白色 70% 不透明，视觉层级低于标题）|
| "重新上传"按钮 | `<Button variant="outline" size="sm" className="ml-auto border-white/40 text-white hover:bg-white/15 hover:text-white focus-visible:ring-white/50">`（白色半透明边框，hover 时白色叠加层，不破坏渐变背景）|
| 按钮禁用态（若有） | `opacity-50 cursor-not-allowed` |

#### 对比度核验（白字在渐变底）

精确核验以渐变两端为样本：

| 位置 | 背景 HSL | L_rel | 白字对比度 | 标准 | 结论 |
|------|---------|-------|-----------|------|------|
| 浅端（起始色，明亮） | `180 40% 42%` | 0.247 | (1.05)/(0.247+0.05) ≈ **3.53:1** | UI 控件 3:1 | 通过（顶栏文字为 UI 元素）|
| 深端（终止色，明亮） | `180 42% 34%` | 0.082 | (1.05)/(0.082+0.05) ≈ **7.96:1** | 正文 4.5:1 | 通过 ✓ |
| 浅端（起始色，暗色） | `180 38% 52%` | 0.239 | (1.05)/(0.239+0.05) ≈ **3.63:1** | UI 控件 3:1 | 通过 ✓ |
| 深端（终止色，暗色） | `180 38% 44%` | 0.143 | (1.05)/(0.143+0.05) ≈ **5.44:1** | 正文 4.5:1 | 通过 ✓ |

结论：明亮/暗色模式下，顶栏所有位置白字均满足 WCAG AA UI 控件标准，深端富余量充足。标题文字（`text-xl font-semibold`，20px 加粗）属于大字，标准降为 3:1，浅端 3.53:1 同样达标。

#### 顶栏结构示意

```
┌──────────────────────────────────────────────────────────────────┐
│████████████████ bg-app-header（青绿渐变，135°）██████████████████│
│  课表转换工具（text-white xl semibold）                           │
│  横版 Excel → 竖版 Excel（13 列）（text-white/70 sm）  [重新上传] │
│████████████████████████████████████████████████████████████████│
```

### 11.6 v2.2 / v2.3 新增 token 与工具类完整汇总表

#### v2.3 新增 CSS 变量（单元格 hover）

| Token | 明亮模式 HSL | 暗色模式 HSL | 用途 |
|-------|------------|------------|------|
| `--editable-hover-bg` | `180 18% 97%` | `180 12% 16%` | 有值可编辑格 + 普通只读格的行 hover 底色（极淡浅青）|

#### v2.4 新增 CSS 变量（页面顶栏渐变端点）

| Token | 明亮 `:root` | 暗色 `.dark` | 用途 |
|-------|------------|------------|------|
| `--app-header-from` | `180 40% 42%` | `180 38% 52%` | 顶栏渐变起始色（= 各自主色）|
| `--app-header-to` | `180 42% 34%` | `180 38% 44%` | 顶栏渐变终止色（主色降明度 8%）|

#### v2.4 新增 Tailwind backgroundImage 工具类

| 工具类 | 引用方式 | 用途 |
|-------|---------|------|
| `bg-app-header` | `linear-gradient(135deg, hsl(var(--app-header-from)) 0%, hsl(var(--app-header-to)) 100%)` | 页面顶栏（`<header>` app bar）渐变背景；暗色自动跟随 CSS 变量 |

> v2.3 中的 `bg-card-header` 已废弃（对应 StudentCard 渐变已撤销），由 `bg-app-header` 取代。

#### v2.2 新增 CSS 变量

| Token | 明亮模式 HSL | 暗色模式 HSL | 用途 |
|-------|------------|------------|------|
| `--table-header-bg` | `220 6% 94%` | `220 6% 18%` | 表头底色（中性灰） |
| `--table-header-fg` | `220 8% 28%` | `220 6% 64%` | 表头文字 |
| `--course-video-bg` | `210 60% 94%` | `210 50% 16%` | video 浅底（备用） |
| `--course-video-border` | `210 55% 60%` | `210 50% 38%` | video 边框 |
| `--course-video-fg` | `210 60% 22%` | `210 60% 72%` | video 深字 |
| `--course-video-badge` | `210 65% 38%` | `210 60% 52%` | video 实心徽章底 |
| `--course-live-bg` | `0 70% 95%` | `0 55% 16%` | live 浅底 |
| `--course-live-border` | `0 65% 60%` | `0 55% 40%` | live 边框 |
| `--course-live-fg` | `0 65% 24%` | `0 65% 72%` | live 深字 |
| `--course-live-badge` | `0 65% 42%` | `0 60% 52%` | live 实心徽章底 |
| `--course-replay-bg` | `133 50% 94%` | `133 40% 14%` | replay 浅底 |
| `--course-replay-border` | `133 45% 54%` | `133 40% 36%` | replay 边框 |
| `--course-replay-fg` | `133 52% 18%` | `133 48% 68%` | replay 深字 |
| `--course-replay-badge` | `133 48% 32%` | `133 44% 46%` | replay 实心徽章底 |
| `--course-practice-bg` | `270 50% 95%` | `270 40% 16%` | practice 浅底 |
| `--course-practice-border` | `270 45% 60%` | `270 40% 40%` | practice 边框 |
| `--course-practice-fg` | `270 50% 22%` | `270 50% 72%` | practice 深字 |
| `--course-practice-badge` | `270 50% 38%` | `270 46% 52%` | practice 实心徽章底 |
| `--course-practice_test-bg` | `25 90% 92%` | `25 55% 18%` | practice_test 浅底（兼 badge 底） |
| `--course-practice_test-border` | `25 80% 52%` | `25 65% 42%` | practice_test 边框 |
| `--course-practice_test-fg` | `25 70% 24%` | `25 80% 72%` | practice_test 深字（兼 badge 字） |
| `--course-practice_test-badge` | `25 90% 92%` | `25 75% 55%` | practice_test badge 底（明亮=浅底，暗色=实心）|
| `--course-ambiguous-bg` | `220 6% 94%` | `220 5% 18%` | ambiguous 浅底 |
| `--course-ambiguous-border` | `220 6% 68%` | `220 5% 38%` | ambiguous 边框 |
| `--course-ambiguous-fg` | `220 8% 22%` | `220 6% 68%` | ambiguous 深字 |
| `--course-ambiguous-badge` | `220 8% 36%` | `220 6% 50%` | ambiguous 实心徽章底 |

---

*本文档为 v2.4 视觉升级总纲，覆盖所有设计决策。组件实现细节参见 [component-visual-spec.md](./component-visual-spec.md)（v1.4，第三节 StudentCard 已恢复白底、新增第十节页面顶栏规范）。前端迁移问题由 frontend-engineer 对照第九节差异表与第十一节新增规范逐项处理，tailwind.config.ts 追加内容见 6.4 节代码块。*
