import test from 'node:test';
import assert from 'node:assert/strict';
import {localStore,storageKeys,approvedProposal} from '../privacy-store.mjs';
import {githubIssue,safeURL} from '../hub-model.mjs';
function fakeStorage(initial=[]) {
  const map=new Map(initial), writes=[], removes=[], reads=[];
  return {map,writes,removes,reads,getItem(k){reads.push(k);return map.get(k)??null;},setItem(k,v){writes.push(k);map.set(k,v);},removeItem(k){removes.push(k);map.delete(k);}};
}
const task={title:'<img src=x onerror=alert(1)>',url:'https://github.com/owner/repo/issues/1'};
test('legacy local records are not loaded or written before explicit opt-in',()=>{
  const fake=fakeStorage([[storageKeys.queue,JSON.stringify([task])]]), store=localStore(fake);
  assert.deepEqual(store.read(storageKeys.queue),[]);
  assert.equal(store.write(storageKeys.queue,[task]),false);
  assert.deepEqual(fake.writes,[]);
  assert.ok(!fake.reads.includes(storageKeys.queue));
  assert.equal(store.enable(),true);
  assert.deepEqual(store.read(storageKeys.queue),[task]);
  assert.equal(store.write(storageKeys.shortlist,[task]),true);
  assert.equal(store.write('unrelated',[task]),false);
});
test('starting fresh explicitly removes old records instead of restoring them',()=>{
  const fake=fakeStorage([[storageKeys.queue,JSON.stringify([task])],[storageKeys.shortlist,JSON.stringify([task])],['other','keep']]),store=localStore(fake);
  assert.deepEqual(store.read(storageKeys.queue),[]);
  assert.equal(store.startFresh(),true);
  assert.equal(store.enabled(),true);
  assert.deepEqual(store.read(storageKeys.queue),[]);
  assert.deepEqual(store.read(storageKeys.shortlist),[]);
  assert.equal(fake.map.get('other'),'keep');
  assert.equal(store.write(storageKeys.queue,[task]),true);
  assert.deepEqual(store.read(storageKeys.queue),[task]);
  const failing=fakeStorage([[storageKeys.queue,JSON.stringify([task])]]);
  failing.removeItem=()=>{throw Error('denied')};
  const denied=localStore(failing);
  assert.equal(denied.startFresh(),false);
  assert.equal(denied.enabled(),false);
});
test('clear removes both local collections and preference, not unrelated origin data',()=>{
  const fake=fakeStorage([['other','keep']]), store=localStore(fake);
  store.enable();store.write(storageKeys.queue,[task]);store.write(storageKeys.shortlist,[task]);
  assert.equal(store.clear(),true);assert.equal(store.enabled(),false);
  assert.deepEqual(store.read(storageKeys.queue),[]);
  assert.deepEqual([...fake.map.entries()],[['other','keep']]);
  assert.deepEqual(new Set(fake.removes),new Set(Object.values(storageKeys)));
});
test('invalid or denied storage degrades safely',()=>{
  const fake=fakeStorage([[storageKeys.permission,'yes'],[storageKeys.queue,'not JSON'],[storageKeys.shortlist,JSON.stringify([null,{},task])]]);
  const store=localStore(fake);
  assert.deepEqual(store.read(storageKeys.queue),[]);
  assert.deepEqual(store.read(storageKeys.shortlist),[task]);
  const denied=localStore(undefined);
  assert.equal(denied.enabled(),false);assert.equal(denied.enable(),false);assert.equal(denied.clear(),false);
});
test('public proposal requires both affirmations, checked in DOM before navigation',()=>{
  const form={elements:{adult:{checked:false},public_safe:{checked:false}}};
  assert.equal(approvedProposal(form),false);form.elements.adult.checked=true;
  assert.equal(approvedProposal(form),false);form.elements.public_safe.checked=true;
  assert.equal(approvedProposal(form),true);form.elements.adult.checked=false;
  assert.equal(approvedProposal(form),false);
});
test('links to public issues reject credentials and foreign origins',()=>{
  assert.equal(githubIssue('https://github.com@example.org/a/b/issues/1'),null);
  assert.equal(githubIssue('https://github.com.evil.test/a/b/issues/1'),null);
  assert.equal(githubIssue('javascript:alert(1)'),null);
  assert.equal(githubIssue('https://github.com/a/b/issues/1?token=secret#private'),'https://github.com/a/b/issues/1');
  assert.equal(safeURL('data:text/html,<img onerror=alert(1)>'),null);
});
test('privacy controls enforce confirmation and proposal click does not transmit input',async()=>{
  const fake=fakeStorage(), handlers={}, elements={};
  const make=()=>({disabled:false,textContent:'',addEventListener(type,fn){this[type]=fn;}});
  for(const selector of ['[data-storage-status]','[data-storage-enable]','[data-storage-clear]','[data-storage-fresh]'])elements[selector]=make();
  let confirmResult=false, navigations=[], changes=0;
  globalThis.window={localStorage:fake,confirm:()=>confirmResult,addEventListener:(name,fn)=>handlers[name]=fn,location:{assign:x=>navigations.push(x)}};
  globalThis.document={querySelector:s=>elements[s]};
  try{
    const {store,bindStorage,bindProposal}=await import('../privacy-ui.mjs');
    bindStorage(()=>changes++);
    assert.equal(fake.writes.length,0);assert.equal(elements['[data-storage-enable]'].disabled,false);
    elements['[data-storage-enable]'].click();assert.equal(store.enabled(),true);assert.equal(changes,1);
    store.write(storageKeys.queue,[task]);
    elements['[data-storage-clear]'].click();assert.equal(store.enabled(),true);
    confirmResult=true;elements['[data-storage-clear]'].click();assert.equal(store.enabled(),false);assert.equal(changes,2);
    assert.deepEqual(store.read(storageKeys.queue),[]);
    fake.map.set(storageKeys.queue,JSON.stringify([task]));
    confirmResult=false;elements['[data-storage-fresh]'].click();
    assert.equal(store.enabled(),false);assert.equal(fake.map.has(storageKeys.queue),true);
    confirmResult=true;elements['[data-storage-fresh]'].click();
    assert.equal(store.enabled(),true);assert.deepEqual(store.read(storageKeys.queue),[]);
    const form={...make(),elements:{adult:{checked:false},public_safe:{checked:true}},reportValidity:()=>{}};
    bindProposal(form,'https://github.com/owner/repo/issues/new?template=proposal.yml');
    const event={preventDefault:()=>{}};form.submit(event);assert.deepEqual(navigations,[]);
    form.elements.adult.checked=true;form.submit(event);
    assert.deepEqual(navigations,['https://github.com/owner/repo/issues/new?template=proposal.yml']);
  } finally {delete globalThis.window;delete globalThis.document;}
});
