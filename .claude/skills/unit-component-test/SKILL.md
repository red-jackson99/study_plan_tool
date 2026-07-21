---
name: unit-component-test
description: 编写单元与组件测试。当要给函数/逻辑/React 组件加测试、补覆盖率，
  或用户提到"单元测试/组件测试/Vitest/Testing Library/覆盖率"时使用。
---

用 Vitest + Testing Library 给逻辑与组件写快、稳、有意义的测试。

## 约定
- 单元测试针对纯逻辑/工具函数；组件测试用 @testing-library/react，以
  "用户视角"断言（看得到的文本/角色），不测实现细节。
- 交互用 @testing-library/user-event 模拟，不直接调内部方法。
- 外部依赖用 vi.mock 隔离；异步用 findBy* / waitFor，不写死 sleep。
- 一个测试只验一件事，命名说明意图；遵循 AAA（准备-执行-断言）。

## 覆盖重点
- 边界与异常分支、空态/错误态渲染、关键交互回调。
- 用 @vitest/coverage-v8 看覆盖率，但盯有效覆盖，不为凑数写空断言。

## 输出
- 测试文件就近放（*.test.ts(x)），`vitest run` 通过；说明覆盖了哪些点。
