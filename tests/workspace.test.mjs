import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { checkWorkspace, renderContext, readTasks } from '../tooling/workspace.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function fixture(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-workflow-check-'));
  fs.cpSync(root, temp, { recursive: true, filter: source =>
    !['.git', '.runtime', 'node_modules', 'worktrees'].includes(path.basename(source)) });
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  return temp;
}

test('当前交接资料结构有效', () => assert.deepEqual(checkWorkspace(root), []));
test('缺少状态文件时检查失败', t => {
  const temp = fixture(t);
  fs.unlinkSync(path.join(temp, 'STATUS.md'));
  assert.ok(checkWorkspace(temp).some(error => error.includes('缺少文件：STATUS.md')));
});
test('悬空文档链接时检查失败', t => {
  const temp = fixture(t);
  fs.appendFileSync(path.join(temp, 'INDEX.md'), '\n[失效记录](memory/missing.md)\n');
  assert.ok(checkWorkspace(temp).some(error => error.includes('链接目标不存在')));
});
test('缺失当前任务或多个当前任务时检查失败', t => {
  const temp = fixture(t);
  fs.writeFileSync(path.join(temp, 'STATUS.md'), '# 未登记任务\n');
  assert.ok(checkWorkspace(temp).some(error => error.includes('必须链接一个当前任务')));
  fs.writeFileSync(path.join(temp, 'STATUS.md'), '[一](tasks/TASK-001.md)\n[二](tasks/TASK-002.md)');
  assert.ok(checkWorkspace(temp).some(error => error.includes('必须链接一个当前任务')));
});
test('上下文包含任务状态、记忆及缺失外部目录提示', t => {
  const temp = fixture(t);
  const config = JSON.parse(fs.readFileSync(path.join(temp, 'workspace.json'), 'utf8'));
  config.repositories = [{ id: 'missing', path: './not-present', status: 'candidate', role: '未接入' }];
  fs.writeFileSync(path.join(temp, 'workspace.json'), JSON.stringify(config));
  const context = renderContext(temp);
  assert.match(context, /当前任务/);
  assert.match(context, /D-001/);
  assert.match(context, /目录不存在/);
  assert.match(context, /来源：workspace context 命令即时收集/);
});
test('没有用户任务时允许明确待命，且不会报告丢失任务', t => {
  const temp = fixture(t);
  fs.writeFileSync(path.join(temp, 'STATUS.md'), '# 当前状态\n\n- 当前任务：无（等待用户指定）\n');
  assert.deepEqual(checkWorkspace(temp), []);
  const context = renderContext(temp);
  assert.match(context, /当前待命：没有已指定任务/);
  assert.doesNotMatch(context, /未定位当前任务/);
  fs.appendFileSync(path.join(temp, 'STATUS.md'), '\n[冲突](tasks/TASK-002.md)');
  assert.ok(checkWorkspace(temp).some(error => error.includes('两者不能同时存在')));
});
test('上下文读取真实 Git 分支、无提交状态和未跟踪文件', t => {
  const temp = fixture(t);
  execFileSync('git', ['init', '-b', 'handoff-test', temp], { stdio: 'pipe', windowsHide: true });
  const config = JSON.parse(fs.readFileSync(path.join(temp, 'workspace.json'), 'utf8'));
  config.repositories = [{ id: 'workflow', path: '.', status: 'managed', role: '测试控制仓库' }];
  fs.writeFileSync(path.join(temp, 'workspace.json'), JSON.stringify(config));
  const context = renderContext(temp);
  assert.match(context, /分支：handoff-test；提交：无提交/);
  assert.match(context, /\?\? AGENTS\.md/);
});

function taskFixture(t) {
  const temp = fixture(t);
  // 保留被其他文档引用的历史任务文件，仅解除测试夹具中的目录占用。
  for (const task of readTasks(temp)) writeTask(temp, task.id, 'closed');
  fs.writeFileSync(path.join(temp, 'STATUS.md'), '- 当前任务：无（等待用户指定）\n');
  return temp;
}

