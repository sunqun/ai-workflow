---
id: TASK-005
status: review
workspaces: [{"repository":"workflow","path":".","mode":"inplace","branch":"main","baseRef":"main","baseCommit":"56bdba64dedd5165e21f2dc032861b519be8937e"}]
---
# TASK-005：收尾验收、现场检查、交接 Skill 与工具入口

## 用户目标
用户同意按顺序推进：收尾 TASK-003；真实新会话接班；现场一致性检查；第一个共享交接 Skill；优先接 Codex，再提供其他工具入口与验证边界。

## 范围和验收
- TASK-003 先审查并执行项目默认检查，仅提交明确的三文件改动；本地整合须保留源目录既有改动。不开真实资金或数据库操作，不推送、不删除分支或工作目录。
- 新会话测试不给原对话，只给入口及报告要求；如本机执行受限，记录真实失败原因，不冒充通过。
- 新增只读现场诊断：目录是否存在、Git worktree 登记及基础提交、关闭任务的收尾安排；不自动修复、提交或清理。
- 创建本工作区交接 Skill，正文一处维护，并验证格式与适配一致性。
- 工具集成只写本工作区配置，不改全局。启动/恢复/压缩注入按本机实际能力和信任机制验收；未安装工具不宣称运行通过。

## 验证
- TASK-003：typecheck、lint 和 diff 检查通过；任务提交 da45b8e，本地合并至 main 的 5b7cb0e，合并后的三文件与任务提交一致。干净分支和 worktree 保留。
- 原生独立接班会话：已真实启动，不继承原对话，但 Windows 磁盘工具失败，验收未通过；会话退出码 0 不作为通过依据。
- 启动脚本注入接班：第二个独立只读会话正确识别 TASK-005、已关闭 TASK-003、干净保留 worktree 及未归属源目录改动；通过只读报告验收，不能等同原生读盘通过。
- `node --test tests/workspace.test.mjs tests/worktree.test.mjs tests/session.test.mjs`：21 项通过，0 失败。包含真实提交钩子阻止适配漂移、启动/恢复/compact 即时重读、工作树归属和关闭目录诊断。
- `node tooling/workspace.mjs check` 与 `node tooling/sync-adapters.mjs --check`：通过；`diagnose` 无 error，仅保留业务原目录 unowned-dirty warning。
- skill-creator 的 quick_validate.py：通过。缺少的 PyYAML 只安装至被忽略的 .runtime/skill-validator-deps，未更改全局 Python。
- 使用 workspace-handoff v1.0.0 对本轮实施了一次真实交接核对；版本以 Skill 文件头为准，三工具正文同步。
- 本控制仓库安装了本地 pre-commit 检查；未更改业务仓库和全局 hooksPath。

## 当前状态与待验收
可审阅实现已完成，状态 review。尚不关闭：Codex 原生项目钩子需要用户在 /hooks 审阅信任；Windows 原生磁盘工具故障仍在；真实压缩触发、Claude 与 Cursor 客户端加载尚待实际运行验证。当前代码不绕过沙箱或信任。

## 现场保护
本轮只提交 TASK-003 已明确的三文件改动。合并时原有文档改动保持不变；稍后只读核对发现源目录又出现其他 application/composition/intent 代码修改，这些不是本轮所改，不自行判断来源、不回退、不纳入提交。TASK-003 的保留 worktree 仍干净。

## 收尾和下一步
本控制仓库的实现、测试和交接记录作本地提交，哈希由 Git 日志追踪；不推送。恢复待命但保留 TASK-005 review，后续需完成原生钩子信任及实际客户端验收。业务新旧未归属改动全部保留，不自动清理。
