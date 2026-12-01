---
id: TASK-004
status: active
workspaces: [{"repository":"workflow","path":".","mode":"inplace","branch":"main","baseRef":"main","baseCommit":null}]
---
# TASK-004：统一执行规则、任务追踪及规范基线

## 用户目标与验收
按已讨论的优先级完成前三项：相邻仓库为默认、worktree 按需；任务与目录可追踪；完成与收尾标准明确。审核当前规范并建立首次本地 Git 基线。

## 范围和现场
仅修改控制仓库。开始时 main 无提交，因此 baseCommit 为 null；已有业务原目录和 TASK-003 worktree 的改动全部保留，不提交、合并或清理业务代码。无需创建新的 worktree。

## 实施
- 文件头维护任务状态及工作目录，context 展示全部未关闭任务及目录归属。
- TASK-003 从“已完成”纠正为“待审核”，保留历史执行证据。
- 文档默认原目录串行执行，隔离任务才使用 worktree；建立审核、交付、关闭的转换条件。
- 本轮不接生命周期钩子，不宣称通过真实跨客户端交接验收。

## 验证
- `node --test tests/workspace.test.mjs tests/worktree.test.mjs`：15 项通过、0 失败。覆盖待命下的待审核任务、目录归属、分支漂移、重复占用及原 worktree 回归行为。
- `node tooling/workspace.mjs check`：通过；当前任务元数据、索引、链接和规则结构有效。
- `node tooling/workspace.mjs context`：正确关联 TASK-003 的目录及待审核状态；原业务目录既有改动提示未归属，不自动认领。
- 首次新增回归测试的夹具误删历史任务，触发文档链接检查；保留历史任务并解除测试目录占用后全部通过，未放宽实际链接检查。
- 未验证真实跨客户端自动加载和跨会话接班；未重跑业务测试，本轮没有修改业务实现。

## 收尾及下一步
完成验证后提交工作区初始基线；业务 TASK-003 保持待审核。规范基线仅本地提交，不推送、不动业务分支。
