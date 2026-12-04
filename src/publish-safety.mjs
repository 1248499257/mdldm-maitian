// 在每次适配器输入和页面脚本执行期间拦截最终提交事件，结束后恢复人工操作。
export const hostFor = { xhs: 'creator.xiaohongshu.com', douyin: 'creator.douyin.com' };
export function blockPublishEvents() {
  const blocked = e => {
    const nodes = e.composedPath().filter(n => n.nodeType === 1);
    const action = nodes.find(n => n.matches('button,[role=button],input[type=submit],a'));
    const names = [...nodes.slice(0, 2), action].filter(Boolean).flatMap(n =>
      [n.innerText, n.value, n.getAttribute('aria-label'), n.title]);
    if (e.type === 'submit' || names.some(s => /^(发布|立即发布|定时发布|确认发布|发布作品)$/.test(String(s || '').replace(/\s/g, '')))) {
      e.preventDefault();
      e.stopImmediatePropagation();
      window.__maitianBlocked = true;
    }
  };
  const events = ['pointerdown','pointerup','mousedown','mouseup','click','keydown','keyup','submit'];
  for (const name of events) window.addEventListener(name, blocked, true);
  window.__maitianBlocked = false;
  window.__maitianRestore = () => events.forEach(name => window.removeEventListener(name, blocked, true));
}
