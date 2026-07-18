/**
 * 合成样例生成脚本
 *
 * 用途：生成边界分支测试用的横版 Excel 样例，补充基线样例未覆盖的场景。
 * 使用：node generate-synthetic.mjs
 * 前提：需要在 packages/schedule-core 下安装 xlsx 依赖（schedule-core 的依赖之一）
 *       或在本目录独立执行 npm install xlsx
 * 输出：当前目录下各个 synthetic-*.xlsx 文件
 *
 * 覆盖场景（对应规则决策表分支）：
 *   SYN-01  P3 跳过关键词（休息/不安排/知识点巩固）
 *   SYN-02  P5 同天练习合并（同天有正式课+刷题）
 *   SYN-03  V3 手机号三类（正常/无号/多号）
 *   SYN-04  T2.3 跨类型冲突 → ambiguous
 *   SYN-05  M 系列特殊模式各一（M1/M2/M3/M4）
 *   SYN-06  X 系列跨类型覆盖（X1~X6）
 *   SYN-07  V1 新旧格式混存边界
 *   SYN-08  P1 第一 Sheet 为空（降级场景）
 *
 * 注意：本脚本只生成横版（输入）样例，不生成期望的竖版输出。
 *       期望输出在各 *.expected.json 文件中以 JSON 形式记录（由本脚本同时生成）。
 */

import * as XLSX from 'xlsx';
import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ====== 通用工具函数 ======

/**
 * 构造标准 5 行组（1 组 = 日期行 + 星期行 + 3 个时段行）
 * @param {number} startSerial 日期序列号起点（星期一）
 * @param {object[][]} slotData 3×7 数组，[时段][列(0=Mon..6=Sun)]，值为 null 或字符串
 * @returns {(string|null)[][]} 5×8 矩阵（含 A 列）
 */
function make5RowGroup(startSerial, slotData) {
  const WEEKDAYS = ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日'];
  const TIMESLOTS = ['9:00-11:30', '14:00-16:30', '19:00-21:30'];

  // 日期行：A="日期"，B–H=序列号
  const dateRow = ['日期', ...Array.from({ length: 7 }, (_, i) => startSerial + i)];
  // 星期行：A="时间"，B–H=星期字符串
  const weekRow = ['时间', ...WEEKDAYS];
  // 3 个时段行
  const timeRows = TIMESLOTS.map((slot, si) => [slot, ...(slotData[si] || Array(7).fill(null))]);

  return [dateRow, weekRow, ...timeRows];
}

/**
 * 将矩阵写入 worksheet
 */
function matrixToSheet(matrix) {
  const ws = {};
  let maxR = 0, maxC = 0;
  matrix.forEach((row, r) => {
    row.forEach((val, c) => {
      if (val !== null && val !== undefined) {
        const addr = XLSX.utils.encode_cell({ r, c });
        if (typeof val === 'number') {
          ws[addr] = { t: 'n', v: val };
        } else {
          ws[addr] = { t: 's', v: val };
        }
        if (r > maxR) maxR = r;
        if (c > maxC) maxC = c;
      }
    });
  });
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } });
  return ws;
}

/**
 * 生成单 Sheet 工作簿并保存
 */
function saveWorkbook(matrix, filename, sheetName = 'Sheet1') {
  const wb = XLSX.utils.book_new();
  const ws = matrixToSheet(matrix);
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  const outPath = join(__dirname, filename);
  XLSX.writeFile(wb, outPath);
  console.log(`已生成：${outPath}`);
  return outPath;
}

/**
 * 生成期望 JSON 并保存
 */
function saveExpected(records, filename) {
  const outPath = join(__dirname, filename);
  writeFileSync(outPath, JSON.stringify(records, null, 2), 'utf-8');
  console.log(`已生成期望 JSON：${outPath}`);
}

// 使用固定起始序列号（2026/07/20 = 46223，星期一）
const BASE_SERIAL = 46223;

