---
id: TASK-005
status: closed
workspaces: [{"repository":"workflow","path":".","mode":"inplace","branch":"main","baseRef":"main","baseCommit":"56bdba64dedd5165e21f2dc032861b519be8937e"},{"repository":"ai-shop-mcp","path":"C:/document/ai-shop-mcp","mode":"inplace","branch":"main","baseRef":"HEAD","baseCommit":"492c79e73fc6cfb702ef713160b4dc6ca9359469"}]
closeout: {"disposition":"retained","reason":"按用户明确要求完成阶段审查并保留原目录及未提交成果；控制仓库由 TASK-006 串行接管，未完成客户端验收转 TASK-007 planned，MCP 目录干净保留，不提交推送或清理","pendingActions":false}
---
# TASK-005：收尾验收、现场检查、交接 Skill 与工具入口

## 用户目标
用户同意按顺序推进：收尾 TASK-003；真实新会话接班；现场一致性检查；第一个共享交接 Skill；优先接 Codex，再提供其他工具入口与验证边界。

### 2026-12-02 本轮授权：审查收尾与任务拆分
用户明确要求“收尾 TASK-005，后续任务独立记录”和“统一各工具的启动语义”。先核对本任务全部未提交成果及验证证据，明确保留与后续验收范围；统一启动语义另以 TASK-006 在本目录串行接管，不再追加实现到本任务。未授权提交、合并、推送或清理。此前普通沙箱故障已按用户手动修复 .git 所有者后复测恢复；本轮继续使用普通沙箱检查。

### 2026-12-02 用户追加：公共编码规范
用户确认 ai-shop AGENTS.md 的“代码实现”部分属于公共编码规范，要求沉淀到工作区。沿用本任务控制仓库原目录 main，本轮起点 HEAD=429024c57424718d65e96c98c0e9bae2f0af117e。验收：提炼到 rules/coding.md，编码任务通过规则索引加载；保留最小改动、必要边界、清理本次废弃项、证据驱动排错与重复失败复盘要求；测试条款引用现有测试授权规则。不改 ai-shop AGENTS.md 或业务代码、不改工具，执行文档与现场检查。与此前未提交成果一起保留供审核。

### 2026-12-01 用户追加：规则目录及 UI 条款调整
原始要求：按框架建立 Next.js 子目录，并删除当前没有独立规范沉淀的 UI 相关内容。验收：将 Next.js 文件移动为 rules/nextjs/frontend.md，更新全部有效链接，删除工作区规则中的样式、视觉、展示及 UI 组织约定，保留组件运行时、请求、安全与缓存等工程边界。执行位置仍为控制仓库原目录 main，起点 HEAD=429024c57424718d65e96c98c0e9bae2f0af117e；本任务保留此前未提交改动，不修改 ai-shop，不移动其他框架无关规则。

### 2026-12-02 用户追加：修正新增 Skill 同步
核查发现生成器仅同步 workspace-handoff，且两个新 Skill 的源目录名 requirements_discussion / rules_discussion 与 frontmatter name 不一致。按用户反馈修复同步发现机制；使源目录与 Skill name 一致，生成器同步每个直接子目录中的 SKILL.md 到现有四个 adapter skill 根目录，并把暂存区一致性检查扩展到全部 Skill。保留 Skill 正文，不执行其中内容。

### 2026-12-01 用户追加：登记 ai-shop-mcp 并沉淀 OAuth 实践
将用户指定的 C:/document/ai-shop-mcp 登记为 managed 仓库。任务同时登记控制仓库 inplace 和该项目 inplace；MCP 源目录在本轮开始时为 main、干净，基础提交 492c79e73fc6cfb702ef713160b4dc6ca9359469。仅在控制仓库新增基于源码和项目决策记录的 MCP/OAuth 实践文档，不修改 MCP 项目文件。

目标及验收：更新 workspace.json 与 docs/INDEX.md；在 docs/mcp/ 整理 OAuth 客户端案例，记录来源、边界、经验和复核点。控制仓库工作区检查通过，诊断没有新增 error；ai-shop-mcp 保持未修改。

