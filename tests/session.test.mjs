import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { hookOutput } from '../tooling/session-hook.mjs';
import { syncAdapters } from '../tooling/sync-adapters.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function fixture(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'workspace-session-test-'));
  fs.cpSync(root, temp, { recursive: true, filter: source =>
    !['.git', '.runtime', 'node_modules', 'worktrees', '.codex', '.claude', '.cursor', '.agents'].includes(path.basename(source)) });
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  fs.writeFileSync(path.join(temp, 'workspace.json'), JSON.stringify({ repositories: [] }));
  fs.writeFileSync(path.join(temp, 'STATUS.md'), '- 当前任务：无（等待用户指定）\n');
  return temp;
}

test('启动、恢复和压缩后都读取当前磁盘状态，不复用旧摘要', t => {
  const temp = fixture(t);
  const first = hookOutput({ hook_event_name: 'SessionStart', source: 'startup' }, temp);
  assert.equal(first.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.match(first.hookSpecificOutput.additionalContext, /当前待命/);
  fs.appendFileSync(path.join(temp, 'STATUS.md'), '\n- 下一步：刚更新的交接点\n');
  for (const source of ['resume', 'compact']) {
    const output = hookOutput({ hook_event_name: 'SessionStart', source }, temp);
    assert.match(output.hookSpecificOutput.additionalContext, /刚更新的交接点/);
  }
  assert.throws(() => hookOutput({ hook_event_name: 'Stop' }, temp), /只接受/);
});

test('生成适配后内容一致，手工修改 Skill 或删除钩子能被发现，check 不修改现场', t => {
  const temp = fixture(t);
  syncAdapters(temp, true);
  assert.deepEqual(syncAdapters(temp), []);
  const skillFile = path.join(temp, '.agents/skills/workspace-handoff/SKILL.md');
  fs.appendFileSync(skillFile, '\n手工漂移\n');
  fs.unlinkSync(path.join(temp, '.codex/hooks.json'));
  assert.ok(syncAdapters(temp).includes('.agents/skills/workspace-handoff/SKILL.md'));
  assert.ok(syncAdapters(temp).includes('.codex/hooks.json'));
  assert.match(fs.readFileSync(skillFile, 'utf8'), /手工漂移/);
  syncAdapters(temp, true);
  assert.deepEqual(syncAdapters(temp), []);
});

test('真实 Git 提交前检查阻止适配漂移，不擅自修复', t => {
  const temp = fixture(t);
  const originalConfig = fs.readFileSync(path.join(root, 'workspace.json'), 'utf8');
  fs.writeFileSync(path.join(temp, 'workspace.json'), originalConfig);
  // 结构检查不要求本机存在业务目录；恢复真实登记以保留历史任务引用。
  const sourceStatus = fs.readFileSync(path.join(root, 'STATUS.md'), 'utf8');
  fs.writeFileSync(path.join(temp, 'STATUS.md'), sourceStatus);
  execFileSync('git', ['init', '-b', 'main', temp], { stdio: 'pipe', windowsHide: true });
  execFileSync('git', ['-C', temp, 'config', '--local', 'core.hooksPath', 'tooling/git-hooks'], { stdio: 'pipe', windowsHide: true });
  syncAdapters(temp, true);
  execFileSync('git', ['-C', temp, 'add', '--', '.'], { stdio: 'pipe', windowsHide: true });
  const run = () => spawnSync('git', ['-C', temp, 'hook', 'run', 'pre-commit'], { encoding: 'utf8', windowsHide: true });
  assert.equal(run().status, 0);
  const generated = path.join(temp, '.agents/skills/workspace-handoff/SKILL.md');
  fs.appendFileSync(generated, '\n未经同步的修改\n');
  const rejected = run();
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stderr + rejected.stdout, /适配不一致/);
  assert.match(fs.readFileSync(generated, 'utf8'), /未经同步的修改/);
  syncAdapters(temp, true);
  fs.appendFileSync(path.join(temp, 'skills/workspace-handoff/SKILL.md'), '\n新的交接说明\n');
  execFileSync('git', ['-C', temp, 'add', '--', 'skills/workspace-handoff/SKILL.md'], { stdio: 'pipe', windowsHide: true });
  // 工作目录已同步，暂存区却只更新了正文；仍必须阻止不一致提交。
  syncAdapters(temp, true);
  assert.deepEqual(syncAdapters(temp), []);
  const stagedRejected = run();
  assert.notEqual(stagedRejected.status, 0);
  assert.match(stagedRejected.stderr + stagedRejected.stdout, /暂存适配不一致/);
});
