import {store,bindStorage,bindProposal} from './privacy-ui.mjs';
import {queueKey,lanes,safeURL,githubIssue,taskState,setTaskState,catalogRows,filterRows} from './hub-model.mjs?v=curriculum-1';
const node = id => document.getElementById(id);
const make = (tag,text,cls) => { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; if(cls)el.className=cls; return el; };
let rows = [];
function renderResources() {
  const matches = filterRows(rows,node('resource-search').value,node('resource-type').value,node('resource-level').value);
  node('resource-count').textContent = matches.length + ' matching resources, modules and challenges';
  const cards = matches.map(item => {
    const card = make('article',undefined,'resource-card');
    card.append(make('span',item.tag || item.category,'tag'),make('h3',item.name),make('p',item.summary));
    if(item.detail)card.append(make('p',item.type==='curriculum' ? 'Build: '+item.detail : item.detail));
    if(item.type==='curriculum'){
      card.append(make('small',item.prerequisiteNames?.length?'Prerequisites: '+item.prerequisiteNames.join(', '):'Prerequisites: none'));
      if(item.problemNames?.length)card.append(make('small','Related problem briefs: '+item.problemNames.join(', ')));
      for(const entry of item.references ?? []){const url=safeURL(entry.url);if(url){const a=make('a',entry.name+' ↗');a.href=url;card.append(a);}}
    }
    if(item.steps?.length){const steps=make('details');steps.append(make('summary',item.type==='curriculum'?'Learning steps':'Roadmap steps'));const list=make('ol');item.steps.forEach(s=>list.append(make('li',s)));steps.append(list);card.append(steps);}
    if(item.challenge_summary){
      const labels={'official':'Organizer-published problem summary','themes':'Organizer themes (not fixed problems)','not-published':'Problems not published or verified','not-verified':'Details not verified'};
      card.append(make('small',labels[item.challenge_status] || 'Check organizer details'));
      if(item.challenge_summary !== item.summary) card.append(make('p',item.challenge_summary));
      const challenge = safeURL(item.challenge_source_url); if(challenge && challenge !== safeURL(item.source_url)){const a=make('a','Challenge source ↗');a.href=challenge;card.append(a);}
      for(const entry of item.challenge_links ?? []){const url=safeURL(entry.url);if(url){const a=make('a',entry.name+' ↗');a.href=url;card.append(a);}}
      if(item.suggested_build)card.append(make('small','Independent build idea: '+item.suggested_build));
    }
    if(item.acceptance?.length){const details=make('details');details.append(make('summary','Acceptance criteria'));const list=make('ul');item.acceptance.forEach(s=>list.append(make('li',s)));details.append(list);card.append(details);}
    if(item.issue_url){const url=githubIssue(item.issue_url);if(url){const a=make('a','View Build Lab issue ↗');a.href=url;card.append(a);}}
    if(item.eligibility)card.append(make('small','Eligibility: '+item.eligibility));
    if(item.limitations)card.append(make('small',item.limitations));
    if(item.source_checked_at)card.append(make('small','Source checked '+item.source_checked_at));
    const link = safeURL(item.source_url);if(link){ const a=make('a','Official source ↗');a.href=link;card.append(a);}
    return card;
  });
  node('resources').replaceChildren(...cards);
  if (!cards.length)node('resources').append(make('p','No results. Try a broader query or category.'));
}
node('resource-search').addEventListener('input',renderResources);
node('resource-type').addEventListener('change',()=>{
  if(node('resource-type').value!=='curriculum')node('resource-level').value='all';
  renderResources();
});
node('resource-level').addEventListener('change',()=>{
  if(node('resource-level').value!=='all')node('resource-type').value='curriculum';
  renderResources();
});
document.querySelectorAll('[data-filter]').forEach(link=>link.addEventListener('click',()=>{node('resource-type').value=link.dataset.filter;node('resource-level').value='all';renderResources();}));
try {
  const response = await fetch('./data/catalog.json?v=curriculum-1',{signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error();
  rows = catalogRows(await response.json());
  renderResources();
} catch {node('resource-count').textContent='Local catalog unavailable. Use official source links in the community workspace.';}
let queue=[];
function readQueue(){queue=store.read(queueKey);}
function saveQueue(message){node('task-status').textContent=store.write(queueKey,queue)?message:'Task changes could not be saved.';readQueue();renderBoard();}
const labels={backlog:'Backlog',doing:'In progress',done:'Done'};
function renderBoard(){
  const columns=lanes.map(status=>{
    const lane=make('section',undefined,'lane'),tasks=queue.filter(t=>taskState(t)===status);
    lane.append(make('h3',labels[status]+' · '+tasks.length));
    if(!tasks.length)lane.append(make('small','No tasks yet.'));
    for(const task of tasks){const card=make('article',undefined,'task');card.append(make('p',task.title));
      const link=githubIssue(task.url);if(link){const a=make('a','View GitHub issue ↗');a.href=link;card.append(a);}
      const select=make('select');select.setAttribute('aria-label','Status for '+task.title);
      for(const s of lanes){const option=make('option',labels[s]);option.value=s;option.selected=status===s;select.append(option);}
      select.addEventListener('change',()=>{queue=queue.map(t=>t.url===task.url?setTaskState(t,select.value):t);saveQueue('Moved '+task.title+' to '+labels[select.value]+'.');});
      card.append(select,document.createElement('br'));const remove=make('button','Remove');remove.type='button';remove.setAttribute('aria-label','Remove '+task.title);
      remove.addEventListener('click',()=>{queue=queue.filter(t=>t.url!==task.url);saveQueue('Removed '+task.title+'.');});card.append(remove);lane.append(card);
    }return lane;
  });node('lanes').replaceChildren(...columns);
}
readQueue();renderBoard();
bindStorage(()=>{readQueue();renderBoard();});
bindProposal(node('challenge-proposal'),'https://github.com/Build4real/build-lab/issues/new?template=challenge.yml');
node('add-task').addEventListener('submit',e=>{
  e.preventDefault();if(!store.enabled()){node('task-status').textContent='Enable browser saving before adding a task.';return;}const title=node('task-title').value.trim(),raw=node('task-url').value.trim();if(!title)return;
  const url=raw?githubIssue(raw):'local:'+crypto.randomUUID();
  if(!url){node('task-status').textContent='Enter a public GitHub issue URL, or leave it blank.';return;}
  if(queue.some(t=>t.url===url)){node('task-status').textContent='That issue is already on your board.';return;}
  queue.push({title,url,repo:raw?new URL(url).pathname.split('/').slice(1,3).join('/'):'Personal task',status:'backlog',done:false});node('add-task').reset();saveQueue('Task added to backlog.');
});
