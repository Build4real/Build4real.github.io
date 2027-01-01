import {store,bindStorage} from './privacy-ui.mjs';
import {githubIssue} from './hub-model.mjs';
const node = id => document.getElementById(id);
const key = 'build4real-task-queue-v1';
let queue = [], feed, generation = 0;
queue=store.read(key);
function element(tag, text) {
  const item = document.createElement(tag);
  item.textContent = text;
  return item;
}
function action(label, callback) {
  const button = element('button', label);
  button.onclick = callback;
  return button;
}
function card(item) {
  const article = document.createElement('article');
  const link = element('a', item.title);
  const url=githubIssue(item.url); if(url)link.href=url;
  article.append(link, element('p',item.repo));
  return article;
}
function persist() {
  if(!store.write(key,queue))node('stamp').textContent='Task changes could not be saved.';
  queue=store.read(key);
  renderQueue();
}
function renderQueue() {
  node('active').textContent = queue.filter(item => !item.done).length;
  const list = node('queue'); list.replaceChildren();
  if (!queue.length) list.textContent='Add a recommended issue to start tracking work.';
  for (const item of queue) {
    const article=card(item);
    article.append(element('p',item.done?'Completed':item.status==='backlog'?'Backlog':'In progress'),action(item.done?'Reopen':'Mark complete',()=>{item.done=!item.done;item.status=item.done?'done':'doing';persist();}),action('Remove',()=>{queue=queue.filter(task=>task.url!==item.url);persist();}));
    list.append(article);
  }
}
async function plan(allowLive=false) {
  const version=++generation, stack=node('stack').value, discussion=node('goal-type').value==='discuss', list=node('recommendations');
  list.textContent='Looking up '+stack+' issues…';
  try {
    let items=feed?.tracks?.[stack];
    if (!items && !allowLive) {list.textContent='No local recommendations. Run the planner to request public issues from GitHub.';return;}
    if (!items) {
      const query='is:issue is:open archived:false label:"good first issue" language:'+stack;
      const response=await fetch('https://api.github.com/search/issues?per_page=12&sort=updated&q='+encodeURIComponent(query),{credentials:'omit',signal:AbortSignal.timeout(10000)});
      if (!response.ok) throw Error();
      items=(await response.json()).items.map(i=>({title:i.title,url:i.html_url,repo:i.repository_url.split('/repos/').pop(),updated:i.updated_at,comments:i.comments,assigned:!!i.assignees.length}));
    }
    if(version!==generation)return;
    const ranked=items.filter(i=>discussion?i.comments>0:!i.assigned).sort((a,b)=>discussion?b.comments-a.comments:b.updated.localeCompare(a.updated)).slice(0,3);
    list.replaceChildren();
    if(!ranked.length)list.textContent='No matches in the recent sample. Try another stack or priority.';
    for(const item of ranked){
      const article=card(item);
      article.append(element('p',discussion?item.comments+' comments. Read the latest discussion and identify an unanswered question.':'Unassigned at last refresh. Check the issue and confirm scope with its maintainer.'));
      article.append(action('Add to queue',event=>{if(!store.enabled()){node('stamp').textContent='Enable browser saving in Your task queue before adding issues.';return;}if(!queue.some(task=>task.url===item.url))queue.push({...item,status:'backlog',done:false});persist();event.target.textContent='Added to queue';}));
      list.append(article);
    }
  } catch {if(version===generation)list.textContent='Discovery unavailable. Retry or use the opportunity desk.';}
}
node('plan').onsubmit=event=>{event.preventDefault();plan(true);};
renderQueue();
bindStorage(()=>{queue=store.read(key);renderQueue();});
try {
  const response=await fetch('feed.json?v=workbench-3',{cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error();
  feed=await response.json();
  node('count').textContent=feed.items.length;
  node('repos').textContent=new Set(feed.items.map(i=>i.repo)).size;
  node('stamp').textContent='Feed refreshed '+new Date(feed.generated).toLocaleString();
} catch {node('stamp').textContent='Feed unavailable. Run the planner to request issues from GitHub.';}
plan();