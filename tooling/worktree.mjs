import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const validName = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function runGit(dir, args) {
  return execFileSync('git', ['-C', dir, ...args], {
    encoding: 'utf8', timeout: 30000, windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trimEnd();
}

export function listWorktrees(dir) {
  // NUL 分隔可以保留有空格或中文的路径。
  const output = runGit(dir, ['worktree', 'list', '--porcelain', '-z']);
  const results = [];
  let current;
  for (const field of output.split('\0')) {
    if (field.startsWith('worktree ')) {
      current = { path: field.slice(9), branch: '', head: '' };
      results.push(current);
    } else if (current && field.startsWith('branch ')) current.branch = field.slice(7).replace(/^refs\/heads\//, '');
    else if (current && field.startsWith('HEAD ')) current.head = field.slice(5);
    else if (current && field.startsWith('locked')) current.locked = true;
    else if (current && field.startsWith('prunable')) current.prunable = true;
    else if (current && field === 'detached') current.branch = 'detached HEAD';
  }
  return results;
}

function repository(root, id) {
  const config = JSON.parse(fs.readFileSync(path.join(root, 'workspace.json'), 'utf8'));
  const repo = config.repositories.find(item => item.id === id);
  if (!repo) throw new Error(`未登记仓库：${id}`);
  if (repo.status !== 'managed') throw new Error(`仓库 ${id} 不是 managed，不能创建任务 worktree。`);
  if (!validName.test(repo.id)) throw new Error('仓库 ID 只能包含小写字母、数字和连字符，最长 64 个字符。');
  const source = path.resolve(root, repo.path);
  const top = runGit(source, ['rev-parse', '--show-toplevel']);
  const normalize = value => {
    const resolved = fs.realpathSync(value);
    return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
  };
  if (normalize(top) !== normalize(source)) throw new Error('登记路径必须是 Git 工作目录根，不能是其中的子目录。');
  return { repo, source };
}

export function addWorktree(root, repoId, taskName, baseRef) {
  if (typeof taskName !== 'string' || !validName.test(taskName)) throw new Error('无效任务名：使用小写字母、数字和连字符，最长 64 个字符。');
  if (typeof baseRef !== 'string' || !baseRef.trim()) throw new Error('必须明确基础 ref，例如确认后的 HEAD 或分支名称。');
  const { source } = repository(root, repoId);
  let baseCommit;
  try { baseCommit = runGit(source, ['rev-parse', '--verify', '--end-of-options', `${baseRef}^{commit}`]); }
  catch { throw new Error('基础 ref 无法解析为提交；源仓库至少需要一次提交，且指定 ref 必须存在。'); }
  const branch = `codex/${taskName}`;
  const target = path.join(root, 'worktrees', repoId, taskName);
  if (fs.existsSync(target)) throw new Error(`目标目录已存在，保留现场：${target}`);
  if (runGit(source, ['branch', '--list', branch])) throw new Error(`分支已存在，保留现场：${branch}`);
  const parent = path.dirname(target);
  // 拒绝经符号链接把派生目录导向控制仓库以外。
  for (const dir of [path.join(root, 'worktrees'), parent]) {
    if (fs.existsSync(dir) && fs.lstatSync(dir).isSymbolicLink()) throw new Error('worktrees 路径不能是符号链接。');
  }
  fs.mkdirSync(parent, { recursive: true });
  const relative = path.relative(fs.realpathSync(root), fs.realpathSync(parent));
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error('任务目录必须位于控制仓库 worktrees 内。');
  // 用解析后的提交创建，避免解析后分支移动导致基础内容改变。
  runGit(source, ['worktree', 'add', '-b', branch, target, baseCommit]);
  return { repository: repoId, source, path: target, branch, baseRef, baseCommit,
    guidance: `先读取 ${path.join(root, 'AGENTS.md')}，再读目标仓库已有规范；把路径、分支和基础提交写入任务记录。` };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [command, ...args] = process.argv.slice(2);
    if (command === 'add' && args.length === 3) console.log(JSON.stringify(addWorktree(defaultRoot, ...args), null, 2));
    else if (command === 'list' && args.length === 0) {
      const config = JSON.parse(fs.readFileSync(path.join(defaultRoot, 'workspace.json'), 'utf8'));
      let failed = false;
      const result = config.repositories.filter(repo => repo.status === 'managed').map(repo => {
        try { return { repository: repo.id, worktrees: listWorktrees(path.resolve(defaultRoot, repo.path)) }; }
        catch { failed = true; return { repository: repo.id, error: '无法读取 Git worktree，请核对路径和仓库状态。' }; }
      });
      console.log(JSON.stringify(result, null, 2));
      if (failed) process.exitCode = 1;
    } else throw new Error('用法：node tooling/worktree.mjs list | add <repo-id> <task-name> <base-ref>');
  } catch (error) { console.error(`worktree 操作失败：${error.message}`); process.exitCode = 1; }
}