// ====== SYN-01：P3 跳过关键词 ======
// 覆盖规则：P3（休息/不安排/知识点巩固）
// 场景：同一周内分别放置三种跳过关键词，期望全部被跳过，无课程记录输出
function generateSyn01() {
  const slotData = [
    // 9:00-11:30：Mon=休息，Tue=不安排，Wed=知识点巩固，Thu=正常课程
    ['休息', '不安排', '知识点巩固', '直播：普通直播课-行测', null, null, null],
    // 14:00-16:30：全空
    [null, null, null, null, null, null, null],
    // 19:00-21:30：全空
    [null, null, null, null, null, null, null],
  ];
  const matrix = make5RowGroup(BASE_SERIAL, slotData);
  saveWorkbook(matrix, 'synthetic-01-skip-keywords.xlsx');

  // 期望：只有 Thu（第 4 列）有 1 条记录
  saveExpected([
    {
      date: '2026/07/23',
      weekday: '星期四',
      timeSlot: '9:00-11:30',
      rawName: '直播：普通直播课-行测',
      cleanName: '直播：普通直播课-行测',
      examType: '',
      subject: '',
      isNewFormat: false,
    },
  ], 'synthetic-01-skip-keywords.expected.json');
}

// ====== SYN-02：P5 同天练习合并 ======
// 覆盖规则：P5（同天正式课+刷题，刷题被跳过）
// 场景：
//   - 周一：9:00 有 live 课，19:00 有 practice（刷题），practice 应被跳过
//   - 周二：只有 19:00 的 practice（无正式课），应保留
//   - 周三：9:00 有 practice_test，19:00 有 practice，practice 应被跳过（J7 practice_test 含正式课）
function generateSyn02() {
  const slotData = [
    // 9:00-11:30：Mon=直播课, Wed=practice_test
    ['直播：精讲课-行测', null, '刷题+小考：综合模考', null, null, null, null],
    // 14:00-16:30：全空
    [null, null, null, null, null, null, null],
    // 19:00-21:30：Mon=刷题(应跳过), Tue=刷题(保留), Wed=刷题(应跳过)
    ['刷题：5000题行测', '刷题：5000题申论', '刷题：5000题言语', null, null, null, null],
  ];
  const matrix = make5RowGroup(BASE_SERIAL, slotData);
  saveWorkbook(matrix, 'synthetic-02-merge-practice.xlsx');

  // 期望：Mon=直播课（9:00），Tue=刷题（19:00），Wed=practice_test（9:00）
  // Mon 的刷题（19:00）和 Wed 的刷题（19:00）被合并跳过
  saveExpected([
    {
      date: '2026/07/20',
      weekday: '星期一',
      timeSlot: '9:00-11:30',
      rawName: '直播：精讲课-行测',
      cleanName: '直播：精讲课-行测',
      examType: '',
      subject: '',
      isNewFormat: false,
      type: 'live',
    },
    {
      date: '2026/07/21',
      weekday: '星期二',
      timeSlot: '19:00-21:30',
      rawName: '刷题：5000题申论',
      cleanName: '刷题：5000题申论',
      examType: '',
      subject: '',
      isNewFormat: false,
      type: 'practice',
      note: '仅此天无正式课，practice 保留',
    },
    {
      date: '2026/07/22',
      weekday: '星期三',
      timeSlot: '9:00-11:30',
      rawName: '刷题+小考：综合模考',
      cleanName: '刷题+小考：综合模考',
      examType: '',
      subject: '',
      isNewFormat: false,
      type: 'practice_test',
    },
  ], 'synthetic-02-merge-practice.expected.json');
}

// ====== SYN-03：V3 手机号三类 ======
// 这是学员信息级别的测试，不体现在横版 Excel 的 5 行组结构中
// 通过 JSON 记录三种学员群名称和期望手机号
function generateSyn03() {
  saveExpected([
    {
      scenario: 'normal',
      groupName: '*袁之格-全流程就业服务领航~26届-18221662816',
      expectedPhone: '18221662816',
      confidence: 'normal',
    },
    {
      scenario: 'no-phone',
      groupName: '张三-全流程就业服务群',
      expectedPhone: '',
      confidence: 'missing',
    },
    {
      scenario: 'multi-phone',
      groupName: '13800138000-张三-联系备用18221662816',
      expectedPhone: '18221662816',
      confidence: 'multi',
      note: '多号取最后一个（V3/D10）',
    },
    {
      scenario: 'phone-in-middle',
      groupName: '张三13800138000全流程服务群',
      expectedPhone: '13800138000',
      confidence: 'normal',
    },
    {
      scenario: 'invalid-prefix-12',
      groupName: '张三-12345678901',
      expectedPhone: '',
      confidence: 'missing',
      note: '12 开头不满足 1[3-9]',
    },
    {
      scenario: 'boundary-13',
      groupName: '张三-13000000000',
      expectedPhone: '13000000000',
      confidence: 'normal',
      note: '13 开头最小合法段',
    },
    {
      scenario: 'boundary-19',
      groupName: '张三-19999999999',
      expectedPhone: '19999999999',
      confidence: 'normal',
      note: '19 开头最大合法段',
    },
  ], 'synthetic-03-phone.expected.json');
  console.log('SYN-03：手机号用例为纯 JSON（无 Excel），已生成期望文件');
}

