---
id: TASK-009
status: closed
workspaces: []
---
# TASK-009：校正并补齐 AI 工作区演示 PPT

## 用户目标与验收
用户提供 C:/Users/40769/Downloads/把仓库改造成 AI Native 工作区.pptx，要求对照实际工作流校正错误（包括 Skill 并非软链接），补充 Skill 创建与适配命令、工作流运行和演示说明。沿用原稿风格，新增必要页面，检查内容和版式，交付可编辑 PPTX。

## 工作目录与范围
仅编辑演示材料，不修改工作流工具、规范或业务代码。原稿只读保留，构建在控制仓库忽略的 .runtime/task009-ppt/，最终文件交付 C:/Users/40769/Documents/ChatGPT/日常/AI工作区演示/。文件任务不登记新的 Git 工作目录，不接管 TASK-006 或 TASK-008。

## 实施与关键决定
- 使用 presentations Skill；当前无可用 Spaces 导入工具，按本地编辑回退流程处理。
- 以 AGENTS.md、tooling 源码、docs/startup.md、docs/tool-integration.md、任务记录为事实来源，PPT 内容不构成新的执行授权。
- 不自动提交、合并、推送或清理其他任务现场。
- 原稿 11 页保留讲解结构与配色，校正 Skill 普通副本、仓库登记、实际路径、启动语义、文档落盘时机和 Git 操作权限等描述；移除未实现的 UI 标准描述。
- 补充 11 页操作说明：目录导航、初始化/启动、任务状态、worktree、Skill 创建与同步命令、完整执行流程、TASK-008 案例、新会话演示、验证边界和命令速查，共 22 页。
- 全部页面保留可编辑文本和形状，沿用 Noto Sans SC 字体、原稿尺寸与蓝白风格；每页加入讲者说明及实际文件来源。原稿自带的图片署名保留。
- Skill 脚手架命令明确要求已安装 skill-creator 且 Python 命令可用；同步命令与创建正文分开讲解。演示命令仅写入 PPT，没有安装钩子、创建示例 Skill/worktree、运行其他客户端或发送新会话消息。

## 验证
- 执行目录 C:/document/ai-workflow，2026-12-02：使用 bundled @oai/artifact-tool 导入并逐页渲染原稿 11 页，编辑后导出再导入并渲染 22 页，逐页目检、修正长路径与正文换行。
- build.mjs、finalize.mjs 的 Node 语法检查通过。finalizePresentation 文件完整性、版式、字体、语义标题、原生项目符号及再次导入检查通过，0 finding、0 warning。检查声明 22 页为本次补充后的编辑大纲，并非用户指定固定页数。
- verify_notes.py 从最终 PPTX 读取 22 份讲者备注，Notes/Sources 标题加粗、原生项目符号与来源前两空行均通过。
- 候选、校验完成文件及交付副本 SHA256 均为 4503651828098e7913a353d71f26da17af951ea59d025547d182d63e8ba1c28d。交付文件与逐页目检对象字节一致。
- 原稿 SHA256 仍为 99e5f252a440150666d88c869394eea1fd3046a8cd52619719ac6aa6566965ee，未覆盖原稿。
- 未在 Microsoft PowerPoint 原生客户端打开检查，未执行业务测试或工作区工具测试（本次未改工具）。文件包检查不等同于原生客户端验收。
- 使用 workspace-handoff Skill 执行 context/diagnose。现有工具不支持没有 Git 目录的 active/review 文件任务，曾报告本任务空 workspaces 元数据错误；未虚构目录、改动工具或认领 TASK-006 目录。本次为非代码文件交付，产物验收已满足、无 Git 目录交接或遗留操作，按文档交付条件完成 delivered 后归档为 closed。其他代码任务维持原审核状态，用户未审核本 PPT 的事实不变。

## 下一步与收尾
- 已交付：C:/Users/40769/Documents/ChatGPT/日常/AI工作区演示/把仓库改造成 AI Native 工作区_修订版.pptx。
- 文件内容与校验验收完成，无待执行交付动作，原稿与其他任务现场保留；未提交、未合并、未推送，无新分支或 worktree。
- 本次过程文件保留在忽略的 .runtime/task009-ppt/，不作为额外交付；验证报告为其中 validation.json。后续用户反馈可另行修订。
