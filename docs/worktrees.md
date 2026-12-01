# 相邻仓库与可选 worktree

## 默认：登记原仓库
在 workspace.json 的 repositories 新增用户指定的代码仓库，例如：
```json
{
  "id": "project-id",
  "path": "C:/path/to/project",
  "status": "managed",
  "role": "该项目的长期职责",
  "commands": {}
}
```
保持项目原路径，串行任务可直接执行；先检查目标仓库 AGENTS.md、分支和已有改动。任务文件登记 mode: inplace，path 为原目录。是否创建新分支由项目约定和任务决定，不自动切换分支。

## 按需：创建隔离工作目录
需要并行、保留现场、隔离分支或用户明确要求时再创建：
```powershell
node tooling/worktree.mjs list
node tooling/worktree.mjs add project-id task-name HEAD
```
HEAD 仅为示例，代表源目录当前提交；基础 ref 必须明确，工具解析后固定到具体提交。不自动 fetch、提交或带入源目录未提交内容。没有初始提交时，先完成用户认可的初始提交。

```text
控制仓库/
  AGENTS.md
  tasks/
  worktrees/                 # 本控制仓库忽略
    project-id/
      task-name/             # 分支 codex/task-name
任意位置的业务源仓库/          # 保持原位置与现场
```
工具输出完整基础提交、分支及绝对路径。登记到任务文件头 workspaces，mode 为 worktree。路径或分支冲突时停止并保留现场，不强制覆盖。

## 执行与上下文
- 会话先读控制仓库入口和任务，再在任务登记目录执行。直接打开业务目录时显式提供控制仓库入口，不能假定共享规范自动跨 Git 边界加载。
- 原业务仓库的规范继续适用，不覆盖其 AGENTS.md。本阶段不向业务目录注入生成文件。
- 新 worktree 检出完整受 Git 管理的项目文件，共享 Git 历史；依赖及被忽略的环境文件需按项目说明准备，不把凭证放入交接记录。
- worktree 不隔离端口、数据库、缓存或外部服务；运行环境由任务安排。
- 跨仓库任务可混合 inplace 与 worktree，每个执行目录分别登记。
- context 显示未关闭任务、目录责任、分支、未提交改动及未归属目录；它只报告，不自动接管或修改。

## 交付与清理
任务从 review（待审核）到 delivered（已交付），收尾明确才 closed（已关闭）；详见 [工作流程](workflow.md)。即使代码验证通过，也不能把待审核改动写成已经关闭。

按用户指令执行提交、合并、推送。目录可保留；保留理由、分支去向和剩余动作写在任务中。用户要求移除时先确认无待保留改动，再从业务源仓库通过 Git worktree remove 管理指定目录，不用递归文件删除代替 Git 管理，不用 force 掩盖脏工作区。移除目录不会自动删除分支，分支清理由用户决定。

工具测试只在临时 Git 仓库创建并清理工作目录。实际接入情况以 workspace.json、任务文件及 Git 即时输出为准。
