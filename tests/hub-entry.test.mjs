import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Minimal DOM harness exercises the actual browser entry module; layout still
// requires a browser. All fetches are scoped to the local catalog fixture.
class Element {
  constructor(tag='div', value='') {
    this.tagName = tag.toUpperCase();
    this.value = value;
    this.dataset = {};
    this.attributes = new Map();
    this.events = new Map();
    this.children = [];
    this.textContent = '';
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  addEventListener(type, listener) { this.events.set(type,listener); }
  setAttribute(key,value) { this.attributes.set(key,String(value)); }
  getAttribute(key) { return this.attributes.get(key); }
  dispatch(type) { this.events.get(type)?.({preventDefault(){}}); }
  focus() { this.focused=true; }
  reset() {}
}

test('hub entry honors explicit deep-link topics, quick filters, level and reset',async()=>{
 const ids=new Map();
 for(const id of ['resource-search','resource-type','resource-level','resource-count','resources','resource-reset','lanes','task-status','challenge-proposal','add-task','task-title','task-url']) ids.set(id,new Element());
 ids.get('resource-type').value='all';
 ids.get('resource-level').value='all';
 const topics=['all','mcp','skills','tools','curriculum','problems','events'];
 const buttons=topics.map(topic=>{const n=new Element('button');n.dataset.topic=topic;return n;});
 const counts=topics.map(topic=>{const n=new Element('span');n.dataset.topicCount=topic;return n;});
 const links=['mcp','skills','curriculum'].map(filter=>{const n=new Element('a');n.dataset.filter=filter;return n;});
 let storageReads=0,writes=0,fetches=[];
 const catalog=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url)));
 // Synthetic records guarantee this interaction test is independent of release
 // timing; production catalog entries are exercised by the model tests.
 catalog.curriculum.push({id:'test-agent-skills',name:'Agent Skills synthetic fixture',category:'Agent Skills',summary:'Write SKILL.md',level:'beginner',deliverable:'Local example',source_url:'https://example.org/',steps:['write','test']});
 const oldGlobals={};
 for(const key of ['document','window','location','fetch']) oldGlobals[key]=Object.getOwnPropertyDescriptor(globalThis,key);
 const define=(key,value)=>Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
 define('document',{
   getElementById:id=>ids.get(id),
   createElement:tag=>new Element(tag),
   querySelector:()=>null,
   querySelectorAll:selector=>selector==='[data-topic]'?buttons:selector==='[data-topic-count]'?counts:selector==='[data-filter]'?links:[]
 });
 define('window',{localStorage:{getItem(){storageReads++;return null;},setItem(){writes++;}},addEventListener(){},location:{assign(){throw Error('unexpected external navigation');}}});
 define('location',{search:'?topic=mcp'});
 define('fetch',async url=>{fetches.push(url);return {ok:true,json:async()=>catalog};});
 try{
   await import('../hub.js?entry-test');
   const type=ids.get('resource-type'),search=ids.get('resource-search'),level=ids.get('resource-level'),results=ids.get('resources'),status=ids.get('resource-count');
   assert.equal(type.value,'mcp');
   assert.equal(buttons[1].getAttribute('aria-pressed'),'true');
   assert.ok(results.children.some(card=>card.children.some(el=>el.textContent.includes('MCP'))));
   assert.equal(Number(counts[1].textContent),results.children.length);
   assert.ok(Number(counts[1].textContent)>0);
   assert.match(status.textContent,/catalog entries/);
   buttons[2].dispatch('click');
   assert.equal(type.value,'skills');
   assert.equal(buttons[2].getAttribute('aria-pressed'),'true');
   assert.equal(buttons[1].getAttribute('aria-pressed'),'false');
   assert.ok(results.children.some(card=>card.children.some(el=>el.textContent==='Agent Skills synthetic fixture')));
   level.value='beginner'; level.dispatch('change');
   assert.equal(type.value,'skills');
   search.value='not-a-real-entry-12345';search.dispatch('input');
   assert.equal(results.children[0].children[0].textContent,'No matching entries');
   ids.get('resource-reset').dispatch('click');
   assert.equal(type.value,'all');assert.equal(level.value,'all');assert.equal(search.value,'');
   assert.ok(results.children.length>35);
   assert.equal(Number(counts[0].textContent),results.children.length);
   links[0].dispatch('click');
   assert.equal(type.value,'mcp');
   assert.equal(fetches.length,1);
   assert.match(fetches[0],/^\.\/data\/catalog\.json\?/);
   assert.ok(storageReads>0);
   assert.equal(writes,0,'no writes before explicit opt in');
 } finally {
   for(const [key,descriptor] of Object.entries(oldGlobals)) {
     if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];
   }
 }
});
