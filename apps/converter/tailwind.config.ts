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
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
};

export default config;
