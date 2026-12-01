import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncAdapters } from './sync-adapters.mjs';
import { runGit } from './worktree.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const install = process.argv[2] === '--install-git-hook';
if (process.argv.length > 2 && (!install || process.argv.length !== 3)) {
  console.error('用法：node tooling/setup.mjs [--install-git-hook]'); process.exitCode = 1;
} else {
  try {
    if (install) {
      let existing = '';
      try { existing = runGit(root, ['config', '--get', 'core.hooksPath']); } catch { /* 未配置 */ }
      if (existing && existing !== 'tooling/git-hooks') throw new Error(`已有 Git hooksPath：${existing}，保留现场；请手动整合检查，不覆盖。`);
      // 只修改本控制仓库，绝不改变全局或业务仓库的提交钩子。
      runGit(root, ['config', '--local', 'core.hooksPath', 'tooling/git-hooks']);
    }
    const updated = syncAdapters(root, true);
    console.log(`已同步 ${updated.length} 个共享入口；${install ? '已安装本控制仓库 pre-commit 检查' : '未更改 Git 钩子设置'}。`);
    console.log('Codex 原生生命周期钩子须在客户端 /hooks 中审阅并信任后才能执行；此安装不代替信任操作。');
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
