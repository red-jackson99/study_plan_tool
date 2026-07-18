/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { resolve } from "path";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    viteSingleFile(),
  ],
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist",
    // singlefile 要求关闭 cssCodeSplit
    cssCodeSplit: false,
    // singlefile 要求 assetsInlineLimit 设为大值，确保所有资源内联
    assetsInlineLimit: 100000000,
    // singlefile 要求关闭 chunk/asset 文件输出
    rollupOptions: {
      output: {
        // 不分块，全部内联到 HTML
        inlineDynamicImports: true,
      },
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
});
