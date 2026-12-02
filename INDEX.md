# 按任务导航

| 正在做什么 | 先读哪里 | 要做什么 |
| --- | --- | --- |
| 新会话接手 | [启动流程](docs/startup.md)、[状态](STATUS.md)、[记忆](memory/INDEX.md) | 按 AGENTS.md 核对摘要；缺失时执行只读 context，失败标未知；待命时不自行开工 |
| 接入代码仓库或使用 worktree | [接入说明](docs/worktrees.md)、[仓库清单](workspace.json) | 默认原目录执行；需要隔离时确认基础提交再创建 worktree |
| 开始用户任务 | [任务模板](templates/task.md)、目标仓库自身规范 | 登记任务状态及目录归属，写清目标、验收、分支和基础提交 |
| 按技术或变更范围加载规则 | [规则索引](rules/INDEX.md) | 先读目标仓库 AGENTS.md，再按触发条件选读规则；执行与测试授权服从项目约定 |
| 选择方案或查询旧决定 | [决策入口](DECISIONS.md) | 先查原因与适用条件，正文只维护一处 |
| 查询技术结论 | [知识库](docs/INDEX.md) | 查现有结论、来源和验证时间 |
| 暂停、交接、提交 | [维护流程](docs/workflow.md) | 更新任务和状态，按需沉淀，执行检查 |
| 使用共享交接 Skill | [Skill 正文](skills/workspace-handoff/SKILL.md) | 执行 context、diagnose，依据验收更新交接及收尾 |
| 接通工具入口或验证接班 | [工具接入](docs/tool-integration.md)、[真实验收记录](docs/verification/2026-12-01-handoff.md) | 区分原生钩子、注入启动和待验收客户端；生成文件只由脚本维护 |
| 修改工具 | [工作区工具](tooling/workspace.mjs)、[worktree 工具](tooling/worktree.mjs) | 执行对应 tests/*.test.mjs 和 check |

安全红线以 AGENTS.md 为准。工具支持和实际客户端加载能力分别验收。