// ====== SYN-04：T2.3 跨类型冲突 → ambiguous ======
// 场景：课程名同时命中 KW_LIVE + KW_PR、KW_PT + KW_PR、KW_PT + KW_LIVE
function generateSyn04() {
  const slotData = [
    // 9:00：Mon=直播+刷题（ambiguous），Tue=模考+刷题（ambiguous），Wed=强度检测+习题（ambiguous）
    [
      '直播精讲+刷题专项',          // KW_LIVE+KW_PR
      '小考模拟+习题刷题',           // KW_PT+KW_PR
      '强度检测习题精练',            // KW_PT+KW_PR
      '「考」刷题合集',              // KW_PT(「考」)+KW_PR
      '直播小考讲解',               // KW_LIVE+KW_PT → ambiguous
      null,
      null,
    ],
    [null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null],
  ];
  const matrix = make5RowGroup(BASE_SERIAL, slotData);
  saveWorkbook(matrix, 'synthetic-04-ambiguous.xlsx');

  saveExpected([
    { date: '2026/07/20', weekday: '星期一', timeSlot: '9:00-11:30', rawName: '直播精讲+刷题专项', type: 'ambiguous', reason: 'KW_LIVE+KW_PR 双命中' },
    { date: '2026/07/21', weekday: '星期二', timeSlot: '9:00-11:30', rawName: '小考模拟+习题刷题', type: 'ambiguous', reason: 'KW_PT+KW_PR 双命中' },
    { date: '2026/07/22', weekday: '星期三', timeSlot: '9:00-11:30', rawName: '强度检测习题精练', type: 'ambiguous', reason: 'KW_PT(强度检测)+KW_PR(习题) 双命中' },
    { date: '2026/07/23', weekday: '星期四', timeSlot: '9:00-11:30', rawName: '「考」刷题合集', type: 'ambiguous', reason: 'KW_PT(「考」带括号)+KW_PR(刷题) 双命中（J6 验证）' },
    { date: '2026/07/24', weekday: '星期五', timeSlot: '9:00-11:30', rawName: '直播小考讲解', type: 'ambiguous', reason: 'KW_LIVE(直播)+KW_PT(小考) 双命中' },
  ], 'synthetic-04-ambiguous.expected.json');
}

// ====== SYN-05：M 系列特殊模式各一 ======
// 前提：类型 = live（需显式前缀 "直播：" 确保分类为 live）
// M2：精讲+刷题 → 课前+课后
// M3：含"视频" → 课前+课后（视频课话术）
// M1：精讲（无刷题/视频/练习） → 课前
// M4：练习/刷题（无精讲/专项/理论/视频） → 课前
function generateSyn05() {
  const slotData = [
    [
      '直播：精讲+刷题专项课',        // M2
      '直播：视频精讲专项',           // M3
      '直播：精讲课-行测言语',        // M1
      '直播：行测练习题',             // M4
      null, null, null,
    ],
    [null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null],
  ];
  const matrix = make5RowGroup(BASE_SERIAL, slotData);
  saveWorkbook(matrix, 'synthetic-05-m-series.xlsx');

  saveExpected([
    {
      date: '2026/07/20', weekday: '星期一', timeSlot: '9:00-11:30',
      rawName: '直播：精讲+刷题专项课',
      type: 'live', specialMode: 'M2',
      expectedStatus: '课前30分钟发送、课后30分钟后发送-(刷题话术)',
      expectedScriptNote: '课前+课后督学话术',
    },
    {
      date: '2026/07/21', weekday: '星期二', timeSlot: '9:00-11:30',
      rawName: '直播：视频精讲专项',
      type: 'live', specialMode: 'M3',
      expectedStatus: '课前30分钟发送、课后30分钟后发送-(视频课话术)',
      expectedScriptNote: '课前+课后督学话术',
    },
    {
      date: '2026/07/22', weekday: '星期三', timeSlot: '9:00-11:30',
      rawName: '直播：精讲课-行测言语',
      type: 'live', specialMode: 'M1',
      expectedStatus: '课前30分钟发送-(视频课话术)、课后30分钟后发送',
      expectedScriptNote: '课前督学话术',
    },
    {
      date: '2026/07/23', weekday: '星期四', timeSlot: '9:00-11:30',
      rawName: '直播：行测练习题',
      type: 'live', specialMode: 'M4',
      expectedStatus: '课前30分钟发送-(刷题话术)、课后30分钟后发送',
      expectedScriptNote: '课前督学话术',
    },
  ], 'synthetic-05-m-series.expected.json');
}

