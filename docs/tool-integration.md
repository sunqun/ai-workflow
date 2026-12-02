# 工具接入、共享 Skill 与自动注入

验证日期：2026-12-01。本机 Codex CLI 0.166.0，features 显示 hooks 已启用。配置文件存在、格式通过和客户端实际执行是三个不同层次。

2026-12-02 更新：各工具统一遵守 [启动流程](startup.md)，核心规则在 AGENTS.md。已修正“无自动摘要必须重新索要许可”及把“未读取”写成“无”的歧义；本次不增加 Trae/Cursor 生命周期钩子，不改已信任的原生 hook 配置。

## 一份正文，生成各工具入口
- 共享规则：AGENTS.md，导航由 INDEX.md 提供。
- 每个共享 Skill 的唯一正文放在 `skills/<与 frontmatter name 相同的 hyphen-case 名称>/SKILL.md`；例如 `skills/workspace-handoff/SKILL.md`，版本可在文件头 metadata.version 声明。
- 生成器：tooling/sync-adapters.mjs。自动发现 skills/ 下直接子目录中的 SKILL.md，并同步到 .agents/skills/、.claude/skills/、.cursor/skills/、.trae/skills/ 的同名目录；当前同步入口文件 SKILL.md。CLAUDE.md、.cursor/rules/workspace.mdc 和 .trae/rules/workspace.md 只承接入口，不复制规范全文。
- 钩子程序：tooling/session-hook.mjs，直接只读收集规则和即时 context，不读取会话 transcript、环境文件或密钥，不更新文档、不提交或清理。

```powershell
node tooling/sync-adapters.mjs --write
node tooling/sync-adapters.mjs --check
```

生成文件不要手工维护。更换工作区路径后重新生成，因为钩子命令及 Cursor、Trae 入口使用当前控制仓库的绝对路径。Skill frontmatter 的 name 必须与源目录名一致，且使用小写字母、数字和连字符。生成器只管理本仓库的明确输出文件，不修改外部项目；已有第三方工具配置需先检查并整合，不应无审核覆盖。

Skill 目录名规则依据 Agent Skills 格式规范；本仓库当前生成器仅同步每个 Skill 的 `SKILL.md`，`scripts/`、`references/`、`assets/` 等附属资源尚未适配，新增这类资源时须一并扩展生成器与暂存区检查。

## Codex 原生生命周期入口
.codex/hooks.json 配置 SessionStart，覆盖 startup、resume、clear、compact、fork。按照当前官方契约，SessionStart 的 compact 来源在压缩后重新注入；因此不再叠加一个会重复注入的 PostCompact 配置。

程序接受事件 JSON，从自身文件路径定位控制仓库，输出 hookSpecificOutput.additionalContext，包含 AGENTS.md、当前任务、记忆索引、未关闭任务和 Git 现场。错误返回非零，不注入旧缓存。

**本机用户已在 Codex 审阅并信任当前项目钩子，独立原生 SessionStart 启动注入已实际通过。** 新机器、未信任的项目层或钩子定义变化时仍需在 /hooks 审阅信任；当前钩子无需重复操作。本工作区不改全局信任、不使用绕过信任或绕过沙箱的启动参数。

已测试程序的启动、恢复和 compact 输入及即时重读行为；实际原生启动也已通过，实际 compact 触发尚未验收。历史无工具探针不证明磁盘恢复；2026-12-02 用户修复 .git 所有者后，普通沙箱最小命令和 24 项基线工具测试实际通过，见 [阶段审查](verification/2026-12-02-task005-review.md)。这不保证之后所有环境都不会发生 ACL 问题。

## 已验证的 Codex 备用入口
```powershell
.\tooling\start-codex.ps1
```

启动脚本先由宿主读取入口和即时现场，再作为初始上下文交给新 Codex 会话，不继承本对话。默认启动普通交互式会话；安装了原生钩子时可能收到重复现场，按最新生成时间核对，不依赖缓存。

