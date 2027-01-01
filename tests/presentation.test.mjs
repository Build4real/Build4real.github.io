import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const file = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('every portal route has shared navigation, local theme and privacy link',()=>{
 for(const route of ['index.html','hub.html','desk.html','privacy.html']){
  const html=file(route);
  assert.match(html,/class="site-header"/);
  assert.match(html,/href="workspace\.css(?:\?v=workbench-2)?"/);
  assert.match(html,/href="privacy\.html"/);
  assert.match(html,/href="#content"/);
  assert.match(html,/id="content"/);
  assert.match(html,/name="referrer" content="no-referrer"/);
  assert.doesNotMatch(html,/<(?:script|link)\b[^>]+(?:src|href)="https?:\/\//);
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length,route+' duplicate ID');
 }
});
test('hero visual is locally packaged and supports reduced motion and pause',()=>{
 for(const route of ['index.html','hub.html']){
  const html=file(route);
  assert.match(html,/data-network-scene/);
  assert.match(html,/src="network\.svg(?:\?v=workbench-2)?"/);
  assert.match(html,/data-scene-toggle/);
  assert.match(html,/src="network\.js(?:\?v=workbench-2)?"/);
 }
 const js=file('network.js'), workflow=file('.github/workflows/discovery.yml');
 assert.match(js,/prefers-reduced-motion/);
 assert.match(js,/cancelAnimationFrame/);
 assert.match(js,/IntersectionObserver/);
 assert.doesNotMatch(js,/aria-pressed/);
 assert.match(file('workspace.css'),/\.scene-toggle\{min-height:44px/);
 assert.doesNotMatch(js,/\bfetch\s*\(|\blocalStorage\b|\bXMLHttpRequest\b/);
 assert.match(workflow,/network\.js network\.svg site\//);
 assert.ok(existsSync(new URL('../network.svg',import.meta.url)));
});
test('existing interactive feature selectors remain available',()=>{
 const ids={ 'index.html':['plan','stack','goal-type','recommendations','queue','stamp','count','repos','active','pitch','adult','public_safe','threads','refresh'], 'hub.html':['resource-search','resource-type','resource-reset','resource-count','resources','add-task','task-title','task-url','lanes','task-status','challenge-proposal','adult','public_safe'], 'desk.html':['ask','prompt','presets','status','heading','all','results']};
 for(const [page,selectors] of Object.entries(ids)){
  const html=file(page);
  for(const id of selectors)assert.ok(html.includes('id="'+id+'"'),page+' missing '+id);
  assert.match(html,/data-storage-enable/);
  assert.match(html,/data-storage-clear/);
  assert.match(html,/data-storage-fresh/);
 }
});


test('home deep links, hub topic controls and reset expose MCP and skills without remote assets',()=>{
 const home=file('index.html'),hub=file('hub.html'),js=file('hub.js');
 for(const topic of ['mcp','skills']){
  assert.match(home,new RegExp('hub.html\\?topic='+topic+'#discover'));
  assert.match(hub,new RegExp('data-topic="'+topic+'"'));
  assert.match(hub,new RegExp('data-topic-count="'+topic+'"'));
  assert.match(hub,new RegExp('<option value="'+topic+'"'));
  assert.match(hub,new RegExp('data-filter="'+topic+'"'));
 }
 assert.match(js,/URLSearchParams\(location.search\)/);
 assert.match(js,/catalogTopics.includes\(initialTopic\)/);
 assert.match(js,/aria-pressed/);
 assert.match(js,/resource-reset/);
 assert.match(js,/textContent/);
});