// ====== SYN-06：X 系列跨类型覆盖 ======
// X1: video+KW_PR → practice 话术
// X2: video+模考 → practice_test 话术（X2>X1）
// X3: practice+精讲 → video 话术
// X4: practice+模考 → practice_test 话术（X4>X3）
// X5: practice_test+精讲 → video 话术
// X6: practice_test+刷题 → practice 话术
function generateSyn06() {
  const slotData = [
    [
      '视频课：5000题刷题计划',         // X1: video+KW_PR
      '视频课：模考专项+刷题',           // X2: video+模考（优先于X1）
      '刷题：视频精讲讲解',              // X3: practice+精讲
      '刷题：精讲+小考',                // X4: practice+小考（优先于X3）
      '刷题+小考：视频精讲',             // X5: practice_test+精讲
      '刷题+小考：刷题专项',             // X6: practice_test+刷题
      null,
    ],
    [null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null],
  ];
  const matrix = make5RowGroup(BASE_SERIAL, slotData);
  saveWorkbook(matrix, 'synthetic-06-x-series.xlsx');

  saveExpected([
    { date: '2026/07/20', rawName: '视频课：5000题刷题计划', type: 'video', crossCover: 'X1', scriptAs: 'practice' },
    { date: '2026/07/21', rawName: '视频课：模考专项+刷题', type: 'video', crossCover: 'X2', scriptAs: 'practice_test', note: 'X2>X1 优先' },
    { date: '2026/07/22', rawName: '刷题：视频精讲讲解', type: 'practice', crossCover: 'X3', scriptAs: 'video' },
    { date: '2026/07/23', rawName: '刷题：精讲+小考', type: 'practice', crossCover: 'X4', scriptAs: 'practice_test', note: 'X4>X3 优先' },
    { date: '2026/07/24', rawName: '刷题+小考：视频精讲', type: 'practice_test', crossCover: 'X5', scriptAs: 'video' },
    { date: '2026/07/25', rawName: '刷题+小考：刷题专项', type: 'practice_test', crossCover: 'X6', scriptAs: 'practice' },
  ], 'synthetic-06-x-series.expected.json');
}

