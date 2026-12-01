---
id: TASK-NNN
status: planned
workspaces: []
---
# TASK-NNN：任务标题

## 状态
任务文件头是状态及工作目录登记的唯一维护源，正文只写状态原因与交接细节。
状态及转换条件见 docs/workflow.md。先 planned，执行时 active，验证后 review；审核接受后 delivered，收尾明确才 closed。暂停用 paused，外部条件阻断用 blocked。

## 用户目标与验收
记录用户授权的目标、明确范围及可检查的完成条件。

## 仓库、分支与工作目录
在文件头 workspaces 中登记 JSON 数组，每个目录一条，例如：

```json
[{"repository":"project-id","path":"C:/path/to/project","mode":"inplace","branch":"main","baseRef":"HEAD","baseCommit":"完整基础提交"}]
```

mode 为 inplace（原目录）或 worktree（隔离目录）。path 可相对控制仓库；branch 为真实分支，detached HEAD 明确登记。新建且无提交的仓库 baseCommit 可为 null，正文注明原因。planned 阶段允许空数组，实际执行前补齐。不要抄录凭证或整份 Git diff。

## 实施与关键决定
记录完成情况，长期决定用链接引用，不重复维护正文。

## 验证
命令、执行目录、结果、对应提交或未提交状态，以及未验证范围。

## 阻塞和下一步
暂停也要更新；当前执行结束后从 STATUS.md 的“当前任务”移除，但未关闭任务继续由 context 列出。保留本文件供追溯。

## 收尾
实际提交、审核、合并、推送状态；目录和分支保留还是清理、未提交改动归属。仅按用户指令执行，不要求任务结束就强制删除 worktree。

关闭且登记目录时，在文件头增加单行 JSON，例如：
```text
closeout: {"disposition":"retained","reason":"任务已交付，明确保留干净目录和分支供追溯，无剩余动作","pendingActions":false}
```
只有已实际移除目录才使用 removed。仍有待执行动作时不关闭。
