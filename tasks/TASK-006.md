---
id: TASK-006
status: review
workspaces: [{"repository":"workflow","path":".","mode":"inplace","branch":"main","baseRef":"HEAD","baseCommit":"429024c57424718d65e96c98c0e9bae2f0af117e"}]
---
# TASK-006：统一各工具的启动语义

## 用户目标与验收

用户于 2026-12-02 明确授权：收尾 TASK-005，并统一各工具的启动语义。启动语义独立在本任务维护，不继续追加到旧任务。

- 有本次新鲜摘要：核对生成时间与现场，按需补读，不要求机械重复执行。
- 没有、无法判断来源或摘要已失效：直接执行已授权的只读 context；不重复询问任务授权。
- 失败：允许时回退读取必要文件；确实无法核实的字段写“未知/未读取”，不写“无”。
- 用户明确要求不调用工具：不执行命令；缺失摘要时只报告未知。客户端强制工具审批与任务已授权分开说明，不绕过审批或沙箱。
- Codex、Claude、Cursor、Trae 入口引用相同的核心语义；不伪造 Trae/Cursor 原生钩子，不改全局或业务仓库配置。

## 仓库与继承现场

控制仓库原目录 main，基础提交见文件头；TASK-005 关闭后串行接管。本次开始前有 11 个已跟踪改动文件及 20 个未跟踪文件，清单和阶段结论见 [审查记录](../docs/verification/2026-12-02-task005-review.md)；这些旧成果原样保留，不统称为本任务新写。

本任务修改范围：AGENTS.md、启动适配生成器及明确生成文件、context/钩子的摘要来源标识、启动脚本提示、对应测试和使用说明、任务及状态记录。其他 Skill 正文、领域规则、OAuth 案例、workspace.json、业务仓库不改。提交及暂存未授权。

## 实施与验证

- AGENTS.md 统一本次可用摘要、缺失摘要的只读 context、失败回退与逐字段未知、用户显式禁止工具四种分支；保留客户端强制审批，不将缺少信息误报为“无”。
- 生成器让 CLAUDE.md、Cursor、Trae 共享同一启动提示；Codex 经 AGENTS.md 及现有 SessionStart 接入。原生 .codex/hooks.json、.claude/settings.json 未变；不增加生命周期事件或改全局信任。
- context 命令与 SessionStart 输出分别带来源标签，删除钩子正文中“并非自动注入”的矛盾来源说明；备用脚本明确标宿主来源，PrintContext 与禁止工具探针边界清楚。
- 新增 docs/startup.md，更新根索引、README、工具接入说明及任务生命周期约定，独立目标单独记录并显式移交目录；TASK-005 历史成果单独保存，真实客户端验收单列 TASK-007。
- 2026-12-02，执行目录 C:/document/ai-workflow，普通 Windows 沙箱，main、未提交：`node --test tests/workspace.test.mjs tests/worktree.test.mjs tests/session.test.mjs` 26 项通过，0 失败。新增一致启动提示、明确工具禁止、读取失败不返回缓存摘要等契约检查；不把文字契约测试冒充真实模型执行。
- `node tooling/workspace.mjs check`、`node tooling/sync-adapters.mjs --check`、`git diff --check` 通过；`diagnose` 无 error，仅原有 ai-shop unowned-dirty warning。
- `tooling/start-codex.ps1 -PrintContext` 成功打印入口、本次生成时间及 TASK-006 现场；没有启动模型会话。`git diff -- .codex/hooks.json .claude/settings.json` 无输出，未更改原生钩子配置。
- 未运行真实 compact、Trae/Claude/Cursor 行为或业务全流程，未调用业务服务或修改业务代码；这些仍是 TASK-007 的待开始范围。

## 收尾与下一步

实现完成，review，等待用户审核；无当前执行任务。真实客户端验证单列 [TASK-007](TASK-007.md)，planned 且未占用目录。本任务继续负责控制仓库原目录 main，保留 TASK-005 继承成果及本次全部未提交改动；没有暂存、提交、合并或推送，没有删除目录、分支或 worktree。TASK-005 已关闭，ai-shop-mcp 保持干净。后续独立工作按生命周期约定先明确目录归属，不继续向旧任务追加无关实现。
