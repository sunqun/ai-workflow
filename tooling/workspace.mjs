import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { listWorktrees } from './worktree.mjs';
import { syncAdapters } from './sync-adapters.mjs';

const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const required = ['AGENTS.md', 'CLAUDE.md', 'INDEX.md', 'STATUS.md', 'README.md',
  'workspace.json', 'DECISIONS.md', 'AI_NOTES.md', 'templates/task.md',
  'memory/INDEX.md', 'docs/INDEX.md', 'docs/worktrees.md', 'docs/workflow.md'];
const read = (root, file) => fs.readFileSync(path.join(root, file), 'utf8');
const taskStates = ['planned', 'active', 'review', 'delivered', 'closed', 'paused', 'blocked'];
const stateLabels = { planned: '待开始', active: '进行中', review: '待审核', delivered: '已交付', closed: '已关闭', paused: '暂停', blocked: '阻塞' };
const normalizePath = value => {
  const resolved = path.resolve(value);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
};

export function readTasks(root = defaultRoot) {
  const dir = path.join(root, 'tasks');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(name => /^TASK-\d+\.md$/.test(name)).sort().map(name => {
    const source = read(root, `tasks/${name}`);
    const front = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
    const field = key => front?.match(new RegExp(`^${key}: (.+)$`, 'm'))?.[1].trim();
    const task = { id: field('id'), status: field('status'), file: `tasks/${name}`,
      title: source.match(/^# (.+)$/m)?.[1].trim() || name, workspaces: [], closeout: null, errors: [] };
    if (!front) task.errors.push('缺少任务文件头');
    if (task.id !== name.slice(0, -3)) task.errors.push('id 必须与文件名一致');
    if (!taskStates.includes(task.status)) task.errors.push('任务状态无效');
    try {
      task.workspaces = JSON.parse(field('workspaces'));
      if (!Array.isArray(task.workspaces)) throw new Error();
    } catch { task.workspaces = []; task.errors.push('workspaces 必须为单行 JSON 数组'); }
    if (field('closeout')) {
      try { task.closeout = JSON.parse(field('closeout')); }
      catch { task.errors.push('closeout 必须为单行 JSON 对象'); }
    }
    if (task.status === 'closed' && task.workspaces.length &&
        (!['retained', 'removed'].includes(task.closeout?.disposition) ||
        typeof task.closeout?.reason !== 'string' || !task.closeout.reason.trim() || task.closeout?.pendingActions !== false)) {
      task.errors.push('已关闭且登记目录的任务必须说明 closeout disposition、reason 及 pendingActions:false');
    }
    for (const workspace of task.workspaces) {
      if (!workspace || typeof workspace !== 'object' || typeof workspace.repository !== 'string' ||
          typeof workspace.path !== 'string' || !workspace.path || !['inplace', 'worktree'].includes(workspace.mode) ||
          typeof workspace.branch !== 'string' || !workspace.branch || typeof workspace.baseRef !== 'string' ||
          !('baseCommit' in workspace) || !(workspace.baseCommit === null || /^[a-f0-9]{40,64}$/.test(workspace.baseCommit))) {
        task.errors.push('工作目录登记缺少仓库、路径、模式、分支、基础 ref 或提交');
      }
    }
    if (!['planned', 'closed'].includes(task.status) && !task.workspaces.length) task.errors.push('执行或交接中的任务必须登记工作目录');
    return task;
  });
}

function ownersFor(root, tasks, dir) {
  return tasks.filter(task => task.status !== 'closed' && task.workspaces.some(workspace =>
    typeof workspace?.path === 'string' && normalizePath(path.resolve(root, workspace.path)) === normalizePath(dir)));
}

function ownership(root, tasks, dir) {
  const owners = ownersFor(root, tasks, dir);
  return owners.length ? `任务归属：${owners.map(task => `${task.id}（${stateLabels[task.status] || task.status}）`).join('、')}` : '任务归属：未关联未关闭任务；若有改动需核对归属，不自动认领或清理';
}

function markdownFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (entry.name.startsWith('.') || ['node_modules', 'worktrees'].includes(entry.name)) return [];
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) return [];
    return entry.isDirectory() ? markdownFiles(full) : full.endsWith('.md') ? [full] : [];
  });
}

