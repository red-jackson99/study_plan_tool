---
paths:
  - "apps/**/src/**"
  - "packages/**/src/**"
---

# 前端 / 核心实现硬规则（改 apps 或 packages 源码时才加载）

> 只在编辑源码时生效的强约束。「怎么判断、怎么干」见 `frontend-engineer` 代理正文；
> 完整铁律见项目 CLAUDE.md「架构铁律」。改规则先改 `docs/v2/课表工具-规则决策表.md`。

## 分层与规则单一来源
- 解析 / 识别 / 话术规则只存在于 packages/schedule-core，UI（apps/converter）不得内联
  任何规则；改规则先改规则决策表，再同步代码与测试。
- 13 列定义只在 `packages/schedule-core/src/vertical-schema.ts` 一处；导出前 8 列一字
  不动、第 1 列必是学员姓名，新增列只从第 9 列追加。
- schedule-core 纯 TS：不 import React、不碰 DOM、不用 Node 专属 API（xlsx / ExcelJS
  双端库除外）。

## Excel 与日期（易错坑）
- 读用 SheetJS(xlsx)，写用 ExcelJS（社区版 SheetJS 写不出 wrapText）。
- 日期只走 XLSX.SSF.parse_date_code() 手拼 yyyy/mm/dd，禁用 Date / cellDates
  （UTC+8 跨天偏移坑）。
- 话术模板逐字照抄 v1 原文，不做任何归一化。

## 单文件 file:// 兼容（交付硬底线）
- 不外链 CDN / 字体 / 图片，统统内联，确保单文件 file:// 离线可开。
- 不做动态 import / 代码分割（vite `inlineDynamicImports`），单文件打成一个包。
- Vite `base: './'`、资源相对路径，图片尽量内联（base64），单文件自包含。

## 代码质量
- 视觉只用设计系统语义类名（`bg-primary` / `text-muted-foreground` 等），不写裸 hex /
  魔法色值，不用 `bg-[#...]` 任意值硬编码颜色；换风格改 token，不在组件里硬编码颜色。
- Tailwind 类名写完整静态字符串，不动态拼接（避免被 purge 掉）。
- 异步统一处理 loading / error / 空数据三态；UI 状态齐全（默认 / hover / active·focus /
  disabled / loading / 空 / 错误）。
- 能用派生值就不塞进 state，慎用 useEffect 连环 setState；TS 类型完整，不滥用 any。
- ambiguous（转换失败）阻止导出、无绕过；手机号 / 考试类型 / 科目缺失仅警告放行。

## 工作方式
- 开发期多文件、小文件，组件拆分清晰；只改源码，不碰 `dist/` 合并产物。
- 仅在用户确认、明确要求时才导出单文件；导出后单独用 file:// 打开自检。
