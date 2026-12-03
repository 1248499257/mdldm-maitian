// 知乎可选接入：make-publish 抽出标题、正文、话题，封面按 16:9、4:3、3:4。
// 字数和话题上限走发布助手的校验（标题 ≤50、正文 ≤2000、话题 ≤10）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const real = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const cfgDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maitian-zhihu-cfg-'));
const cfgPath = path.join(cfgDir, 'config.json');
fs.writeFileSync(cfgPath, JSON.stringify({
  name: '知乎用例',
  plugin: 'local',
  pluginDir: real.pluginDir,
  batches: [['bilibili', 'douyin']],
  manual: ['bilibili', 'douyin', 'xhs', 'channels'],
  auto: [],
  web: { port: 0, key: 't' },
}));

function md(zhihuBody, extra = '') {
  return `# 测试｜知乎\n\n> 序号：1\n\n## 快手（可选）\n**标题：**\n快手标题\n**正文：**\n快手正文一行\n#快手话题\n\n## 知乎（可选）\n**标题：**\n${'知'.repeat(50)}\n**正文：**\n${zhihuBody}\n${extra}`;
}

function run(text, covers) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'maitian-zhihu-'));
  fs.writeFileSync(path.join(dir, '发布素材.md'), text);
  fs.writeFileSync(path.join(dir, '成片.mp4'), '');
  fs.mkdirSync(path.join(dir, '封面'));
  for (const name of covers) fs.writeFileSync(path.join(dir, '封面', name), '');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'src/make-publish.mjs'), path.join(dir, '发布素材.md'), dir], {
    env: { ...process.env, MAITIAN_CONFIG: cfgPath },
    encoding: 'utf8',
  });
  const pj = JSON.parse(fs.readFileSync(path.join(dir, 'publish.json'), 'utf8'));
  fs.rmSync(dir, { recursive: true, force: true });
  return { status: r.status, out: `${r.stdout || ''}${r.stderr || ''}`, pj };
}

test('知乎：标题、正文、话题和封面优先级', () => {
  const topics = Array.from({ length: 10 }, (_, i) => `#话题${i + 1}`).join(' ');
  const body = '知乎正文，不带链接。';
  const ok = run(md(`${body}\n${topics}`), ['cover-16x9.jpg', 'cover-4x3.png', 'cover-3x4.png']);
  assert.equal(ok.status, 0, ok.out);
  assert.equal(ok.pj.platforms.zhihu.title, '知'.repeat(50));
  assert.equal(ok.pj.platforms.zhihu.body, body);
  assert.deepEqual(ok.pj.platforms.zhihu.topics, Array.from({ length: 10 }, (_, i) => `话题${i + 1}`));
  assert.deepEqual(ok.pj.platforms.zhihu.covers, ['16x9', '4x3', '3x4']);
  assert.deepEqual(ok.pj.platforms.kuaishou.covers, ['4x3', '3x4']);
  assert.equal(ok.pj.platforms.kuaishou.title, '快手标题');

  const noWide = run(md(`${body}\n#一个话题`), ['cover-4x3.png', 'cover-3x4.png']);
  assert.equal(noWide.status, 0, noWide.out);
  assert.deepEqual(noWide.pj.platforms.zhihu.covers, ['4x3', '3x4']);

  const onlyTall = run(md(`${body}\n#一个话题`), ['cover-3x4.png']);
  assert.equal(onlyTall.status, 0, onlyTall.out);
  assert.deepEqual(onlyTall.pj.platforms.zhihu.covers, ['3x4']);

  const tooMany = Array.from({ length: 11 }, (_, i) => `#话题${i + 1}`).join(' ');
  const bad = run(md(`${'字'.repeat(2001)}\n${tooMany}`, ''), ['cover-16x9.jpg']);
  const longTitle = `# 测试｜知乎\n\n## 知乎（可选）\n**标题：**\n${'知'.repeat(51)}\n**正文：**\n短正文\n#一个话题\n`;
  const badTitle = run(longTitle, ['cover-16x9.jpg']);
  assert.equal(bad.status, 1);
  assert.match(bad.out, /知乎：body 2001 字，超过上限 2000/);
  assert.match(bad.out, /知乎：话题 11 个，最多 10 个/);
  assert.equal(badTitle.status, 1);
  assert.match(badTitle.out, /知乎：title 51 字，超过上限 50/);
});

test.after(() => fs.rmSync(cfgDir, { recursive: true, force: true }));