可重复执行只读接班验收：
```powershell
.\tooling\start-codex.ps1 -ReadOnlyProbe
```
该模式只要求新会话根据注入快照报告，不调用文件工具；输出保存到被忽略的 .runtime/handoff-injected-*. 不把只读报告模式用于实际修改任务。故障和真实结果见 [验收记录](verification/2026-12-01-handoff.md)。

## Claude Code 与 Cursor
- Claude：CLAUDE.md 导入 AGENTS.md；.claude/settings.json 用 SessionStart 接同一个只读注入程序，覆盖启动、恢复、清空与 compact；Skill 正文由生成器同步。
- Cursor：.cursor/rules/workspace.mdc 为 alwaysApply 的薄入口，与 Claude、Trae 的生成入口共享启动提示；无可用摘要时直接执行只读 context；共享 Skill 已生成。未配置未经验证的 Cursor 生命周期事件。
- 两者本机命令未从 PATH 发现，没有进行真实客户端验收。配置就绪不代表已自动运行。
- 从控制仓库作为工作区入口使用。直接打开相邻业务仓库或 worktree 时，共享入口不会凭目录登记就自动传播，需要明确提供控制仓库路径。

## Trae
- 项目规则：.trae/rules/workspace.md，设置 alwaysApply: true。按 AGENTS.md 核对本次摘要；没有可用摘要时直接执行已授权的只读 context，不重复索要许可；失败则按入口回退，未知字段不写成“无”。按 INDEX.md 加载任务与记忆，待命时不自行开工。
- 项目 Skill：.trae/skills/workspace-handoff/SKILL.md，由同一唯一正文生成，交接或收尾时使用。规则和 Skill 均纳入同步、工作区检查及暂存区提交检查。
- 使用方法：在 Trae 中打开本控制仓库，确认项目规则显示“始终生效”，且项目技能中可见 workspace-handoff；正常验收要求模型按工作区启动流程报告来源、生成时间、当前任务、未关闭任务及保留 worktree，允许只读命令。只有单独验证自动注入时才禁止工具；缺失摘要时应报告未知。
- 本次只完成规则生成与工具检查，完整 Trae 客户端加载/行为仍归 TASK-007。用户曾报告 Trae 未收到自动摘要并询问读取许可；这是启动语义待修正的证据，不等于加载或执行通过。常驻规则不是 SessionStart 或 compact 钩子，不宣称摘要由客户端自动注入；新会话和恢复时按统一流程取得新鲜现场，不复用旧快照。
- 直接打开其他业务仓库或 worktree 时，这些项目文件不会自动传播；明确提供控制仓库路径，不改外部或全局配置。

## 本控制仓库提交前检查
```powershell
node tooling/setup.mjs --install-git-hook
```

同步生成文件并设置本控制仓库的 core.hooksPath=tooling/git-hooks；遇到已有不同 hooksPath 会拒绝覆盖。pre-commit 同时检查工作目录与暂存区中的正文和适配，避免“生成了但忘了暂存”造成错误提交；也检查暂存差异。适配漂移会阻止提交，不自动生成、暂存或修复文件。业务仓库钩子及全局 Git 配置均不改。

默认提交前检查不做业务测试，也不把现场 warning 当作可自动清理的错误。现场一致性用 diagnose 单独检查，error 非零，warning 只报告。

## 公开来源
以下为本轮核对的官方页面，不是项目决策来源：
- Codex 钩子事件、JSON 契约及信任：https://learn.chatgpt.com/docs/hooks
- Codex 项目层与 hooks 配置：https://developers.openai.com/codex/config-advanced/
- Codex 项目 Skill 发现：https://developers.openai.com/codex/skills/
- Claude Code 钩子：https://code.claude.com/docs/en/hooks
- Cursor 项目规则：https://cursor.com/docs/context/rules
- Trae 项目规则：https://docs.trae.ai/ide/rules
- Trae 项目技能：https://docs.trae.ai/ide/skills
- Agent Skills 格式与命名规范：https://agentskills.io/specification

工具行为以安装版本和实际客户端验收为准，升级后复核这些入口。
