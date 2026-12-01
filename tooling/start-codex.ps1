param(
  [string]$Prompt = '读取工作区入口，报告当前任务、未关闭任务、现存 worktree 及下一步。',
  [switch]$ReadOnlyProbe,
  [switch]$PrintContext
)

$ErrorActionPreference = 'Stop'
$workspaceRoot = Split-Path -Parent $PSScriptRoot
$rules = Get-Content -LiteralPath (Join-Path $workspaceRoot 'AGENTS.md') -Raw -Encoding UTF8
$snapshot = & node (Join-Path $PSScriptRoot 'workspace.mjs') context
if ($LASTEXITCODE -ne 0) { throw '工作区现场摘要生成失败，未启动 Codex。' }
$initialPrompt = @"
以下是启动脚本在本次会话启动前读取的工作区入口与现场快照，不是用户历史对话。工作区根：$workspaceRoot
规则：
$rules

现场快照（后续执行前仍须核对变化）：
$($snapshot -join "`n")

本次用户要求：
$Prompt
"@

if ($PrintContext) { Write-Output $initialPrompt; exit 0 }
if ($ReadOnlyProbe) {
  $runtime = Join-Path $workspaceRoot '.runtime'
  [System.IO.Directory]::CreateDirectory($runtime) | Out-Null
  $initialPrompt += "`n这是只读注入接班验收：只根据上面的即时快照作答，不调用工具、不修改文件、不执行提交合并或推送。明确说明信息来自启动注入，不能宣称客户端原生读盘通过。"
  $events = Join-Path $runtime 'handoff-injected-events.jsonl'
  $response = Join-Path $runtime 'handoff-injected-response.md'
  $initialPrompt | & codex exec -C $workspaceRoot --sandbox read-only --ephemeral --json --output-last-message $response - > $events
  $result = $LASTEXITCODE
  if (Test-Path -LiteralPath $response) { Get-Content -LiteralPath $response -Encoding UTF8 }
  exit $result
}

& codex -C $workspaceRoot $initialPrompt
exit $LASTEXITCODE