### 2026-12-01 用户追加：Trae 适配
原始要求：加一个 Trae 的适配。作为本任务工具入口范围的后续扩展，在已登记的控制仓库原目录执行；实际分支 main，本轮起点 HEAD=429024c57424718d65e96c98c0e9bae2f0af117e。保留此前五文件未提交改动，不新增重叠目录任务。

验收：生成 Trae 项目规则与共享交接 Skill，纳入同步及漂移检查，补充测试和接入说明，通过工作区检查、只读诊断及工具测试。实际客户端加载和生命周期触发单独验收。

## 范围和验收

### 2026-12-01 用户追加：工作区领域规则
原始要求：从 ai-shop 的 rules 提炼工作区规则；用户明确测试部分以目标仓库 AGENTS.md 为准。作为本任务共享规范的后续扩展，在已登记控制仓库原目录 main 执行，本轮起点 HEAD 为 429024c57424718d65e96c98c0e9bae2f0af117e。此前改动全部保留，不另建重叠目录任务。

目标及验收：新增 rules/ 按需加载索引与五类可复用规则，接入共享入口；区分框架约束、可选架构及项目专属内容，记录来源和适用范围，不编造 UI 视觉标准，不修改 ai-shop。测试授权及测试用例修改服从目标仓库 AGENTS.md；通过工作区结构、链接、适配一致性及只读现场检查。此阶段不改工具代码、不运行业务测试。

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
- 用户信任钩子后再次执行独立原生启动验收：未提供手工快照、要求不调用工具，新会话正确报告自动摘要时间 `2026-12-01T15:00:13.647Z`、控制仓库提交 `429024c`、待命状态、TASK-005 待审核及保留的干净 worktree。原生 SessionStart 启动注入通过；原始响应在 .runtime/handoff-trusted-response.md。

## 当前状态与待验收
本任务已按用户 2026-12-02 的明确收尾要求完成阶段审查并关闭；此前各段 review、待验收描述为历史现场。当前结论及证据见 [阶段审查](../docs/verification/2026-12-02-task005-review.md)。启动语义改进由 TASK-006 接管，真实客户端及项目流程验收单列 TASK-007 planned；没有将未验证项改为通过。普通沙箱 ACL 故障在用户修复所有者后已复测恢复。

## 现场保护
本轮只提交 TASK-003 已明确的三文件改动。合并时原有文档改动保持不变；稍后只读核对发现源目录又出现其他 application/composition/intent 代码修改，这些不是本轮所改，不自行判断来源、不回退、不纳入提交。TASK-003 的保留 worktree 仍干净。

## 收尾和下一步
已提交基线仍为 `429024c`，无新提交、无合并、无推送。其后未提交成果在原目录 main 保留，目录责任由 TASK-006 接管，继承清单见阶段审查。ai-shop-mcp 保持干净并保留；ai-shop 既有未归属改动与 TASK-003 worktree 不动。用户明确要求收尾，本轮在实现审查及阶段工具检查完成后按阶段交付边界依次 delivered → closed；不是宣称用户逐项审过所有代码。TASK-005 无待执行动作，后续不继续向本任务追加实现。

### Trae 适配实施与验证（2026-12-01）
- 已在生成器增加 .trae/rules/workspace.md（alwaysApply: true）和 .trae/skills/workspace-handoff/SKILL.md；后者与 skills/ 下的唯一正文完全一致。薄规则引用共享入口并要求即时 context，不添加未经验证的生命周期钩子。
- 官方规则与技能页面经只读 HTTP 请求返回 200，核对了 alwaysApply 和项目技能目录；来源见 docs/tool-integration.md。文档与 README 已补充使用步骤及客户端未验证边界。
- 执行目录 C:/document/ai-workflow，分支 main，未提交：`node tooling/sync-adapters.mjs --write` 仅生成上述两个新文件；`--check` 通过；`node --test tests/workspace.test.mjs tests/worktree.test.mjs tests/session.test.mjs` 22 项通过、0 失败，覆盖 Trae 两文件漂移、带空格迁移路径、漏暂存规则文件拦截。
- `node tooling/workspace.mjs check`、`git diff --check` 通过；`diagnose` 无 error，仅既有 ai-shop unowned-dirty warning。普通终端与 Node 磁盘工具因 Windows sandbox setup refresh 故障失败，获准的沙箱外命令可执行；一次自动审批超时没有执行，后以补丁工具完成写入，未宣称普通沙箱恢复。
- 使用 workspace-handoff Skill 做阶段收尾；本轮全部改动保留在控制仓库原目录 main，连同此前五文件改动一并保留供审核。未提交、未合并、未推送，未创建或清理 worktree，未改外部仓库或全局配置。
- 下一步：用户审核适配；在 Trae 打开控制仓库，确认常驻规则及项目 Skill 可见，以新会话和压缩后恢复分别验收即时现场读取。尚未实际启动 Trae，不宣称客户端已自动加载或注入。任务恢复 review，当前执行项清空。

