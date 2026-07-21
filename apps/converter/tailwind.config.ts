import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx,js,jsx}",
  ],
  theme: {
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
        // ---- 语义状态色（theme-tokens.md §九 落地）----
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
        // 反馈4 / R4：多选行选中态 token
        "selected-row": {
          bg:     "hsl(var(--selected-row-bg))",
          border: "hsl(var(--selected-row-border))",
        },
        // ---- 可编辑格 hover 底色（v2.3 新增）----
        "editable-hover": {
          bg: "hsl(var(--editable-hover-bg))",
        },
        // ---- 表头中性灰（v2.2 新增）----
        "table-header": {
          bg:  "hsl(var(--table-header-bg))",
          fg:  "hsl(var(--table-header-fg))",
        },
        // ---- 课程类型色（v2.2 新增，6 类）----
        // 注意：practice_test 键名含下划线，Tailwind 保留原键名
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
        // 焕新 v1.0 新增：顶栏/步骤条背景色（v2.5 改为品牌青）
        "app-bar": "hsl(var(--app-bar-bg))",
        // v2.5 新增：白底 chip 上的深色强对比文字（对白底对比 ≈7:1，满足 4.5:1）
        "app-bar-fg": "hsl(var(--app-bar-fg-strong))",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        // 焕新 v1.0 新增：卡片/表格容器升级用（12px）
        xl: "calc(var(--radius) + 4px)",
      },
      // v2.1：青调轻阴影（rgba(19,31,35,...) 比纯黑更温和，来自参考设计系统）
      boxShadow: {
        'card': '0 2px 6px rgba(19, 31, 35, 0.04)',
        'card-hover': '0 4px 12px rgba(19, 31, 35, 0.08)',
      },
      // v2.1：11px 角标档（供数字角标/极紧凑 Badge 场景，不用于正文）
      fontSize: {
        '2xs': ['11px', { lineHeight: '16px' }],
      },
      // v2.4：页面顶栏（app bar）青绿渐变，暗色通过 CSS 变量自动切换
      backgroundImage: {
        'app-header': 'linear-gradient(135deg, hsl(var(--app-header-from)) 0%, hsl(var(--app-header-to)) 100%)',
      },
    },
  },
  plugins: [
    // P4-3 修复：注册 tailwindcss-animate，使 animate-in slide-in-from-top-1 等类生效
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("tailwindcss-animate"),
  ],
};

export default config;