// ====== SYN-07：V1 新旧格式混存边界 ======
// 在同一个文件中测试 V1 规则的所有分支：
//   新格式成功案例、白名单排除、特征词排除、单【】排除
function generateSyn07() {
  const slotData = [
    [
      // Mon: 新格式（国考/行测文-言语1 前缀）
      '【国考】【行测文-言语1】【直播课程】【题型精析】-「学」\n-行测-言语理解-1',
      // Tue: 旧格式（第1个【】="直播课程"，白名单）
      '【直播课程】【题型精析】-「学」\n-行测-言语理解-2',
      // Wed: 旧格式（第1个【】="直播回放"，白名单）
      '【直播回放】【汇总精讲】高频考点',
      // Thu: 旧格式（第1个【】="阶段模考"，含"模考"特征词）
      '【阶段模考】-「测」\n-强度检测卷①-行测',
      // Fri: 旧格式（单【】起头）
      '【阶段模考】-「测」\n-强度检测卷①-申论',
      // Sat: 新格式（省考）
      '【省考】【行测-数量关系】直播精讲课',
      // Sun: 旧格式（第1个【】="小考"，含"小考"特征词）
      '【小考阶段】-「测」-数量关系',
    ],
    [null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null],
  ];
  const matrix = make5RowGroup(BASE_SERIAL, slotData);
  saveWorkbook(matrix, 'synthetic-07-new-old-mixed.xlsx');

  saveExpected([
    {
      date: '2026/07/20', weekday: '星期一', timeSlot: '9:00-11:30',
      rawName: '【国考】【行测文-言语1】【直播课程】【题型精析】-「学」\n-行测-言语理解-1',
      isNewFormat: true, examType: '国考', subject: '行测文-言语1',
      cleanName: '【直播课程】【题型精析】-「学」\n-行测-言语理解-1',
    },
    {
      date: '2026/07/21', weekday: '星期二', timeSlot: '9:00-11:30',
      rawName: '【直播课程】【题型精析】-「学」\n-行测-言语理解-2',
      isNewFormat: false, examType: '', subject: '',
      cleanName: '【直播课程】【题型精析】-「学」\n-行测-言语理解-2',
      reason: '第1个【】="直播课程"命中白名单',
    },
    {
      date: '2026/07/22', weekday: '星期三', timeSlot: '9:00-11:30',
      rawName: '【直播回放】【汇总精讲】高频考点',
      isNewFormat: false, examType: '', subject: '',
      cleanName: '【直播回放】【汇总精讲】高频考点',
      reason: '第1个【】="直播回放"命中白名单',
    },
    {
      date: '2026/07/23', weekday: '星期四', timeSlot: '9:00-11:30',
      rawName: '【阶段模考】-「测」\n-强度检测卷①-行测',
      isNewFormat: false, examType: '', subject: '',
      cleanName: '【阶段模考】-「测」\n-强度检测卷①-行测',
      reason: '单【】起头，不满足双【】连续起头条件',
    },
    {
      date: '2026/07/24', weekday: '星期五', timeSlot: '9:00-11:30',
      rawName: '【阶段模考】-「测」\n-强度检测卷①-申论',
      isNewFormat: false, examType: '', subject: '',
      cleanName: '【阶段模考】-「测」\n-强度检测卷①-申论',
      reason: '同上，单【】',
    },
    {
      date: '2026/07/25', weekday: '星期六', timeSlot: '9:00-11:30',
      rawName: '【省考】【行测-数量关系】直播精讲课',
      isNewFormat: true, examType: '省考', subject: '行测-数量关系',
      cleanName: '直播精讲课',
    },
    {
      date: '2026/07/26', weekday: '星期日', timeSlot: '9:00-11:30',
      rawName: '【小考阶段】-「测」-数量关系',
      isNewFormat: false, examType: '', subject: '',
      cleanName: '【小考阶段】-「测」-数量关系',
      reason: '单【】起头，且第1个【】含"小考"特征词（双重拦截）',
    },
  ], 'synthetic-07-new-old-mixed.expected.json');
}

// ====== SYN-08：P1 第一 Sheet 为空（降级）======
function generateSyn08() {
  const wb = XLSX.utils.book_new();

  // Sheet1：空
  const ws1 = { '!ref': 'A1:A1' };
  XLSX.utils.book_append_sheet(wb, ws1, 'Sheet1');

  // Sheet2：有标准数据
  const slotData = [
    ['直播：精讲课-行测', null, null, null, null, null, null],
    [null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null],
  ];
  const matrix = make5RowGroup(BASE_SERIAL, slotData);
  const ws2 = matrixToSheet(matrix);
  XLSX.utils.book_append_sheet(wb, ws2, 'Sheet2');

  const outPath = join(__dirname, 'synthetic-08-empty-first-sheet.xlsx');
  XLSX.writeFile(wb, outPath);
  console.log(`已生成：${outPath}`);

  saveExpected({
    scenario: 'P1 Sheet1 空，降级使用 Sheet2',
    expectedSheetUsed: 'Sheet2',
    expectedUIPrompt: 'Sheet1 为空，已自动切换到 Sheet2',
    expectedRecords: [
      {
        date: '2026/07/20', weekday: '星期一', timeSlot: '9:00-11:30',
        rawName: '直播：精讲课-行测',
        isNewFormat: false, examType: '', subject: '',
      },
    ],
  }, 'synthetic-08-empty-first-sheet.expected.json');
}

// ====== 主执行 ======
console.log('开始生成合成样例...\n');

generateSyn01();
generateSyn02();
generateSyn03();
generateSyn04();
generateSyn05();
generateSyn06();
generateSyn07();
generateSyn08();

console.log('\n全部合成样例生成完毕。');
console.log('请确认输出文件在：', __dirname);
