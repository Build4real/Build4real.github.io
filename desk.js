const el = id => document.getElementById(id);
let saved = [];
try { saved = JSON.parse(localStorage.getItem('b4r-shortlist') || '[]'); } catch {}
let generation = 0;
function render(rows, shortlist) {
  const list = el('results');
  list.replaceChildren();
  el('heading').textContent = (shortlist ? 'Your shortlist' : 'Opportunity feed') + ' · ' + rows.length;
  if (!rows.length) list.textContent = shortlist ? 'Save an issue to start your shortlist.' : 'No matching issues. Try another topic.';
  for (const row of rows) {
    if (!row.url.startsWith('https://github.com/')) continue;
    const card = document.createElement('article'), info = document.createElement('div');
    const link = document.createElement('a'), detail = document.createElement('small'), action = document.createElement('button');
    link.href = row.url; link.textContent = row.title;
    detail.textContent = row.repo + ' · Updated ' + row.updated.slice(0,10);
    const exists = saved.some(item => item.url === row.url);
    action.textContent = exists ? 'Remove' : 'Save';
    action.onclick = () => {
      saved = exists ? saved.filter(item => item.url !== row.url) : [...saved,row];
      try {localStorage.setItem('b4r-shortlist', JSON.stringify(saved));} catch {el('status').textContent = 'Storage unavailable. Shortlist lasts for this session.';}
      render(shortlist ? saved : rows,shortlist);
    };
    info.append(detail,link); card.append(info,action); list.append(card);
  }
}
async function run(command) {
  const id = ++generation;
  if (/^(show )?(saved|shortlist)$/i.test(command.trim())) {
    el('status').textContent = 'Saved on this device'; render(saved,true); return;
  }
  const topic = command.replace(/^(find|show|search for|search)\s+/i,'').replace(/\s+(issues|opportunities)$/i,'').trim();
  el('status').textContent = 'Searching GitHub for open good first issues…';
  let rows, source;
  try {
    const query = ['is:issue is:open archived:false label:"good first issue"',topic].filter(Boolean).join(' ');
    const response = await fetch('https://api.github.com/search/issues?sort=updated&per_page=24&q=' + encodeURIComponent(query),{signal:AbortSignal.timeout(9000)});
    if (!response.ok) throw Error();
    rows = (await response.json()).items.map(i => ({url:i.html_url,title:i.title,repo:i.repository_url.split('/').slice(-2).join('/'),updated:i.updated_at}));
    source = 'Live GitHub search';
  } catch {
    try {
      const data = await (await fetch('feed.json',{cache:'no-cache'})).json();
      rows = data.items.filter(i => (i.title+' '+i.repo).toLowerCase().includes(topic.toLowerCase()));
      source = 'Cached GitHub feed · '+data.generated.slice(0,10);
    } catch {if(id===generation){el('status').textContent='Search unavailable. Retry or open your shortlist.';el('results').replaceChildren();el('heading').textContent='Opportunity feed';}return;}
  }
  if(id!==generation)return;
  el('status').textContent = source + ' · ' + rows.length + ' results'; render(rows,false);
}
el('ask').onsubmit = event => {event.preventDefault();run(el('prompt').value);};
el('presets').onclick = event => {if(event.target.tagName==='BUTTON'){el('prompt').value=event.target.textContent;run(el('prompt').value);}};
el('all').onclick = () => {el('prompt').value='';run('');};
run('');