import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

export const STORE_URL = 'https://chromewebstore.google.com/detail/eaaipbilkhibicihiollecmbpneikpnj';
const base = path.join(os.homedir(), 'maitian-plugin');
export function pluginInfo() {
  const lock = path.join(base, 'pin.json');
  if (!fs.existsSync(lock)) return { source: null };
  const {version, files} = JSON.parse(fs.readFileSync(lock));
  if (!/^\d+(\.\d+)*$/.test(version)) throw Error('插件版本无效');
  const dir = path.join(base, version);
  for (const [name, hash] of Object.entries(files)) {
    if (crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, name))).digest('hex') !== hash)
      throw Error('固定版本插件内容已变化：' + name);
  }
  return { source: 'local', dir, version };
}
export function pluginDir() {
  const p = pluginInfo();
  if (!p.dir) throw Error('先执行 python3 scripts/pin-plugin.py 固定插件版本');
  return p.dir;
}