export function checkWorkspace(root = defaultRoot) {
  const errors = [];
  for (const file of required) if (!fs.existsSync(path.join(root, file))) errors.push(`缺少文件：${file}`);
  if (errors.length) return errors;
  let config;
  try {
    config = JSON.parse(read(root, 'workspace.json'));
    if (!Array.isArray(config.repositories) || !config.repositories.length) throw new Error('repositories 不能为空');
    const ids = new Set();
    for (const repo of config.repositories) {
      if (!repo.id || ids.has(repo.id) || typeof repo.path !== 'string' || !repo.role ||
          !['managed', 'candidate', 'external-reference'].includes(repo.status)) throw new Error('仓库登记字段缺失、重复或状态无效');
      ids.add(repo.id);
    }
    if (!config.repositories.some(repo => repo.status === 'managed' && repo.path === '.')) throw new Error('缺少当前控制仓库');
  } catch (error) { errors.push(`workspace.json 无效：${error.message}`); }
  const tasks = readTasks(root);
  const directories = new Map();
  for (const task of tasks) {
    for (const error of task.errors) errors.push(`${task.file}：${error}`);
    for (const workspace of task.workspaces) {
      if (!workspace || typeof workspace.path !== 'string') continue;
      if (config?.repositories && !config.repositories.some(repo => repo.id === workspace.repository)) errors.push(`${task.file}：未登记仓库 ${workspace.repository}`);
      if (task.status === 'closed') continue;
      const key = normalizePath(path.resolve(root, workspace.path));
      if (directories.has(key)) errors.push(`${task.file}：工作目录与 ${directories.get(key)} 重复占用`);
      directories.set(key, task.id);
    }
  }
  const status = read(root, 'STATUS.md');
  const current = [...status.matchAll(/\]\((tasks\/TASK-\d+\.md)\)/g)];
  const idle = /^- 当前任务：无（等待用户指定）\s*$/m.test(status);
  if (idle ? current.length !== 0 : current.length !== 1) errors.push('STATUS.md 必须链接一个当前任务，或明确写无（等待用户指定）；两者不能同时存在');
  if (current.length === 1) {
    const task = tasks.find(item => item.file === current[0][1]);
    if (task?.status !== 'active') errors.push('当前任务必须登记为 active；暂停、审核或交付任务由未关闭任务列表追踪');
  }
  for (const file of markdownFiles(root)) {
    const relative = path.relative(root, file);
    // 检查实际 Markdown 文档链接；忽略代码块中的模板和命令。
    const source = fs.readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
    for (const match of source.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      const target = match[1].split('#')[0];
      if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
      const full = path.resolve(path.dirname(file), target);
      const rel = path.relative(root, full);
      if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) errors.push(`${relative}：文档链接越出工作区 ${target}`);
      else if (!fs.existsSync(full)) errors.push(`${relative}：链接目标不存在 ${target}`);
    }
    if (relative.startsWith(`memory${path.sep}decisions${path.sep}`)) {
      for (const field of ['id', 'status', 'date']) if (!new RegExp(`^${field}: .+$`, 'm').test(source)) errors.push(`${relative}：缺少 ${field}`);
      for (const heading of ['背景与原始需求', '假设', '判断与决定', '否掉的方案和原因', '日期']) {
        if (!source.includes(`## ${heading}`)) errors.push(`${relative}：缺少章节 ${heading}`);
      }
      if (!/^status: (proposed|accepted|superseded)\s*$/m.test(source)) errors.push(`${relative}：决策状态无效`);
    }
  }
  return errors;
}

function git(dir, args) {
  return execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', timeout: 5000,
    windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();
}

