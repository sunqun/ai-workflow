import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { hookOutput } from '../tooling/session-hook.mjs';
import { adapterFiles, syncAdapters } from '../tooling/sync-adapters.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function fixture(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'workspace-session-test-'));
  fs.cpSync(root, temp, { recursive: true, filter: source =>
    !['.git', '.runtime', 'node_modules', 'worktrees', '.codex', '.claude', '.cursor', '.trae', '.agents'].includes(path.basename(source)) });
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  fs.writeFileSync(path.join(temp, 'workspace.json'), JSON.stringify({ repositories: [] }));
  fs.writeFileSync(path.join(temp, 'STATUS.md'), '- 当前任务：无（等待用户指定）\n');
  return temp;
}

test('启动、恢复和压缩后都读取当前磁盘状态，不复用旧摘要', t => {
  const temp = fixture(t);
  const first = hookOutput({ hook_event_name: 'SessionStart', source: 'startup' }, temp);
  assert.equal(first.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.match(first.hookSpecificOutput.additionalContext, /来源：SessionStart 钩子即时收集/);
  assert.doesNotMatch(first.hookSpecificOutput.additionalContext, /并非已安装的自动注入钩子/);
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

test('三个生成入口共享摘要缺失、只读授权、失败未知与禁用工具的启动语义', t => {
  const temp = fixture(t);
  const files = adapterFiles(temp);
  const entrances = ['CLAUDE.md', '.cursor/rules/workspace.mdc', '.trae/rules/workspace.md'];
  const protocol = entrances.map(file => files[file].split('\n').find(line => line.startsWith('先读取工作区根的 AGENTS.md')));
  assert.ok(protocol[0]);
  assert.ok(protocol.every(line => line === protocol[0]));
  assert.match(protocol[0], /没有可用摘要时，直接执行/);
  assert.match(protocol[0], /已授权的只读启动流程，不重复询问/);
  assert.match(protocol[0], /遵守客户端强制审批/);
  assert.match(protocol[0], /未知\/未读取/);
  assert.match(protocol[0], /用户明确要求不调用工具时不执行命令/);
  assert.match(fs.readFileSync(path.join(temp, 'AGENTS.md'), 'utf8'), /不能写成“无”/);
});

test('现场读取失败不输出缓存摘要，钩子与 CLI 均明确失败', t => {
  const temp = fixture(t);
  const before = hookOutput({ hook_event_name: 'SessionStart', source: 'startup' }, temp);
  assert.match(before.hookSpecificOutput.additionalContext, /当前待命/);
  fs.unlinkSync(path.join(temp, 'STATUS.md'));
  assert.throws(() => hookOutput({ hook_event_name: 'SessionStart', source: 'resume' }, temp), /ENOENT/);
  const failed = spawnSync(process.execPath, [path.join(temp, 'tooling/workspace.mjs'), 'context'], { encoding: 'utf8', windowsHide: true });
  assert.notEqual(failed.status, 0);
  assert.equal(failed.stdout, '');
  assert.match(failed.stderr, /工作区工具失败/);
});

test('自动同步全部 Skill，并验证名称与目录、四种工具副本和暂存副本一致', t => {
  const temp = fixture(t);
  const names = ['workspace-handoff', 'requirements-discussion', 'rules-discussion'];
  const adapterRoots = ['.agents/skills', '.claude/skills', '.cursor/skills', '.trae/skills'];
  syncAdapters(temp, true);
  for (const name of names) {
    const source = fs.readFileSync(path.join(temp, 'skills', name, 'SKILL.md'), 'utf8');
    assert.equal(source.match(/^name: ([a-z0-9-]+)$/m)?.[1], name);
    for (const adapterRoot of adapterRoots) {
      assert.equal(fs.readFileSync(path.join(temp, adapterRoot, name, 'SKILL.md'), 'utf8'), source);
    }
  }
  const generated = path.join(temp, '.trae/skills/rules-discussion/SKILL.md');
  fs.appendFileSync(generated, '\n手工漂移\n');
  assert.ok(syncAdapters(temp).includes('.trae/skills/rules-discussion/SKILL.md'));
  syncAdapters(temp, true);
  assert.deepEqual(syncAdapters(temp), []);
});

test('拒绝与 frontmatter name 不一致的 Skill 目录', t => {
  const temp = fixture(t);
  syncAdapters(temp, true);
  const original = path.join(temp, 'skills/requirements-discussion');
  const mismatch = path.join(temp, 'skills/requirements_discussion');
  fs.renameSync(original, mismatch);
  assert.throws(() => syncAdapters(temp), /必须与目录名/);
});

test('Trae 生成常驻项目规则和同源 Skill，迁移路径及漂移检查覆盖两者', t => {
  const temp = fixture(t);
  const rule = '.trae/rules/workspace.md';
  const skill = '.trae/skills/workspace-handoff/SKILL.md';
  syncAdapters(temp, true);
  const ruleText = fs.readFileSync(path.join(temp, rule), 'utf8');
  assert.match(ruleText, /^---\r?\n[\s\S]*?^alwaysApply: true\r?$/m);
  assert.ok(ruleText.includes(`node "${path.join(temp, 'tooling/workspace.mjs').replaceAll('\\', '/')}" context`));
  assert.match(ruleText, /AGENTS\.md/);
  assert.match(ruleText, /workspace-handoff/);
  const source = fs.readFileSync(path.join(temp, 'skills/workspace-handoff/SKILL.md'), 'utf8');
  assert.equal(fs.readFileSync(path.join(temp, skill), 'utf8'), source);
  const moved = path.join(temp, 'moved workspace');
  assert.ok(adapterFiles(moved, source)[rule].includes(`node "${path.join(moved, 'tooling/workspace.mjs').replaceAll('\\', '/')}" context`));
  fs.appendFileSync(path.join(temp, rule), '\n手工漂移\n');
  fs.unlinkSync(path.join(temp, skill));
  const mismatches = syncAdapters(temp);
  assert.ok(mismatches.includes(rule));
  assert.ok(mismatches.includes(skill));
  assert.match(fs.readFileSync(path.join(temp, rule), 'utf8'), /手工漂移/);
  assert.equal(fs.existsSync(path.join(temp, skill)), false);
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
  execFileSync('git', ['-C', temp, 'add', '--', '.'], { stdio: 'pipe', windowsHide: true });
  assert.equal(run().status, 0);
  execFileSync('git', ['-C', temp, 'rm', '--cached', '--', '.agents/skills/requirements-discussion/SKILL.md'], { stdio: 'pipe', windowsHide: true });
  const skillRejected = run();
  assert.notEqual(skillRejected.status, 0);
  assert.match(skillRejected.stderr + skillRejected.stdout, /\.agents\/skills\/requirements-discussion\/SKILL\.md/);
  // 单独漏暂存 Trae 入口也必须拦截。
  execFileSync('git', ['-C', temp, 'add', '--', '.'], { stdio: 'pipe', windowsHide: true });
  assert.equal(run().status, 0);
  execFileSync('git', ['-C', temp, 'rm', '--cached', '--', '.trae/rules/workspace.md'], { stdio: 'pipe', windowsHide: true });
  const traeRejected = run();
  assert.notEqual(traeRejected.status, 0);
  assert.match(traeRejected.stderr + traeRejected.stdout, /\.trae\/rules\/workspace\.md/);
});
