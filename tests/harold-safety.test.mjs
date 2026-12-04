import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {blockPublishEvents,hostFor} from '../src/publish-safety.mjs';
for (const id of Object.keys(hostFor)) test(id+' 禁止发布，允许存草稿', () => {
  const handlers = new Map();
  const window = {addEventListener:(k,v)=>handlers.set(k,v),removeEventListener:k=>handlers.delete(k)};
  vm.runInNewContext('('+blockPublishEvents+')()', {window});
  for (const text of ['发 布','立即发布','定时发布','存草稿']) {
    const button = {nodeType:1,matches:()=>true, innerText:text,getAttribute:()=>null};
    let blocked = false;
    handlers.get('click')({type:'click',composedPath:()=>[button],preventDefault:()=>{blocked=true},stopImmediatePropagation(){}});
    assert.equal(blocked,text!=='存草稿');
  }
  window.__maitianRestore();
  assert.equal(handlers.size,0);
});
import {materialErrors} from '../src/material-rules.mjs';
test('每个平台单独检查标题及话题数量',()=>{
  const entry = {title:'实验记录',topics:Array(5).fill('话题')};
  assert.deepEqual(materialErrors({platforms:{xhs:entry,douyin:entry}}),[]);
  assert.equal(materialErrors({platforms:{xhs:{title:'GPT上新',topics:[]}}}).length,2);
});
import {finishPage} from '../src/draft.mjs';
for (const platform of Object.keys(hostFor)) test(platform+' AI选中并核实草稿箱后才返回 drafted', async () => {
  const events = [];
  let selected = false, saved = false;
  const driver = {
    evaluate:async (_,q)=>q==='location.origin'?'https://'+hostFor[platform]:q.includes('const rows=')?saved:q.startsWith('!!')?true:selected,
    click:async (_,q)=>{events.push(q); if(q.includes('存草稿'))saved=true;else selected=true;return true;},
    sleep:async()=>{}
  };
  const proofs=[];
  assert.equal(await finishPage(driver,1,platform,'标题','draft',async s=>proofs.push(s)), 'drafted');
  assert.deepEqual(proofs,['AI','暂存后','草稿箱']);
  assert.equal(events.length,2);
  driver.click=async()=>false;
  selected=false;
  await assert.rejects(finishPage(driver,1,platform,'标题','draft',async()=>{}), /控件/);
});
