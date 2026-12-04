export function materialErrors(project) {
  const errors = [];
  if (project.aiDisclosure === false) errors.push('AI标识必须为是');
  for (const id of ['xhs','douyin']) {
    const entry = project.platforms?.[id];
    if (!entry || entry.skip) continue;
    const {title='',body='',topics=[]} = entry;
    if (/flux|veo|(?<![a-z])wan(?![a-z])|gpt|claude|fable|推特|twitter|(?<![a-z0-9])x(?![a-z0-9])|youtube|instagram/i.test(title)) errors.push(id+' 标题含模型名或其他平台名');
    if (/加微|加V|微信号|私信领|[\w.+-]+@[\w.-]+\.[a-z]{2,}|1[3-9]\d{9}|[¥￥]\s*\d|\d+(?:\.\d+)?\s*元/i.test(title+' '+body)) errors.push(id+' 含联系方式或价格引流');
    if (id==='xhs' && [...title].length>20) errors.push('小红书标题超过20字');
    if (!Array.isArray(topics) || (id==='xhs' ? topics.length<5 || topics.length>6 : topics.length>5)) errors.push(id+' 话题数量不符');
  }
  return errors;
}
