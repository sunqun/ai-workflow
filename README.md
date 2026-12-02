# AI 工作区

共享规则、状态、记忆与任务交接由本仓库维护，业务代码保持自己的 Git 仓库和原路径。

默认流程：读取现场 → 明确任务和验收 → 在登记的业务目录执行 → 验证 → 待审核 → 交付与收尾。

## 开工与检查
需 Node.js 18+ 和 Git，无 npm 依赖：
```powershell
node tooling/workspace.mjs context
node tooling/workspace.mjs check
node tooling/workspace.mjs diagnose
node --test tests/workspace.test.mjs tests/worktree.test.mjs tests/session.test.mjs
```
入口见 [AGENTS.md](AGENTS.md)，[INDEX.md](INDEX.md) 按任务带路。[统一启动流程](docs/startup.md) 约定：有本次可用摘要先核对使用；没有则直接执行只读 context，不重复询问；读取失败标“未知”，用户明确禁止工具时不运行。context 汇总当前任务、全部未关闭任务、目录归属、分支和未提交改动。“待命”不代表已无遗留工作。

## 接入项目与执行位置
在 [workspace.json](workspace.json) 登记用户指定的本地仓库。默认直接在登记仓库处理串行任务，不搬动项目，不自动复制源码。

并行、保留现场、隔离分支或用户指定时，才使用可选 worktree：
```powershell
node tooling/worktree.mjs list
node tooling/worktree.mjs add <repo-id> <task-name> <base-ref>
```
工具只对 managed 仓库操作，源仓库必须有提交；目录为 worktrees/<repo-id>/<task-name>/，分支 codex/<task-name>。它不克隆、不带入未提交改动、不自动提交或合并。[worktree 说明](docs/worktrees.md) 解释边界和收尾方式。

## 任务追踪
每个任务一份 [任务记录](templates/task.md)，头部登记状态和工作目录：
```text
planned → active → review → delivered → closed
             ↕
        paused / blocked
```
完整转换条件、验收和收尾清单见 [工作流程](docs/workflow.md)。业务目录的现有改动不能未经检查就归给新任务。相同目录不能由两个未关闭任务同时负责。

任务状态与目录归属以 tasks/ 为准，仓库及命令以 workspace.json 为准，不在 README 重复维护当前项目清单或完成状态。

## 知识与能力边界
- [领域与技术规则](rules/INDEX.md)：从真实项目提炼的按需加载基线；框架规则按目录组织，先读目标仓库 AGENTS.md，再选择适用正文，不复制商城业务。
- [记忆索引](memory/INDEX.md)：决策原因、用户纠正、参考资料。
- [知识库](docs/INDEX.md)：流程及可复用技术结论。
- [协作事件](AI_NOTES.md)：真实发生的关键纠正。

共享 Skill 的源文件在 skills/<name>/SKILL.md，目录名与 frontmatter name 一致。生成器自动发现并同步全部 Skill 到 Codex、Claude、Cursor 和 Trae 适配目录；新增后运行 node tooling/sync-adapters.mjs --write。clone 或移动控制仓库后运行：
```powershell
node tooling/setup.mjs --install-git-hook
```
它只安装本控制仓库的提交前检查、更新工具适配，不改全局或业务仓库设置；若已有其他 hooksPath 则保留并报错。手工修改生成入口或 Skill 后，check 和提交前检查会拦截不一致。

Codex 原生启动、恢复及压缩后钩子已配置，本机用户已信任当前钩子且原生 SessionStart 启动注入已实际通过，实际压缩触发仍待验收。新机器或钩子定义变更后按需在 /hooks 审阅信任。2026-12-02 普通读盘工具在用户修复控制仓库 .git 所有者后已复测恢复，记录见 [阶段审查](docs/verification/2026-12-02-task005-review.md)；另有已验证的备用启动注入方式：
```powershell
.\tooling\start-codex.ps1
```
该脚本在启动前注入规则与即时快照；只读新会话接班已验证，但不能代替原生钩子和磁盘工具验收。Claude、Cursor 和 Trae 已生成项目入口与共享 Skill，尚未做实际客户端验收。Trae 使用 .trae/rules/workspace.md 常驻规则及 .trae/skills/workspace-handoff/SKILL.md，不配置未经验证的生命周期钩子。完整说明及来源见 [工具接入](docs/tool-integration.md)，真实验收结果见 [接班记录](docs/verification/2026-12-01-handoff.md)。

直接打开业务目录应明确读取控制仓库入口；这些配置不自动传播到所有外部仓库。工具测试只验证工作区工具，不等于业务测试。

提交、合并、推送和清理都按用户指令及任务约定执行；没有自动删除。规范仓库独立版本化，规则修改也应记录原因与验证。
