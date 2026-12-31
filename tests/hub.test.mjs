import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {safeURL,githubIssue,taskState,setTaskState,catalogRows,filterRows} from '../hub-model.mjs';
test('URL validation',()=>{assert.equal(safeURL('javascript:alert(1)'),null);assert.equal(safeURL('https://u:p@example.com/'),null);assert.equal(githubIssue('https://github.com.example.com/a/b/issues/1'),null);assert.equal(githubIssue('https://github.com/a/b/issues/1?x=2'),'https://github.com/a/b/issues/1');});
test('queue compatibility',()=>{assert.equal(taskState({done:false}),'doing');assert.equal(taskState({done:true,status:'backlog'}),'done');const t=setTaskState({title:'a',done:true},'backlog');assert.equal(t.done,false);assert.equal(taskState(t),'backlog');assert.throws(()=>setTaskState(t,'invalid'));});
test('catalog and expiry',()=>{const c=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url)));const rows=catalogRows(c, Date.parse('2030-01-01'));assert.ok(rows.length>10);assert.ok(rows.filter(x=>x.type==='events').every(x=>!x.deadline_utc||x.tag==='Deadline passed'));assert.ok(filterRows(rows,'git','all').length);assert.ok(filterRows(rows,'','learning').length);assert.equal(filterRows(rows,'zznotfoundzz','all').length,0);assert.ok(rows.every(x=>safeURL(x.source_url)));});
