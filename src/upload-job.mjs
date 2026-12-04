import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {db} from './db.mjs';
import * as driver from './driver.mjs';
import {config} from './feishu.mjs';

export function uploadJob(ep,pj,platform) {
  const video = fs.realpathSync(path.resolve(ep.dir,pj.platforms[platform].video || pj.video));
  let claimed = false;
  return {platform, async beforeFile(files, evaluate) {
    const name = config.accountNames?.[platform] || config.name;
    const selector = config.accountSelectors?.[platform];
    if (!selector || !name) throw Error('需先核实创作者后台的账号名称控件');
    const identity = `(()=>{const els=[...document.querySelectorAll(${JSON.stringify(selector)})].filter(e=>e.getClientRects().length);return els.length===1?els[0].innerText.trim():null})()`;
    // 抖音上传页没有账号名，使用同一专用浏览器的创作者首页。
    const actual = platform === 'douyin'
      ? await driver.withTab('https://creator.douyin.com/creator-micro/home', tab => driver.evaluate(tab, identity), {wait:3000})
      : await evaluate(identity);
    if (actual !== name) throw Error('当前登录账号与实例不匹配或无法核实');
    if (!files.some(f=>fs.realpathSync(f)===video)) {
      if (!claimed) throw Error('尚未登记视频，拒绝上传附件');
      return;
    }
    if (claimed) throw Error('已传过视频，拒绝再次上传');
    const hash = createHash('sha256');
    for await (const chunk of fs.createReadStream(video)) hash.update(chunk);
    db.exec('CREATE TABLE IF NOT EXISTS upload_claims (platform TEXT, digest TEXT, episode TEXT, PRIMARY KEY(platform,digest))');
    const result = db.prepare('INSERT OR IGNORE INTO upload_claims VALUES(?,?,?)').run(platform,hash.digest('hex'),ep.id);
    if (!result.changes) throw Error('本实例已登记相同视频，请核对已有上传记录');
    claimed = true;
  }};
}