function writeTask(root, id, status, workspaces = []) {
  fs.writeFileSync(path.join(root, 'tasks', `${id}.md`),
    `---\nid: ${id}\nstatus: ${status}\nworkspaces: ${JSON.stringify(workspaces)}\n${status === 'closed' && workspaces.length ? 'closeout: {"disposition":"retained","reason":"测试明确保留","pendingActions":false}\n' : ''}---\n# ${id}：测试任务\n`);
}

test('待命仍汇总 review 任务，缺失目录明确提示，不自动关闭', t => {
  const temp = taskFixture(t);
  writeTask(temp, 'TASK-099', 'review', [{ repository: 'workflow', path: './missing-task-dir',
    mode: 'worktree', branch: 'codex/test', baseRef: 'main', baseCommit: null }]);
  assert.deepEqual(checkWorkspace(temp), []);
  const context = renderContext(temp);
  assert.match(context, /当前待命/);
  assert.match(context, /TASK-099：测试任务：待审核/);
  assert.match(context, /目录不存在或 Git 不可读/);
  assert.equal(readTasks(temp).find(task => task.id === 'TASK-099').status, 'review');
});

test('拒绝任务状态错误、未知仓库及缺失目录登记', t => {
  const temp = taskFixture(t);
  writeTask(temp, 'TASK-099', 'done');
  assert.ok(checkWorkspace(temp).some(error => error.includes('任务状态无效')));
  writeTask(temp, 'TASK-099', 'active');
  assert.ok(checkWorkspace(temp).some(error => error.includes('必须登记工作目录')));
  writeTask(temp, 'TASK-099', 'review', [{ repository: 'unknown', path: './missing',
    mode: 'worktree', branch: 'codex/test', baseRef: 'main', baseCommit: null }]);
  assert.ok(checkWorkspace(temp).some(error => error.includes('未登记仓库 unknown')));
  fs.writeFileSync(path.join(temp, 'tasks', 'TASK-099.md'), '---\nid: TASK-099\nstatus: active\nworkspaces: malformed\n---\n# test\n');
  assert.ok(checkWorkspace(temp).some(error => error.includes('单行 JSON 数组')));
});

test('同一目录不能由两个未关闭任务占用，closed 不再占用', t => {
  const temp = taskFixture(t);
  const workspace = [{ repository: 'workflow', path: '.', mode: 'inplace', branch: 'main', baseRef: 'main', baseCommit: null }];
  writeTask(temp, 'TASK-098', 'paused', workspace);
  writeTask(temp, 'TASK-099', 'review', workspace);
  assert.ok(checkWorkspace(temp).some(error => error.includes('重复占用')));
  writeTask(temp, 'TASK-098', 'closed', workspace);
  assert.deepEqual(checkWorkspace(temp), []);
  fs.writeFileSync(path.join(temp, 'STATUS.md'), '- 当前任务：[测试](tasks/TASK-099.md)\n');
  assert.ok(checkWorkspace(temp).some(error => error.includes('必须登记为 active')));
});

test('任务与 Git 目录关联，报告脏目录和分支漂移，不改变文件', t => {
  const temp = taskFixture(t);
  execFileSync('git', ['init', '-b', 'actual-branch', temp], { stdio: 'pipe', windowsHide: true });
  fs.writeFileSync(path.join(temp, 'workspace.json'), JSON.stringify({
    repositories: [{ id: 'workflow', path: '.', status: 'managed', role: '测试仓库' }],
  }));
  writeTask(temp, 'TASK-099', 'review', [{ repository: 'workflow', path: '.', mode: 'inplace',
    branch: 'registered-branch', baseRef: 'main', baseCommit: null }]);
  const before = fs.readFileSync(path.join(temp, 'STATUS.md'), 'utf8');
  const context = renderContext(temp);
  assert.match(context, /任务归属：TASK-099（待审核）/);
  assert.match(context, /有未提交或未跟踪改动，尚未收尾/);
  assert.match(context, /与登记分支 registered-branch 不一致/);
  assert.equal(fs.readFileSync(path.join(temp, 'STATUS.md'), 'utf8'), before);
});
