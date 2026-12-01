# 工具接入、共享 Skill 与自动注入

验证日期：2026-12-01。本机 Codex CLI 0.166.0，features 显示 hooks 已启用。配置文件存在、格式通过和客户端实际执行是三个不同层次。

## 一份正文，生成各工具入口
- 共享规则：AGENTS.md，导航由 INDEX.md 提供。
- 交接 Skill 唯一正文：skills/workspace-handoff/SKILL.md，版本在文件头 metadata.version。
- 生成器：tooling/sync-adapters.mjs。正文分别生成到 .agents/skills/、.claude/skills/、.cursor/skills/；CLAUDE.md 和 .cursor/rules/workspace.mdc 只承接入口，不复制规范全文。
- 钩子程序：tooling/session-hook.mjs，直接只读收集规则和即时 context，不读取会话 transcript、环境文件或密钥，不更新文档、不提交或清理。

```powershell
node tooling/sync-adapters.mjs --write
node tooling/sync-adapters.mjs --check
```

生成文件不要手工维护。更换工作区路径后重新生成，因为钩子命令和 Cursor 入口使用当前控制仓库的绝对路径。生成器只管理本仓库的明确输出文件，不修改外部项目；已有第三方工具配置需先检查并整合，不应无审核覆盖。

## Codex 原生生命周期入口
.codex/hooks.json 配置 SessionStart，覆盖 startup、resume、clear、compact、fork。按照当前官方契约，SessionStart 的 compact 来源在压缩后重新注入；因此不再叠加一个会重复注入的 PostCompact 配置。

程序接受事件 JSON，从自身文件路径定位控制仓库，输出 hookSpecificOutput.additionalContext，包含 AGENTS.md、当前任务、记忆索引、未关闭任务和 Git 现场。错误返回非零，不注入旧缓存。

**尚需在 Codex 客户端打开 /hooks，审阅并信任该项目钩子。** 项目层还必须处于可信状态。新钩子或内容变更可能需要重新审阅；本工作区不改全局信任、不使用绕过信任或绕过沙箱的启动参数。

已测试程序的启动、恢复和 compact 输入及即时重读行为；这不是实际客户端已触发证明。当前独立会话的读盘工具受 Windows 环境故障影响，原生全流程尚未验收。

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
- Cursor：.cursor/rules/workspace.mdc 为 alwaysApply 的薄入口，引导读取共享规则及执行 context；共享 Skill 已生成。未配置未经验证的 Cursor 生命周期事件。
- 两者本机命令未从 PATH 发现，没有进行真实客户端验收。配置就绪不代表已自动运行。
- 从控制仓库作为工作区入口使用。直接打开相邻业务仓库或 worktree 时，共享入口不会凭目录登记就自动传播，需要明确提供控制仓库路径。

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

工具行为以安装版本和实际客户端验收为准，升级后复核这些入口。
