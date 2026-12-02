---
id: TASK-008
status: review
workspaces: [{"repository":"ai-shop","path":"worktrees/ai-shop/simplify-clarification","mode":"worktree","branch":"codex/simplify-clarification","baseRef":"codex/simplify-clarification","baseCommit":"da45b8e18b33690d43d6a78b87023548c31c48fc"}]
---
# TASK-008：审查并清理 composition 冗余转发

## 用户目标与验收
用户要求继续已有优化分支，审查 ai-shop 的 lib/composition，优化没有实际意义的导入导出转发。确认引用后移除无用导出，保留实际依赖组装、server-only 边界及既有行为，默认 typecheck/lint 通过。

## 仓库、分支与工作目录
- 源仓库 C:/document/ai-shop 存在既有未归属改动，只读核对，不带入、不修改。
- 复用 C:/document/ai-workflow/worktrees/ai-shop/simplify-clarification；开工时干净，分支及基础提交见文件头。
- 控制仓库仅维护本任务登记及 STATUS；TASK-006 既有成果保留。

## 实施与关键决定
- 已读取目标 AGENTS.md、后端规则、安全规则及工作区 coding/backend-architecture/testing 规则；目标项目测试执行及修改授权优先。
- 审查 13 个 composition 模块与 lib/composition.ts；各模块均含实际工厂调用或依赖组装，不按文件短小删除。
- 全仓引用检查包含被父目录忽略的 worktree（使用 --no-ignore）及 testLibrary。已有测试使用的别名和转导出保留；未授权修改或运行测试。
- shopping-task-persistence.ts 删除没有消费者的 createTask、isOperationStale 独立别名；原 shoppingTaskPersistence 对象及其成员保持不变。
- shopping-preparation.ts 删除没有消费者的 ShoppingFinal 类型转导出；实际使用者已经直接引用 domain 原定义。
- 保留 catalog 的四个别名、shopping-task 的两个别名、persistence 的其他五个别名、ShoppingPreparationControl 和 selectTopInStockProduct 转导出，均有现有测试引用。后续若要统一这些入口，需要用户明确授权修改相关测试。
- lib/composition.ts 的转导出作为现有入口使用的统一组装门面保留；cart/quotes/inventory 等短文件仍负责注入实际依赖，不是纯转发文件。

## 验证
2026-12-02，在上述 worktree、HEAD da45b8e 加本次两个文件未提交修改上执行：
- npm run typecheck -- --incremental false：通过，退出码 0（包含 testLibrary 类型检查，不执行测试）。
- npm run lint：通过，退出码 0。
- git diff --check：通过，退出码 0；复核仅上述两个业务文件变更。
- 控制仓库 node tooling/workspace.mjs check：通过。
- 控制仓库 node tooling/workspace.mjs context 与 diagnose：已执行，仅既有 ai-shop 原目录 unowned-dirty 警告，无新增错误；登记 worktree 正确关联 TASK-008。
- 未运行测试、构建、真实数据库、模型或端到端验收；未修改测试或业务文档。静态检查不等于业务运行验收。

## 阻塞和下一步
无执行阻塞；成果进入 review，待用户审核。涉及现有测试消费者的进一步清理本轮保留。

## 收尾
未提交、未合并、未推送；原分支及 worktree 保留，上述两个文件未提交修改归本任务负责。源仓库既有未归属改动保留，控制仓库 TASK-006 成果保留。
