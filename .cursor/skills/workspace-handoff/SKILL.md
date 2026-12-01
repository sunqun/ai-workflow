---
name: workspace-handoff
description: 在此 AI 工作区暂停、交接、审核或收尾一个已有任务时，核对 Git 现场、维护任务状态并报告遗留动作。适用于任务阶段结束或用户要求接班，不用于自动接管其他任务或执行未授权的发布清理。
metadata:
  version: "1.0.0"
---
# 工作区交接与收尾

先定位包含 workspace.json、AGENTS.md 和 tooling/workspace.mjs 的控制仓库。若会话在业务目录里，使用任务已登记或用户提供的控制仓库路径，不猜测其他项目。

1. 在控制仓库执行 `node tooling/workspace.mjs context` 与 `node tooling/workspace.mjs diagnose`，读取目标任务、`docs/workflow.md` 和目标仓库自身规范。确认目录、分支、未提交改动及诊断属于本任务；诊断只读，不能当作清理授权。
2. 依据实际工作选择结果：暂停或阻塞写恢复条件；可审阅成果进入 review；有验收依据才 delivered；提交、目录、分支及剩余动作均已明确才 closed。不要把“测试通过”写成“用户已经审核”。
3. 更新任务的实施、验证、下一步和收尾。验证必须有执行目录、命令、结果及未验证范围；提交、合并、推送分别记实际状态。没有运行的检查直接写未运行，不为补记录重跑被项目禁止的命令。
4. 只在有长期价值时沉淀原因、用户纠正或可复用结论，更新 memory/INDEX.md 或 docs/INDEX.md 的一句索引。代码事实不另复制。更新 STATUS.md 的当前执行项；待审核或暂停任务仍保留为未关闭状态。
5. 关闭且登记目录的任务，文件头必须有单行 JSON `closeout`，例如 `{"disposition":"retained","reason":"用户明确要求保留已合并且干净的任务目录供追溯","pendingActions":false}`。移除目录才用 removed，必须基于实际结果；仍有待执行动作时不关闭。
6. 执行 `node tooling/workspace.mjs check` 和 `node tooling/workspace.mjs diagnose`；新增错误先解释根因并修正文档或任务登记，不能通过删除记录、重置代码或强制清理来消除提示。既有未归属改动保留并报告。

最终交接说明：完成了什么、验证了什么、未验证什么、代码/提交在哪里、目录及分支如何保留、下一步是谁做。用户已授权的步骤继续执行，但本 Skill 本身不授予提交、合并、推送、删除或发布权限。
