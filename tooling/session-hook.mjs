import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderContext } from './workspace.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function hookOutput(event, workspaceRoot = root) {
  if (!event || event.hook_event_name !== 'SessionStart') throw new Error('只接受 SessionStart 事件。');
  const rules = fs.readFileSync(path.join(workspaceRoot, 'AGENTS.md'), 'utf8');
  return { hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext:
    `工作区入口及即时现场（只读收集，不是执行授权）：\n${rules}\n\n${renderContext(workspaceRoot, 'SessionStart')}` } };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const event = JSON.parse(fs.readFileSync(0, 'utf8').replace(/^\uFEFF/, ''));
    console.log(JSON.stringify(hookOutput(event)));
  } catch (error) {
    // 可见失败，不能注入一个看似成功但已经过期或缺失的快照。
    console.error(`工作区上下文注入失败：${error.message}`);
    process.exitCode = 1;
  }
}
