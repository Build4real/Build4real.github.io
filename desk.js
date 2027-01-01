import {store,bindStorage} from './privacy-ui.mjs';
import {githubIssue} from './hub-model.mjs';
const el = id => document.getElementById(id);
let saved = [];
saved=store.read('b4r-shortlist');
let currentRows=[], currentShortlist=false;
let generation = 0;
function render(rows, shortlist) {
  currentRows=rows;currentShortlist=shortlist;
  const list = el('results');
  list.replaceChildren();
  el('heading').textContent = (shortlist ? 'Your shortlist' : 'Opportunity feed') + ' · ' + rows.length;
  if (!rows.length) list.textContent = shortlist ? 'Save an issue to start your shortlist.' : 'No matching issues. Try another topic.';
  for (const row of rows) {
    const url=githubIssue(row.url); if(!url)continue;
    const card = document.createElement('article'), info = document.createElement('div');
    const link = document.createElement('a'), detail = document.createElement('small'), action = document.createElement('button');
    link.href = url; link.textContent = row.title;
    detail.textContent = row.repo + ' · Updated ' + String(row.updated||'').slice(0,10);
    const exists = saved.some(item => item.url === row.url);
    action.textContent = exists ? 'Remove' : 'Save';
    action.onclick = () => {
      if(!store.enabled()){el('status').textContent='Enable browser saving before adding a shortlist item.';return;}
      saved = exists ? saved.filter(item => item.url !== row.url) : [...saved,row];
      if(!store.write('b4r-shortlist',saved))el('status').textContent='Shortlist changes could not be saved.';
      saved=store.read('b4r-shortlist');
      render(shortlist ? saved : rows,shortlist);
    };
    info.append(detail,link); card.append(info,action); list.append(card);
  }
}
async function run(command,live=false) {
  const id = ++generation;
  if (/^(show )?(saved|shortlist)$/i.test(command.trim())) {
    el('status').textContent = store.enabled()?'Saved on this device':'Browser saving is off'; render(saved,true); return;
  }
  const topic = command.replace(/^(find|show|search for|search)\s+/i,'').replace(/\s+(issues|opportunities)$/i,'').trim();
  el('status').textContent = live?'Searching GitHub for open good first issues…':'Searching the local public feed…';
  let rows, source;
  try {
    if(!live) throw Error();
    const query = ['is:issue is:open archived:false label:"good first issue"',topic].filter(Boolean).join(' ');
    const response = await fetch('https://api.github.com/search/issues?sort=updated&per_page=24&q=' + encodeURIComponent(query),{credentials:'omit',signal:AbortSignal.timeout(9000)});
    if (!response.ok) throw Error();
    rows = (await response.json()).items.map(i => ({url:i.html_url,title:i.title,repo:i.repository_url.split('/').slice(-2).join('/'),updated:i.updated_at}));
    source = 'Live GitHub search';
  } catch {
    try {
      const data = await (await fetch('feed.json?v=workbench-3',{cache:'no-cache'})).json();
      rows = data.items.filter(i => (i.title+' '+i.repo).toLowerCase().includes(topic.toLowerCase()));
      source = 'Cached GitHub feed · '+data.generated.slice(0,10);
    } catch {if(id===generation){el('status').textContent='Search unavailable. Retry or open your shortlist.';el('results').replaceChildren();el('heading').textContent='Opportunity feed';}return;}
  }
  if(id!==generation)return;
  el('status').textContent = source + ' · ' + rows.length + ' results'; render(rows,false);
}
el('ask').onsubmit = event => {event.preventDefault();run(el('prompt').value,event.submitter?.value==='live');};
el('presets').onclick = event => {if(event.target.tagName==='BUTTON'){el('prompt').value=event.target.textContent;run(el('prompt').value);}};
el('all').onclick = () => {el('prompt').value='';run('');};
bindStorage(()=>{saved=store.read('b4r-shortlist');render(currentShortlist?saved:currentRows,currentShortlist);});
run('');