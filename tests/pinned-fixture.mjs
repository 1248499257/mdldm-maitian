import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
export function fixtureHome(home, source) {
  const base = path.join(home,'maitian-plugin');
  const dir = path.join(base,'1','lib');
  fs.mkdirSync(dir,{recursive:true});
  const files = {};
  for (const file of fs.readdirSync(path.join(source,'lib'))) {
    const data = fs.readFileSync(path.join(source,'lib',file));
    fs.writeFileSync(path.join(dir,file),data);
    files['lib/'+file] = createHash('sha256').update(data).digest('hex');
  }
  fs.writeFileSync(path.join(base,'pin.json'),JSON.stringify({version:'1',files}));
  return home;
}
