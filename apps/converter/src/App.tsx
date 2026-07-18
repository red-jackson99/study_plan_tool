/**
 * 课表转换工具 — App（M3：导出链路已就绪，等 M4 UI 接入）
 *
 * M3 阶段：
 *   - ExcelJS 导出链路（buildWorkbook / workbookToBuffer / validateExport）已实现
 *   - 下载工具（downloadStudent / downloadAllZip）已实现
 *   - SP1 体积验证通过：含 ExcelJS + JSZip 单文件 ≈ 1.16MB < 3MB
 *   - 完整 UI（上传/预览/编辑）在 M4 实现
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
          Schema v{SCHEMA_VERSION} · M3 导出链路就绪
        </p>
        <div className="mt-8 p-6 border rounded-lg bg-card text-card-foreground">
          <p className="text-muted-foreground">
            完整 UI 将在 M4 实现
          </p>
        </div>
      </div>
    </div>
  );
}
