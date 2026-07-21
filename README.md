# 横竖课表转换工具

ZGJY内部使用的**纯前端课表转换工具**：把横版 Excel 课表（日期 × 时间段矩阵）转换为竖版 Excel（每行一条课程记录），并自动生成督学话术。导出的表格用于同时上传**督学系统**与**学习计划系统**。

- 纯前端、无后端、断网可用；
- 交付物为单文件 `横竖转换.html`（无 CDN、体积 < 3MB，双击即用）；
- 核心解析 / 识别 / 话术规则集中在领域包，UI 只做展示与编辑。

> 说明：督学系统与学习计划系统都是**外部系统，不在本仓库开发**。本项目只负责让导出表格满足两者的上传契约。

## 功能概览

- 上传横版课表 Excel（支持新旧两种格式混存）；
- 解析日期 × 时间段矩阵，展开为竖版逐条课程记录；
- 识别考试类型 / 科目（`【】` 标记解析），提取手机号；
- 按规则生成督学话术，可在预览页逐条编辑；
- 校验分级：转换失败（ambiguous）阻止导出；手机号 / 考试类型 / 科目缺失仅警告放行；
- 导出符合 13 列 schema 的竖版 Excel（前 8 列为督学系统硬契约）。

## 技术栈

- pnpm 11.x workspaces（monorepo）+ Vite + React 18 + TypeScript
- Tailwind CSS + shadcn/ui
- Excel：读用 [SheetJS (xlsx)](https://sheetjs.com/)，写用 [ExcelJS](https://github.com/exceljs/exceljs)
- 测试：Vitest + Testing Library
- 单文件打包：vite-plugin-singlefile

## 目录结构

```
study_plan_tool/
├─ packages/
│  └─ schedule-core/       # 纯 TS 领域包：解析 / 识别 / 话术 / 13 列导出（不依赖 React/DOM）
│     ├─ src/
│     │  └─ vertical-schema.ts   # 13 列定义唯一来源（带版本号）
│     └─ tests/            # 单测、fixtures、e2e 快照
├─ apps/
│  └─ converter/           # React 单页 UI：上传 → 预览编辑 → 导出
├─ docs/                   # 文档（v2 为现行版本，开发唯一依据）
│  └─ v2/
│     ├─ 课表工具-规则决策表.md   # 类型识别 / 话术 / 解析规则唯一依据
│     ├─ 课表工具-v2-PRD.md       # 功能规格
│     ├─ 课表工具-技术方案.md     # 技术设计与关键决策
│     └─ 课表转换工具重建实施计划.md
└─ CLAUDE.md               # 开发约定与架构铁律
```

## 快速开始

需要 Node ≥ 18、pnpm ≥ 11。全部命令在**仓库根目录**执行。

```bash
pnpm install                                    # 安装全部 workspace 依赖

pnpm --filter converter dev                     # 启动开发服务器
pnpm --filter converter build                   # 产出单文件 dist/横竖转换.html

pnpm --filter schedule-core test                # 跑领域包全部单测
```

也可用根目录快捷脚本：`pnpm dev` / `pnpm build` / `pnpm test`。

跑单个测试文件：

```bash
pnpm --filter schedule-core exec vitest run tests/subject.test.ts
```

## 架构约束（核心）

以下约束是硬契约，修改前务必先读 `CLAUDE.md` 与 `docs/v2/`：

1. **导出表格前 8 列一字不动**（学员姓名 / 学员群名称 / 授课时间 / 星期 / 时间段 / 课程名称 / 督学话术库 / 督学情况），第 1 列必须是学员姓名，新增列只能从第 9 列追加——这是督学系统按列位置读取的硬契约；
2. **13 列定义只存在于 `packages/schedule-core/src/vertical-schema.ts` 一处**，不得复制；
3. `schedule-core` 是纯 TS 领域包，不 import React、不碰 DOM、不用 Node 专属 API；UI 层不得内联任何解析 / 识别 / 话术规则；
4. 日期转换只走 `XLSX.SSF.parse_date_code()` 手拼 `yyyy/mm/dd`，禁用 `Date` / `cellDates`（UTC+8 跨天偏移坑）；
5. 话术模板文本逐字照抄需求原文，不做任何归一化；
6. 改任何规则前，先改 `docs/v2/课表工具-规则决策表.md`，再同步代码与测试。

## 文档导航

全部文档在 `docs/` 下，`v2` 是现行版本，`v1` 仅作历史参考。开发唯一依据的优先级见 [`CLAUDE.md`](./CLAUDE.md)。

## 提交约定

提交信息格式：`type: 中文描述`，`type ∈ feat / fix / test / docs / chore`。
