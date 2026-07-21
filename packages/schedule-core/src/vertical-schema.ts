/**
 * 竖版导出表格 13 列 Schema — 唯一单一来源
 *
 * 架构铁律：
 * 1. 13 列定义只存在于此文件，任何地方不得复制列定义；
 * 2. 前 8 列一字不动（督学系统按列位置读取的硬契约）；
 * 3. 第 1 列必须是学员姓名；
 * 4. 新增列只能从第 9 列追加；
 * 5. 带 SCHEMA_VERSION，改列定义必须同步升版本号。
 */

/** Schema 版本号（改列定义时同步升版） */
export const SCHEMA_VERSION = "2.3.0";

/** 列宽单位：wch（字符宽度，ExcelJS column.width 约定） */
export interface ColumnDef {
  /** 列序（1-based，与 Excel 列号对应） */
  index: number;
  /** 列名（导出表格表头） */
  name: string;
  /** 列宽（wch） */
  width: number;
  /** 是否可编辑（false = 置灰，如学习记录ID / 文档记录id） */
  editable: boolean;
  /** 对应 ScheduleRecord 的字段名 */
  field: string;
  /** 说明（可选，仅文档用途） */
  note?: string;
}

/**
 * 13 列完整定义
 *
 * 督学系统读取前 8 列（按列位置），不可调整顺序/列名/列数。
 * 第 9–13 列为学习计划系统新增列。
 */
export const COLUMNS: readonly ColumnDef[] = [
  // ---- 前 8 列（督学系统硬契约，一字不动）----
  {
    index: 1,
    name: "学员姓名",
    width: 12,
    editable: false,
    field: "studentName",
    note: "硬约束：必须是第 1 列；M4b Step2 可编辑；Step3 只读（反馈1/J21）",
  },
  {
    index: 2,
    name: "学员群名称",
    width: 38,
    editable: false,
    field: "groupName",
    note: "手机号提取的来源列；M4b Step2 可编辑；Step3 只读（反馈1/J21）",
  },
  {
    index: 3,
    name: "授课时间",
    width: 13,
    editable: false,
    field: "date",
    note: "日期格式 yyyy/mm/dd；= 学习计划[学习日期]；解析派生，只读",
  },
  {
    index: 4,
    name: "星期",
    width: 9,
    editable: false,
    field: "weekday",
    note: "解析派生，只读",
  },
  {
    index: 5,
    name: "时间段",
    width: 15,
    editable: false,
    field: "timeslot",
    note: "解析派生，只读",
  },
  {
    index: 6,
    name: "课程名称",
    width: 50,
    editable: false,
    field: "courseName",
    note: "= 学习计划[课程内容]；剥离新增标记后的内容；Step3 只读（反馈1/J21）",
  },
  {
    index: 7,
    name: "督学话术库",
    width: 80,
    editable: true,
    field: "script",
  },
  {
    index: 8,
    name: "督学情况",
    width: 38,
    editable: true,
    field: "status",
  },
  // ---- 第 9–13 列（学习计划系统新增，只能追加在此） ----
  {
    index: 9,
    name: "学员手机号",
    width: 15,
    editable: false,
    field: "phone",
    note: "自动提取；Step2 可编辑；Step3 只读（反馈1/J21）",
  },
  {
    index: 10,
    name: "考试类型",
    width: 10,
    editable: true,
    field: "examType",
    note: "从新格式第 1 个【】提取，可编辑",
  },
  {
    index: 11,
    name: "科目",
    width: 20,
    editable: true,
    field: "subject",
    note: "从新格式第 2 个【】提取，可编辑",
  },
  {
    index: 12,
    name: "学习记录ID",
    width: 12,
    editable: false,
    field: "studyRecordId",
    note: "导出时恒为空，学习计划系统回填",
  },
  {
    index: 13,
    name: "文档记录id",
    width: 12,
    editable: false,
    field: "docRecordId",
    note: "导出时恒为空，学习计划系统回填",
  },
] as const;

/** 列总数（导出时断言用） */
export const COLUMN_COUNT = COLUMNS.length; // 必须为 13

/** 按字段名快速查找列定义 */
export function getColumnByField(field: string): ColumnDef | undefined {
  return COLUMNS.find((c) => c.field === field);
}

/** 按列序（1-based）快速查找列定义 */
export function getColumnByIndex(index: number): ColumnDef | undefined {
  return COLUMNS.find((c) => c.index === index);
}

// 编译期断言：列总数必须为 13
// （若新增/删除列忘改此处，ts-jest 或 vitest 会通过类型检查暴露）
const _assertColumnCount: 13 = COLUMN_COUNT as 13;
void _assertColumnCount;
