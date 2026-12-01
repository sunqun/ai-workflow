import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { addWorktree, listWorktrees, runGit } from '../tooling/worktree.mjs';
import { renderContext, diagnoseWorkspace } from '../tooling/workspace.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function fixture(t, { committed = true, status = 'managed' } = {}) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-worktree-test-'));
  fs.cpSync(root, temp, { recursive: true, filter: source =>
    !['.git', '.runtime', 'node_modules', 'worktrees'].includes(path.basename(source)) });
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const source = path.join(temp, 'source');
  fs.mkdirSync(source);
  runGit(source, ['init', '-b', 'main']);
  // 固定测试仓库的换行策略，避免 Windows 用户级 autocrlf 改写检出内容。
  runGit(source, ['config', 'core.autocrlf', 'false']);
  fs.writeFileSync(path.join(source, 'file.txt'), 'committed contents\n');
  if (committed) {
    runGit(source, ['add', '--', 'file.txt']);
    runGit(source, ['-c', 'user.name=Workspace Test', '-c', 'user.email=workspace-test@example.invalid', 'commit', '-m', 'test fixture']);
  }
  fs.writeFileSync(path.join(temp, 'workspace.json'), JSON.stringify({
    repositories: [{ id: 'example', path: './source', role: '仅测试', status }],
  }));
  return { temp, source };
}

test('真实 worktree 共用基础提交、独立分支，不带入源目录未提交改动', t => {
  const { temp, source } = fixture(t);
  fs.writeFileSync(path.join(source, 'file.txt'), 'source uncommitted\n');
  const sourceHead = runGit(source, ['rev-parse', 'HEAD']);
  const result = addWorktree(temp, 'example', 'task-one', 'HEAD');
  assert.equal(result.baseCommit, sourceHead);
  assert.equal(runGit(result.path, ['rev-parse', 'HEAD']), sourceHead);
  assert.equal(runGit(result.path, ['branch', '--show-current']), 'codex/task-one');
  assert.equal(runGit(source, ['branch', '--show-current']), 'main');
  assert.equal(fs.readFileSync(path.join(result.path, 'file.txt'), 'utf8'), 'committed contents\n');
  assert.equal(fs.readFileSync(path.join(source, 'file.txt'), 'utf8'), 'source uncommitted\n');
  const trees = listWorktrees(source);
  assert.equal(trees.length, 2);
  assert.ok(trees.some(tree => tree.branch === 'codex/task-one'));
  const context = renderContext(temp);
  assert.match(context, /附加 worktree/);
  assert.match(context, /codex\/task-one/);
});

test('拒绝无提交仓库和不存在的基础 ref', t => {
  const { temp, source } = fixture(t, { committed: false });
  assert.throws(() => addWorktree(temp, 'example', 'task-one', 'HEAD'), /至少需要一次提交/);
  assert.equal(listWorktrees(source).length, 1);
  assert.equal(fs.existsSync(path.join(temp, 'worktrees')), false);
});

test('拒绝未接入仓库、无效任务名和未指定基础 ref', t => {
  const { temp } = fixture(t, { status: 'external-reference' });
  assert.throws(() => addWorktree(temp, 'example', 'task-one', 'HEAD'), /不是 managed/);
  assert.throws(() => addWorktree(temp, 'unknown', 'task-one', 'HEAD'), /未登记仓库/);
  assert.throws(() => addWorktree(temp, 'example', '../escape', 'HEAD'), /无效任务名/);
  assert.throws(() => addWorktree(temp, 'example', 'task-one', ''), /必须明确基础 ref/);
  assert.equal(fs.existsSync(path.join(temp, 'worktrees')), false);
});

test('保留已存在的目标目录和分支，不覆盖任务现场', t => {
  const { temp, source } = fixture(t);
  const existing = path.join(temp, 'worktrees', 'example', 'occupied');
  fs.mkdirSync(existing, { recursive: true });
  fs.writeFileSync(path.join(existing, 'keep.txt'), 'keep');
  assert.throws(() => addWorktree(temp, 'example', 'occupied', 'HEAD'), /目标目录已存在/);
  assert.equal(fs.readFileSync(path.join(existing, 'keep.txt'), 'utf8'), 'keep');
  runGit(source, ['branch', 'codex/existing']);
  assert.throws(() => addWorktree(temp, 'example', 'existing', 'HEAD'), /分支已存在/);
  assert.throws(() => addWorktree(temp, 'example', 'bad-base', 'missing-ref'), /基础 ref 无法解析/);
  assert.equal(listWorktrees(source).length, 1);
});

function diagnoseFixture(t) {
  const { temp, source } = fixture(t);
  fs.rmSync(path.join(temp, 'tasks'), { recursive: true, force: true });
  fs.mkdirSync(path.join(temp, 'tasks'));
  const baseCommit = runGit(source, ['rev-parse', 'HEAD']);
  return { temp, source, baseCommit };
}

function registerTask(root, workspace, status = 'active', closeout = null) {
  fs.writeFileSync(path.join(root, 'tasks/TASK-099.md'),
    `---\nid: TASK-099\nstatus: ${status}\nworkspaces: ${JSON.stringify([workspace])}\n${closeout ? `closeout: ${JSON.stringify(closeout)}\n` : ''}---\n# TASK-099\n`);
}

test('诊断发现目录丢失和无效基础提交，不改写现场', t => {
  const { temp, source } = diagnoseFixture(t);
  registerTask(temp, { repository: 'example', path: './gone', mode: 'worktree', branch: 'codex/test', baseRef: 'HEAD', baseCommit: 'f'.repeat(40) });
  const before = runGit(source, ['status', '--porcelain=v1']);
  const issues = diagnoseWorkspace(temp);
  assert.ok(issues.some(issue => issue.code === 'missing-directory'));
  assert.ok(issues.some(issue => issue.code === 'missing-base'));
  assert.equal(runGit(source, ['status', '--porcelain=v1']), before);
});

test('关闭任务必须有收尾安排，保留目录出现新改动会提示', t => {
  const { temp, source, baseCommit } = diagnoseFixture(t);
  const workspace = { repository: 'example', path: './source', mode: 'inplace', branch: 'main', baseRef: 'HEAD', baseCommit };
  registerTask(temp, workspace, 'closed');
  assert.ok(diagnoseWorkspace(temp).some(issue => issue.code === 'task-metadata'));
  registerTask(temp, workspace, 'closed', { disposition: 'retained', reason: '保留干净目录', pendingActions: false });
  assert.deepEqual(diagnoseWorkspace(temp), []);
  fs.appendFileSync(path.join(source, 'file.txt'), 'new changes\n');
  assert.ok(diagnoseWorkspace(temp).some(issue => issue.code === 'closed-dirty'));
});

test('工作目录指向其他 Git 仓库时不能冒充已登记 worktree', t => {
  const { temp, baseCommit } = diagnoseFixture(t);
  const other = path.join(temp, 'other');
  fs.mkdirSync(other);
  runGit(other, ['init', '-b', 'main']);
  registerTask(temp, { repository: 'example', path: './other', mode: 'worktree', branch: 'main', baseRef: 'HEAD', baseCommit });
  const issues = diagnoseWorkspace(temp);
  assert.ok(issues.some(issue => issue.code === 'wrong-repository'));
  assert.ok(issues.some(issue => issue.code === 'unregistered-worktree'));
});
