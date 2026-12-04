import {hostFor} from './publish-safety.mjs';

// 此函数序列化后在页面执行，只检查可见控件及其显式选中状态。
function findControl(labels) {
  const visible = e => e.getClientRects().length && getComputedStyle(e).visibility === 'visible';
  const hits = [...document.querySelectorAll('button,label,a,span,div,[role]')]
    .filter(e => visible(e) && labels.includes(e.innerText?.trim()));
  const leaves = hits.filter(e => !hits.some(child => child !== e && e.contains(child)));
  if (leaves.length !== 1) return null;
  return leaves[0].closest('label,button,a,[role=button],[role=radio],[role=checkbox],[role=tab]') || leaves[0];
}
export async function finishPage(driver, tab, platform, title, mode, proof) {
  const options = platform === 'xhs' ? ['AI 合成','AI 生成内容','AI合成','AI生成内容','AI合成内容'] : ['内容由 AI 生成','内容由AI生成'];
  const expr = labels => '(' + findControl + ')(' + JSON.stringify(labels) + ')';
  const read = code => driver.evaluate(tab, code);
  const click = async labels => {
    if (!await driver.click(tab, expr(labels))) throw Error('未找到唯一可见控件：' + labels.join(' / '));
    await driver.sleep(800);
  };
  const selected = () => read(`(e=>!!e && (e.matches(':checked,[aria-checked=true],[aria-selected=true]') || !!e.querySelector(':checked,[aria-checked=true],[aria-selected=true]') || e.control?.checked === true))(${expr(options)})`);
  if (await read('location.origin') !== 'https://'+hostFor[platform]) throw Error('填表页域名不符');
  if (!['page','draft'].includes(mode)) throw Error('未知 finish 模式');
  if (!await selected()) {
    if (!await read('!!'+expr(options))) await click([platform === 'xhs' ? '内容类型声明' : '作者声明']);
    if (!await selected()) await click(options);
  }
  if (!await selected()) throw Error('AI 声明缺少可验证的选中状态');
  await proof('AI');
  if (mode === 'page') return 'awaiting_user';
  if (!title?.trim()) throw Error('缺少草稿标题');
  await click(['暂存离开','存草稿','保存草稿']);
  await proof('暂存后');
  const list = '[role=tabpanel],main,section';
  const verify = () => read(`(()=>{const visible=e=>e.getClientRects().length && getComputedStyle(e).visibility!=='hidden';
    const heading=[...document.querySelectorAll('h1,h2,h3,[role=tab][aria-selected=true]')].filter(e=>visible(e)&&['草稿箱','草稿管理','我的草稿'].includes(e.innerText.trim()));
    if(heading.length!==1)return false;
    const h=heading[0],scope=document.getElementById(h.getAttribute('aria-controls')) || h.closest(${JSON.stringify(list)});
    if(!scope)return false;
    const rows=[...scope.querySelectorAll('li,article,tr,[role=row],[class*=draft-item],[class*=draft-card]')].filter(visible);
    return rows.filter(r=>r.innerText.split(/\\n/).some(t=>t.trim()===${JSON.stringify(title.trim())})).length===1})()`);
  if (!await verify()) await click(['草稿箱','草稿管理','我的草稿']);
  for (let i=0; i<4; i++) {
    if (await verify()) { await proof('草稿箱'); return 'drafted'; }
    await driver.sleep(1200);
  }
  throw Error('草稿箱内未核实唯一同名作品');
}