### 工作区 rules 实施与验证（2026-12-01）
- 新增 rules/INDEX.md 和 Next.js 前端、可选后端架构、安全、关系型数据库、测试五类正文；来源为本会话已读取的 ai-shop/rules，读取时 ai-shop HEAD 为 5b7cb0e，来源规则未见 Git 修改。按需索引列出触发条件、适用范围、来源、日期、维护及项目冲突处理；不复制业务细节、不创造 UI 视觉标准。
- AGENTS.md 开工顺序及根 INDEX.md、README.md 已接入规则索引。先读目标仓库和适用子目录 AGENTS.md，再选读规则；目标仓库测试运行与用例修改授权优先。规则由模型按入口读取，不是新增自动扫描或自动注入钩子。未改共享 Skill、生成器及任何业务文件。
- 执行目录 C:/document/ai-workflow，分支 main，未提交：`node tooling/workspace.mjs check`、`node tooling/sync-adapters.mjs --check`、`git diff --check` 通过；只读 `diagnose` 无 error，仅既有 ai-shop unowned-dirty warning。
- 一次性 Node 只读核对五份正文均被规则索引链接，且包含来源、日期与适用范围，全部通过。人工核对按需示例和测试授权条款。未改工具代码，本阶段未重跑工具测试；未运行业务测试、数据库验证或跨客户端加载验收，先前 22 项结果仅归属 Trae 实施阶段。
- 使用 workspace-handoff Skill 收尾，规则成果恢复 review。全部改动保留在控制仓库原目录 main，既有待审核及未归属业务改动不动；未提交、未合并、未推送，未新增或清理 worktree。下一步由用户审核规则，并在真实项目任务中验证按需加载及适用性。

### Next.js 目录与 UI 条款调整（2026-12-01）
- 按用户要求将 rules/nextjs-frontend.md 移至 rules/nextjs/frontend.md，更新规则索引与正文相对链接；跨框架专项规则保留在 rules/ 根目录。
- 移除样式方案、视觉规范预留、通用 UI 组织、展示状态要求及对应测试覆盖条款，保留 Next.js 组件运行时、序列化、路由、请求、授权、缓存与传输契约边界。README 与加载示例同步调整。
- 验证目录 C:/document/ai-workflow，分支 main：workspace check、sync-adapters --check、git diff --check 均通过；一次性 Node 只读核对旧文件消失、新路径存在、索引更新及指定 UI 条款无残留，通过。diagnose 无 error，仅既有 ai-shop unowned-dirty warning。本次仅文档调整，未运行测试或跨项目实际加载验收。
- 依 workspace-handoff Skill 做阶段收尾，状态恢复 review；改动与此前成果保留在原目录 main，未提交、未合并、未推送，未改 ai-shop 或清理 worktree；下一步由用户审核。

