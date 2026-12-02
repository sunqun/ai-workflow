# MCP OAuth 授权实践：ai-shop-mcp 客户端案例

## 目的与适用范围

整理日期：2026-12-02。

这是一份从已接入项目提取的实现案例，记录 MCP Server 如何作为 OAuth 客户端连接独立商城授权服务，以及 SSE 会话如何隔离用户凭证。它不是 OAuth/MCP 标准规范、安全审计结论或可直接复制的通用实现；项目规则与当前协议契约优先。通用安全边界见 [rules/security.md](../../rules/security.md)，按需加载入口见 [规则索引](../../rules/INDEX.md)。

## 来源与核验范围

- 来源仓库：ai-shop-mcp，路径见根目录 [workspace.json](../../workspace.json)，读取时分支 `main`，HEAD `492c79e73fc6cfb702ef713160b4dc6ca9359469`，工作区干净。
- 项目约束：`C:/document/ai-shop-mcp/AGENTS.md`；实现：`C:/document/ai-shop-mcp/src/config.ts`、`src/oauth-client.ts`、`src/tools/shop-login.ts`、`src/server.ts`、`src/user-config.ts`、`src/request-context.ts`、`src/tools/context.ts`、`src/shop-service.ts`；已有决策：`C:/document/ai-shop-mcp/memory/decision/decision_authorization.md`、`memory/decision/decision_oauth-session-lifecycle.md`；并发与断线用例：`C:/document/ai-shop-mcp/tests/auth-lifecycle.test.cjs`。
- 本文根据上述文件在该提交的只读审阅整理。没有运行源码、测试或真实授权流程，因此不宣称此提交测试通过或当前授权服务器端到端兼容。ai-shop 的服务端授权实现及项目规则是独立边界；本文描述 MCP 客户端侧，不代替阅读商城的 `AGENTS.md` 与授权实现。

## 组件职责

ai-shop-mcp 是 OAuth 客户端，不是授权服务器。它将商城 HTTP API 封装为 MCP 工具，携带用户授权后的 Bearer access token 调用 API；OAuth 用户认证、consent、scope 授予、token 签发与撤销由商城服务端负责。

要分清两类同意：用户给 OAuth 客户端的 API scope 授权，和用户在商城界面单独开启的 AI 自助下单业务授权。OAuth consent 不自动代替业务同意；工具不能通过授权流程替用户打开业务权限。MCP 侧也不复制价格、库存、资格或订单状态规则。

## 已观察到的客户端流程

1. **启动配置**：启动时验证 client ID、client secret 和 redirect URI；缺少实例凭证或回调地址不合规时 fail-closed。本地 HTTP 仅放行 localhost/127.0.0.1，其他回调要求 HTTPS。实例凭证从环境变量读取，不应写入交接文档或客户端输出。
2. **每条 SSE 会话独立登录**：SSE 建立时生成 MCP session ID 并创建 token 状态。`shop_login` 为该会话生成随机 state 与 code verifier，通过 S256 challenge 构造授权链接；state 在服务端短期记录并绑定到发起登录的 session。
3. **回调与换码**：授权服务器把 authorization code 与 state 带回回调；客户端按 state 找到待授权记录并消费它，再使用 client 认证、原 redirect URI 和对应 verifier 将 code 换取 token。完成写回前再次检查目标会话仍存活、授权版本仍有效、请求未过期；成功后使该次授权不能重复完成。
4. **访问 API**：MCP 请求处理时通过 `AsyncLocalStorage` 透传 session ID；token 按会话取用，商城 API 请求用 `Authorization: Bearer …`。服务端是资源授权和业务规则的最终权威。
5. **断线与临时状态清理**：SSE 断开会清理该会话的 token 与待授权状态。授权请求有 10 分钟 TTL；过期记录按分钟清扫。每个会话仅保留最新待授权请求，旧链接不能覆盖新授权。
6. **刷新并发控制**：有效期不足 60 秒时尝试 refresh。刷新 single-flight 至少按管理器、session ID 和原 token 对象版本隔离；刷新结束前重新验证 session 与 token 版本，避免旧请求覆盖换账号后的新凭证。token 仅保存在进程内存，进程重启后需要重新授权，也不支持无额外共享机制的多实例会话迁移。

## 可复用的设计观察

- OAuth 凭证属于明确的用户／客户端会话上下文，不能存在跨用户的全局 token 槽。
- 异步授权码交换和 refresh 都可能在会话关闭或账号切换后才返回；在**结果写回之前**检查会话和授权版本，比只在请求开始时验证更能防止陈旧结果污染状态。
- 对旋转 refresh token，并发刷新可能消费同一旧凭证；并发协调必须隔离到正确的会话和 token 版本，不能只用一个进程级布尔锁。
- state 用于关联与防止混淆授权响应，PKCE verifier/challenge 用于授权码绑定；二者职责不同。具体 OAuth/MCP 客户端发现机制和必选参数须按部署使用的标准版本核对，不能从这个自定义商城客户端案例推导通用 MCP 授权协议。
- 临时授权状态、过期、重放、重连和 account switch 应有可控回收与拒绝行为；MCP session 生命周期与用户 OAuth token 生命周期要显式定义，不能默认相等。
- 区分授权服务器返回的 OAuth 协议错误、资源 API 的业务错误与 MCP 工具结果，避免把一个层面的错误契约误套到另一层。

## 本实现的边界与复核点

- **进程内状态的部署边界**：token、pending state 与 session map 都是内存状态。单进程重启会要求重新连接与授权；集群路由到不同实例时也需要粘性会话或共享会话存储等明确方案，当前内存 map 本身不提供跨实例能力。
- **refresh 失败的回退**：当前 `getValidAccessToken()` 在 refresh 抛错时，如果会话和授权版本没变化，会返回先前的 access token。它可能让下一次 API 请求再收到认证失败；不应将“refresh 失败继续用旧 token”泛化为最佳实践。设计通用错误行为前，应区分网络暂时失败、refresh token 失效／轮换重放及资源端拒绝，并核对商城契约。
- **可观测性**：当前 token 更新日志含 session ID。部署前按实际日志可见范围和 session ID 敏感级别评估，避免使用能关联用户会话的标识作为无界、长期的明文日志字段。
- **客户端身份不能代替资源权限**：实例级 client secret 用于客户端认证；用户 access token 代表其授权上下文；商城仍要分别验证 token、scope 和目标资源所有权。MCP 工具不得因客户端认证成功而推断用户有权访问任意对象。
- **生命周期不是撤销保证**：本项目断线清除的是本地内存副本，不等于撤销授权服务器上的 refresh/access token；远端撤销须调用授权服务器提供的协议端点并核验其结果。
- 回调失败信息、敏感 URL 查询参数、日志脱敏、状态过期边界、并发重复回调、token 失效恢复和真实部署的 TLS/代理行为仍应依目标授权服务、协议版本及部署环境逐项审查。

## 验收建议

按目标 MCP/OAuth 契约和项目授权执行：分别检查有效与无效/过期 state、PKCE 不匹配、redirect URI 精确一致性、回调重复、用户拒绝、会话断开后的晚到回调、会话间 token 隔离、refresh 并发与账号切换、失效凭证的拒绝路径、scope 与资源归属，以及日志与错误响应是否泄漏凭证。测试命令、测试用例修改及真实服务调用均遵守项目 `AGENTS.md` 与用户授权；未执行时明确写待验证。

本文只记录案例和复核问题；稳定且跨项目验证过的安全要求才应逐步提炼到共享 rules。不要将 ai-shop-mcp 的 session map、固定 scope、回调路径、环境变量名或错误处理原样复制到新项目。