function repositorySnapshot(root, repo, includeWorktrees = true, tasks = []) {
  const dir = path.resolve(root, repo.path);
  const title = `### ${repo.id} [${repo.status}]\n路径：${dir}\n职责：${repo.role}\n${ownership(root, tasks, dir)}`;
  if (!fs.existsSync(dir)) return `${title}\n现场：目录不存在（候选或外部目录需在本机重新登记）`;
  try {
    const top = git(dir, ['rev-parse', '--show-toplevel']);
    if (fs.realpathSync(top).toLowerCase() !== fs.realpathSync(dir).toLowerCase()) return `${title}\n现场：不是独立 Git 根目录`;
    let head = '无提交';
    try { head = git(dir, ['rev-parse', '--short', 'HEAD']); } catch { /* 未提交仓库 */ }
    let branch;
    try { branch = git(dir, ['symbolic-ref', '--short', 'HEAD']); } catch { branch = 'detached HEAD'; }
    const lines = git(dir, ['status', '--short', '--untracked-files=normal']).split('\n').filter(Boolean);
    const changes = lines.slice(0, 30).join('\n') || '工作区干净';
    let linked = '';
    if (includeWorktrees && repo.status === 'managed') {
      const normalize = value => process.platform === 'win32' ? path.resolve(value).toLowerCase() : path.resolve(value);
      const trees = listWorktrees(dir).filter(tree => normalize(tree.path) !== normalize(dir));
      linked = trees.length ? '\n\n附加 worktree：\n' + trees.map(tree => {
        const detail = repositorySnapshot(root, { id: repo.id, path: tree.path, status: 'worktree', role: '任务或关联工作目录' }, false, tasks);
        return `${detail}${tree.locked ? '\n已锁定' : ''}${tree.prunable ? '\nGit 标记可清理，请手动检查' : ''}`;
      }).join('\n\n') : '\n附加 worktree：暂无';
    }
    return `${title}\n分支：${branch}；提交：${head}\n${changes}${lines.length > 30 ? `\n另有 ${lines.length - 30} 行，进入目标仓库查看完整状态。` : ''}${linked}`;
  } catch { return `${title}\n现场：无法读取 Git 元数据或尚未初始化；请在该目录手动检查`; }
}

function renderOpenTasks(root, tasks) {
  const open = tasks.filter(task => task.status !== 'closed');
  if (!open.length) return '# 未关闭任务\n暂无。';
  return '# 未关闭任务（待命不代表已收尾）\n\n' + open.map(task => {
    const rows = [`- ${task.title}：${stateLabels[task.status] || '状态无效'}；记录：${task.file}`];
    for (const workspace of task.workspaces) {
      if (!workspace || typeof workspace.path !== 'string') continue;
      const dir = path.resolve(root, workspace.path);
      let actual = '目录不存在或 Git 不可读，请核对';
      try {
        const branch = git(dir, ['branch', '--show-current']) || 'detached HEAD';
        const changes = git(dir, ['status', '--porcelain=v1', '--untracked-files=normal']);
        actual = `实际分支 ${branch}；${changes ? '有未提交或未跟踪改动，尚未收尾' : '工作目录干净，审核与交付仍以任务记录为准'}`;
        if (branch !== workspace.branch) actual += `；注意：与登记分支 ${workspace.branch} 不一致`;
      } catch { /* 只报告，不自动修复现场 */ }
      rows.push(`  - ${workspace.repository} / ${workspace.mode}：${dir}；${actual}`);
    }
    if (task.errors.length) rows.push(`  - 登记错误：${task.errors.join('；')}`);
    return rows.join('\n');
  }).join('\n\n');
}

