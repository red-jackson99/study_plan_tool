/**
 * schedule-core 公开 API 入口
 * UI 层只通过此文件导入，不直接引用内部模块
 */

export * from "./types.js";
export * from "./vertical-schema.js";
export * from "./config.js";
export { parseSchedule, extractLabels } from "./parser.js";
export { extractPhone, isValidPhone } from "./phone.js";
export { classify } from "./classifier.js";
export { generateScripts } from "./scripts.js";
export type { ScriptResult } from "./scripts.js";
export { groupByScript } from "./group-scripts.js";
export type { ScriptGroupMap } from "./group-scripts.js";
export {
  buildWorkbook,
  workbookToBuffer,
  validateExport,
  BlockedByAmbiguousError,
  BlockedByEmptyNameError,
  BlockedByInvalidPhoneError,
} from "./exporter.js";
export type { MissingFieldStats, ValidationResult } from "./exporter.js";
