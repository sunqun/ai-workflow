---
id: TASK-003
status: review
workspaces: [{"repository":"ai-shop","path":"worktrees/ai-shop/simplify-clarification","mode":"worktree","branch":"codex/simplify-clarification","baseRef":"main","baseCommit":"863f9fcae2698c157d3aebcdf69d31ef5c8f59c5"}]
---
# TASK-003：ai-shop 澄清类型中转清理

## 状态
待审核。代码实施和记录的默认检查已完成，但尚未提交、合并或确认收尾；不能视为已关闭。

## 原始要求与验收
用户要求接入 C:/document/ai-shop，建立独立分支，审查 lib/domain/assistant/clarification.ts 是否必要；可直接引用时移除中转。
验收：确认全部引用及类型归属；删除无必要中转，保留类型结构与运行行为；执行项目默认类型检查、lint 和工作区 check。

## 仓库、分支与工作目录
- 仓库 ID：ai-shop；源路径：C:/document/ai-shop。
- 基础 ref：main；已解析提交：863f9fcae2698c157d3aebcdf69d31ef5c8f59c5。
- 任务分支：codex/simplify-clarification。
- worktree：C:/document/ai-workflow/worktrees/ai-shop/simplify-clarification。
- 控制仓库只维护登记、任务及状态，不创建控制仓库 worktree。

## 假设与已接受决定
- 从源仓库当前 main 提交创建，不带入其文档删除及未跟踪文档。
- clarification.ts 没有运行逻辑；ClarificationContext 可放回现有 assistant/types.ts，NumericDialogueSlot 直接引用 catalog/types.ts。
- 不扩大清理到其他现有转发层或目录搜索内部类型。

## 待决事项
无。

## 实施与验证
- 已登记 ai-shop，独立分支和 worktree 已创建并附加到当前会话。
- 删除 lib/domain/assistant/clarification.ts；ClarificationContext 原样移至 assistant/types.ts；NumericDialogueSlot 从 catalog/types.ts 直接导出；搜索端口改为引用 assistant/types.ts。
- 保留现有公开类型导出，不修改运行逻辑、测试和业务项目文档。
- 任务 worktree 的 node_modules 使用目录联接复用源项目依赖；未复制或读取 .env。
- `npm run typecheck -- --incremental false`：通过（退出码 0）。
- `npm run lint`：通过（退出码 0）。
- `node tooling/workspace.mjs check`：通过（完成后再次复核）。
- `git diff --check`：通过；已扫描 lib/contracts/testLibrary，删除模块路径无残留引用。
- 源仓库状态复核：原有文档删除和未跟踪文件仍在，未带入任务 worktree。
- 未运行测试、构建和端到端验收；项目要求未明确授权时仅运行默认 typecheck/lint。

## 阻塞和下一步
下一步由用户审核变更并决定提交、合并及目录保留方式；本轮不恢复或修改其业务代码。原默认检查结果属于执行当时，后续变更后须重新验证。

## 收尾
实际状态：未提交、未合并、未推送；任务分支、worktree 和 3 个文件的未提交改动均保留；源目录未提交改动保持原样。