export function diagnoseWorkspace(root = defaultRoot) {
  const config = JSON.parse(read(root, 'workspace.json'));
  const tasks = readTasks(root);
  const issues = [];
  const report = (level, code, message) => issues.push({ level, code, message });
  for (const task of tasks) {
    for (const error of task.errors) report('error', 'task-metadata', `${task.id || task.file}：${error}`);
    for (const workspace of task.workspaces) {
      if (!workspace || typeof workspace.path !== 'string') continue;
      const repo = config.repositories.find(item => item.id === workspace.repository);
      if (!repo) { report('error', 'unknown-repository', `${task.id}：未登记仓库 ${workspace.repository}`); continue; }
      const source = path.resolve(root, repo.path);
      const dir = path.resolve(root, workspace.path);
      try {
        if (workspace.baseCommit) git(source, ['cat-file', '-e', `${workspace.baseCommit}^{commit}`]);
      } catch { report('error', 'missing-base', `${task.id}：基础提交不存在或源仓库不可读 ${workspace.baseCommit}`); }
      if (task.status === 'closed' && task.closeout?.disposition === 'removed') {
        // 目录可能已被后续任务重新使用；不将其当成原任务的遗留修改。
        if (fs.existsSync(dir) && !ownersFor(root, tasks, dir).length) report('warning', 'removed-path-present', `${task.id}：声明移除的目录仍存在，请核对 ${dir}`);
        continue;
      }
      if (!fs.existsSync(dir)) { report('error', 'missing-directory', `${task.id}：登记目录不存在 ${dir}`); continue; }
      if (task.status === 'closed' && ownersFor(root, tasks, dir).length) continue;
      try {
        const top = git(dir, ['rev-parse', '--show-toplevel']);
        if (normalizePath(fs.realpathSync(top)) !== normalizePath(fs.realpathSync(dir))) throw new Error('不是 Git 根目录');
        const common = git(dir, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
        const sourceCommon = git(source, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
        if (normalizePath(fs.realpathSync(common)) !== normalizePath(fs.realpathSync(sourceCommon))) report('error', 'wrong-repository', `${task.id}：工作目录不属于登记源仓库 ${dir}`);
        if (workspace.mode === 'worktree' && !listWorktrees(source).some(tree => normalizePath(tree.path) === normalizePath(dir))) report('error', 'unregistered-worktree', `${task.id}：Git 未登记此 worktree ${dir}`);
        if (workspace.mode === 'inplace' && normalizePath(source) !== normalizePath(dir)) report('error', 'inplace-path-mismatch', `${task.id}：inplace 路径不同于登记源目录 ${dir}`);
        const branch = git(dir, ['branch', '--show-current']) || 'detached HEAD';
        if (branch !== workspace.branch) report('warning', 'branch-drift', `${task.id}：实际分支 ${branch}，登记 ${workspace.branch}`);
        if (task.status === 'closed' && git(dir, ['status', '--porcelain=v1', '--untracked-files=normal'])) report('warning', 'closed-dirty', `${task.id}：已关闭的保留目录出现未交代改动，请重新核对归属 ${dir}`);
      } catch { report('error', 'unreadable-git', `${task.id}：无法核对 Git 目录或源仓库 ${dir}`); }
    }
  }
  for (const repo of config.repositories.filter(item => item.status === 'managed')) {
    const source = path.resolve(root, repo.path);
    try {
      for (const tree of listWorktrees(source)) {
        if (!ownersFor(root, tasks, tree.path).length && git(tree.path, ['status', '--porcelain=v1', '--untracked-files=normal'])) {
          report('warning', 'unowned-dirty', `${repo.id}：目录有改动但无未关闭任务关联 ${tree.path}`);
        }
      }
    } catch { report('warning', 'repository-unavailable', `${repo.id}：现场暂不可读 ${source}`); }
  }
  return issues;
}

export function renderContext(root = defaultRoot, source = 'command') {
  const config = JSON.parse(read(root, 'workspace.json'));
  const status = read(root, 'STATUS.md');
  const tasks = readTasks(root);
  const task = status.match(/\]\((tasks\/TASK-\d+\.md)\)/)?.[1];
  const blocks = ['# 会话交接摘要', `生成时间：${new Date().toISOString()}（UTC，即时生成）`,
    source === 'SessionStart'
      ? '来源：SessionStart 钩子即时收集。请先阅读 AGENTS.md；只读现场不代表业务执行授权。'
      : '来源：workspace context 命令即时收集。请先阅读 AGENTS.md；命令输出本身不等于自动注入，也不代表业务执行授权。',
    status, task ? read(root, task) : /^- 当前任务：无（等待用户指定）\s*$/m.test(status) ? '当前待命：没有已指定任务，不自行创建业务任务。' : '未定位当前任务，请修复 STATUS.md。', read(root, 'memory/INDEX.md'),
    renderOpenTasks(root, tasks),
    '# Git 现场（只读元数据，不读取密钥和完整 diff）',
    ...config.repositories.map(repo => repositorySnapshot(root, repo, true, tasks)),
    '# 现场诊断（只报告，不自动修复）',
    ...diagnoseWorkspace(root).map(issue => `[${issue.level}/${issue.code}] ${issue.message}`),
    '按 INDEX.md 加载任务相关资料；外部仓库登记不构成修改授权。'];
  return blocks.join('\n\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const command = process.argv[2];
  try {
    if (command === 'check') {
      const errors = [...checkWorkspace(), ...syncAdapters().map(file => `工具适配不一致：${file}，运行 sync-adapters.mjs --write 后审核变化`)];
      if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
      else console.log('PASS：必要文件、当前任务、文档链接与决策结构检查通过。');
    } else if (command === 'context') console.log(renderContext());
    else if (command === 'diagnose') {
      const issues = diagnoseWorkspace();
      console.log(issues.length ? issues.map(issue => `[${issue.level}/${issue.code}] ${issue.message}`).join('\n') : 'PASS：Git 现场及任务收尾安排一致。');
      if (issues.some(issue => issue.level === 'error')) process.exitCode = 1;
    } else { console.error('用法：node tooling/workspace.mjs <context|check|diagnose>'); process.exitCode = 1; }
  } catch (error) { console.error(`工作区工具失败：${error.message}`); process.exitCode = 1; }
}