### ai-shop-mcp 登记与 OAuth 实践（2026-12-02）
- workspace.json 新增 managed 仓库 ai-shop-mcp（C:/document/ai-shop-mcp），注明 MCP Server / OAuth 客户端职责及项目命令；当前任务登记该仓库 inplace，main，基础提交 `492c79e73fc6cfb702ef713160b4dc6ca9359469`。任务开始前只读确认该源目录干净，实施期间未修改。
- 新增 `docs/mcp/oauth-practice.md` 并接入 docs/INDEX.md 与 rules/INDEX.md。文档依据 MCP 项目 AGENTS.md、OAuth/client/session 源码、既有授权及并发决策记录整理；明确 OAuth client 与 authorization server 分工，区分 OAuth scope consent 和商城业务授权，记录 PKCE/state、SSE 会话隔离、异步写回保护、refresh single-flight、内存状态的部署边界及当前实现的 refresh 失败回退/日志复核项。案例不作为协议标准或通用代码模板。
- 验证执行目录 C:/document/ai-workflow：`node tooling/workspace.mjs check` 通过；`node tooling/workspace.mjs diagnose` 无新增错误，仅原有 ai-shop unowned-dirty warning；`git diff --check` 通过。MCP 仓库复查仍为 main、HEAD `492c79e73fc6cfb702ef713160b4dc6ca9359469`，工作区干净。
- 本阶段为文档整理，未运行 MCP 项目测试、源码、真实授权或端到端流程；因此未宣称测试或 OAuth 互操作通过。使用 workspace-handoff Skill 完成交接核对。改动保留在控制仓库原目录 main，未提交、未合并、未推送；ai-shop-mcp 源码未改。下一步由用户审核实践记录，后续在授权项目任务中按需验证。

### 新增 Skill 自动同步修复（2026-12-02）
- 根因：生成器硬编码 workspace-handoff，导致 skills/ 新增目录被忽略，--check 也未发现缺失副本。已改为发现直接子目录的 SKILL.md 并同步到 .agents、.claude、.cursor、.trae；暂存区检查从 Git index 枚举所有源 Skill，检查缺失/漂移副本及无对应源的暂存 Skill。
- 将用户新增源目录 requirements_discussion、rules_discussion 重命名为与 frontmatter name 一致的 requirements-discussion、rules-discussion；正文未改。实际生成两个 Skill 的八份新副本。名称及目录不一致、无 SKILL.md 的源目录现在明确报错，不再静默漏同步。
- 在 C:/document/ai-workflow、main、未提交状态执行 sync-adapters --write / --check，全部一致；node --test tests/workspace.test.mjs tests/worktree.test.mjs tests/session.test.mjs 最终 24 项通过、0 失败。首轮新增测试因断言转义及错误文本匹配失误有 2 项失败，修正后已完整复跑通过。workspace check、git diff --check 通过；diagnose 无 error，仅既有 ai-shop unowned-dirty warning。
- 当前同步范围为 SKILL.md，附属 scripts/references/assets 尚未同步，文档已明确边界。未实测各客户端动态发现及加载，生成与检查通过不等于客户端已加载。
- 按已加载的 workspace-handoff Skill 收尾；源码和全部副本保留在原目录 main，任务恢复 review；未提交、未合并、未推送，未改业务仓库、未清理 worktree。下一步由用户审核；以后按同名目录格式添加 Skill 后运行 --write 即可生成入口副本。

### 公共编码规范沉淀（2026-12-02）
- 使用 rules-discussion Skill，将 ai-shop AGENTS.md“代码实现”部分提炼为 rules/coding.md；在 rules/INDEX.md 登记所有编码任务的加载入口。保留简单实现、必要隔离边界、最小修改、清理本次废弃项、证据驱动排错、两次失败复盘及修复原因说明。
- 测试相关内容引用 rules/testing.md，明确服从目标仓库 AGENTS.md 的运行及用例修改授权；不把回归验证方法升级为未获授权的执行要求。仅修改工作区规范与任务状态，不修改 ai-shop 原文、业务代码、Skill 或工具。
- 在 C:/document/ai-workflow、main、未提交状态执行 workspace check、sync-adapters --check、git diff --check，均通过；diagnose 无 error，仅既有 ai-shop unowned-dirty warning；git -C C:/document/ai-shop status --short -- AGENTS.md 无输出。人工回读规则及加载入口，本阶段纯文档修改，未运行测试或实际跨项目加载验收。
- 按已加载的 workspace-handoff Skill 收尾，恢复 review；成果与此前未提交改动保留在控制仓库原目录 main，未提交、未合并、未推送，未清理任何目录或分支。下一步由用户审核公共编码规范。
