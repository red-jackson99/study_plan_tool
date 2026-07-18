/**
 * 测试 helpers — 构造 ScheduleRecord 的工厂函数
 */

import type { ScheduleRecord } from "schedule-core";

export function makeRecord(overrides: Partial<ScheduleRecord> = {}): ScheduleRecord {
  return {
    sourceRow: 1,
    sourceCol: 1,
    studentName: "张三",
    groupName: "张三-全流程就业服务领航~26届-13800138000",
    date: "2026/07/20",
    weekday: "周一",
    timeslot: "9:00-11:30",
    courseName: "【直播课程】【题型精析】-「学」-行测-言语理解-4",
    script: "今天有直播课哦~",
    status: "",
    studyRecordId: "",
    phone: "13800138000",
    examType: "国考",
    subject: "行测文-言语1",
    docRecordId: "",
    rawName: "【国考】【行测文-言语1】【直播课程】【题型精析】-「学」-行测-言语理解-4",
    ambiguous: false,
    courseType: "live",
    isNewFormat: true,
    ...overrides,
  };
}

export function makeAmbiguousRecord(overrides: Partial<ScheduleRecord> = {}): ScheduleRecord {
  return makeRecord({
    courseName: "未知课程格式",
    rawName: "未知课程格式",
    ambiguous: true,
    courseType: "ambiguous",
    examType: "",
    subject: "",
    ...overrides,
  });
}

export function makeMissingRecord(overrides: Partial<ScheduleRecord> = {}): ScheduleRecord {
  return makeRecord({
    phone: "",
    examType: "",
    subject: "",
    ...overrides,
  });
}
