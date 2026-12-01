# 决策入口

正文在 memory/decisions/，此处只写链接和一句结论，避免重复维护。

| 记录 | 状态 | 一句结论 |
| --- | --- | --- |
| [D-001：最小协作闭环](memory/decisions/D-001-minimal-workspace.md) | accepted | 先维护入口、状态、任务和记忆，再根据真实任务扩展。 |
| [D-002：通用工作区与任务隔离](memory/decisions/D-002-generic-worktrees.md) | superseded | 历史记录，强制 worktree 已由 D-003 替代。 |
| [D-003：执行方式及任务生命周期](memory/decisions/D-003-task-lifecycle.md) | accepted | 默认原目录、按需 worktree，任务与目录关联并显式审核收尾。 |

新增记录格式见 [维护流程](docs/workflow.md)。业务决策在用户指定项目后按需记录。
