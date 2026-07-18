/**
 * 课表转换工具 — 最小可构建 App（M1 骨架）
 *
 * M1 阶段只验证构建链路和体积基线（SP2）。
 * 完整 UI 在 M4 实现（上传/预览/编辑/导出流程）。
 */

import { SCHEMA_VERSION, COLUMN_COUNT } from "schedule-core";

export default function App() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-4 p-8">
        <h1 className="text-2xl font-bold text-foreground">
          课表转换工具
        </h1>
        <p className="text-muted-foreground text-sm">
          横版 Excel → 竖版 Excel（{COLUMN_COUNT} 列）
        </p>
        <p className="text-xs text-muted-foreground">
          Schema v{SCHEMA_VERSION} · M1 构建骨架
        </p>
        <div className="mt-8 p-6 border rounded-lg bg-card text-card-foreground">
          <p className="text-muted-foreground">
            上传功能将在 M4 实现
          </p>
        </div>
      </div>
    </div>
  );
}
