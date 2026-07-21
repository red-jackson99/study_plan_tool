/**
 * 领域模型定义
 * 课程类型联合、课程记录、学员、解析结果等
 */

// ----------------------------------------------------------------
// 课程类型联合
// ----------------------------------------------------------------

/** 课程类型 */
export type CourseType =
  | "video"          // 视频课
  | "live"           // 直播课
  | "replay"         // 直播回放
  | "practice"       // 刷题
  | "practice_test"  // 刷题+小考
  | "ambiguous";     // 转换失败（阻止导出）

// ----------------------------------------------------------------
// 标记提取结果
// ----------------------------------------------------------------

/** 新格式标记提取结果（V1/V2） */
export interface LabelExtractResult {
  /** 是否新格式（连续双【】起头 + 双重排除通过） */
  isNewFormat: boolean;
  /** 考试类型（第 1 个【】内容，仅新格式有值） */
  examType: string;
  /** 科目（第 2 个【】内容，仅新格式有值） */
  subject: string;
  /** 剥离前两个新标记后的课程名称（旧格式即原文） */
  cleanName: string;
}

// ----------------------------------------------------------------
// 课程记录（竖版一行）
// ----------------------------------------------------------------

/** 一条课程记录（对应导出表格一行） */
export interface ScheduleRecord {
  // --- 来源位置 ---
  /** 源文件行（Sheet 1-based 行号，调试用） */
  sourceRow?: number;
  /** 源文件列（Sheet 1-based 列号，调试用） */
  sourceCol?: number;

  // --- v1 原有字段 ---
  /** 学员姓名 */
  studentName: string;
  /** 学员群名称 */
  groupName: string;
  /** 授课时间（格式 yyyy/mm/dd） */
  date: string;
  /** 星期（如"周一"） */
  weekday: string;
  /** 时间段（如"9:00-11:30"） */
  timeslot: string;
  /** 课程名称（剥离新格式标记后的内容，即 cleanName） */
  courseName: string;
  /** 督学话术库 */
  script: string;
  /** 督学情况 */
  status: string;

  // --- v2 新增字段 ---
  /** 学习记录ID（导出恒为空，学习计划系统回填） */
  studyRecordId: string;
  /** 学员手机号（从学员群名称自动提取，可编辑） */
  phone: string;
  /** 考试类型（从新格式第 1 个【】提取，可编辑） */
  examType: string;
  /** 科目（从新格式第 2 个【】提取，可编辑） */
  subject: string;
  /** 文档记录id（导出恒为空，学习计划系统回填） */
  docRecordId: string;

  // --- 内部标记（不直接写入导出列） ---
  /** 原始课程名称（含新格式标记，仅内部使用） */
  rawName: string;
  /** 是否转换失败（阻止导出） */
  ambiguous: boolean;
  /** 课程类型 */
  courseType: CourseType;
  /** 是否新格式（内部标记） */
  isNewFormat: boolean;
  /**
   * 科目未标准化标记（V7，内部标记）
   *
   * true = 新格式字面 subject 非空，但无法归一化到 STANDARD_SUBJECTS，
   *        保留字面原文 + validateExport 警告（不阻止导出）。
   * false / undefined = 未触发 V7 归一化失败（包括科目为空的 V6 路径）。
   */
  subjectUnstandardized?: boolean;
}

// ----------------------------------------------------------------
// 学员
// ----------------------------------------------------------------

/** 单个学员（一个 Excel 文件对应一个学员） */
export interface Student {
  /** 学员姓名 */
  name: string;
  /** 学员群名称（原始） */
  groupName: string;
  /** 从群名提取的手机号（可能为空） */
  phone: string;
  /** 手机号提取置信信息 */
  phoneNote: string;
  /** 该学员的所有课程记录 */
  records: ScheduleRecord[];
  /** 解析是否有错误（记录级别的 ambiguous 不算，这里是文件级错误） */
  parseError?: string;
}

// ----------------------------------------------------------------
// 手机号提取结果
// ----------------------------------------------------------------

/** 手机号提取结果 */
export interface PhoneExtractResult {
  /** 提取到的手机号（未找到则为空字符串） */
  phone: string;
  /** 置信信息（供 UI 提示） */
  note: string;
  /** 是否成功提取 */
  success: boolean;
}

// ----------------------------------------------------------------
// 解析结果
// ----------------------------------------------------------------

/** 单个文件解析结果 */
export interface ParseResult {
  /** 是否成功（文件级） */
  ok: boolean;
  /** 文件级错误信息（解析完全失败时） */
  error?: string;
  /** 选中的 Sheet 名称 */
  sheetName?: string;
  /** 是否顺延到非空 Sheet（D4） */
  sheetFallback?: boolean;
  /** 解析出的学员信息 */
  student?: Student;
}

// ----------------------------------------------------------------
// 5 行组定位结果（内部类型，供 parser 使用）
// ----------------------------------------------------------------

/** Sheet 中一个 5 行组的定位信息 */
export interface RowGroup {
  /** A 列为"日期"文本的行索引（0-based） */
  dateRowIdx: number;
  /** A 列为"时间"文本的行索引（0-based） */
  weekRowIdx: number;
  /** 时间段行列表（每个时间段对应一行，按顺序） */
  timeslotRows: Array<{
    rowIdx: number;
    timeslot: string;
  }>;
}
