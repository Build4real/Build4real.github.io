import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {safeURL,githubIssue,taskState,setTaskState,catalogRows,filterRows,matchesTopic,catalogTopics,opportunityStatus,registrationDetails} from '../hub-model.mjs';
test('URL validation',()=>{assert.equal(safeURL('javascript:alert(1)'),null);assert.equal(safeURL('https://u:p@example.com/'),null);assert.equal(githubIssue('https://github.com.example.com/a/b/issues/1'),null);assert.equal(githubIssue('https://github.com/a/b/issues/1?x=2'),'https://github.com/a/b/issues/1');});
test('queue compatibility',()=>{assert.equal(taskState({done:false}),'doing');assert.equal(taskState({done:true,status:'backlog'}),'done');const t=setTaskState({title:'a',done:true},'backlog');assert.equal(t.done,false);assert.equal(taskState(t),'backlog');assert.throws(()=>setTaskState(t,'invalid'));});
test('catalog and expiry',()=>{const c=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url)));const rows=catalogRows(c, Date.parse('2030-01-01'));assert.ok(rows.length>10);assert.ok(rows.filter(x=>x.type==='events').every(x=>!x.deadline_utc||['Deadline passed','Registration closed','Submission closed'].includes(x.tag)));assert.ok(filterRows(rows,'git','all').length);assert.ok(filterRows(rows,'','learning').length);assert.equal(filterRows(rows,'zznotfoundzz','all').length,0);assert.ok(rows.every(x=>safeURL(x.source_url)));});

test('source-backed briefs and uncertain dates remain visible',()=>{const c=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url)));const rows=catalogRows(c, Date.parse('2030-01-01'));const problems=filterRows(rows,'','problems');assert.equal(problems.length,c.problem_statements.length);assert.ok(problems.some(x=>x.tag==='Archived challenge inspiration'));assert.ok(problems.every(x=>x.source_url&&x.acceptance.length>=2));assert.ok(filterRows(rows,'WHO','problems').length);assert.ok(rows.filter(x=>x.type==='events'&&!x.deadline_utc).every(x=>x.tag==='Verify organizer details'));assert.ok(filterRows(rows,'frontline','events').some(x=>x.id==='ey-techathon-7'));});

test('curriculum levels, prerequisites, linked problem names and source-safe references',()=>{const c=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url)));const rows=catalogRows(c);const all=filterRows(rows,'','curriculum');assert.equal(all.length,c.curriculum.length);for(const level of ['beginner','intermediate','advanced']){const subset=filterRows(rows,'','curriculum',level);assert.equal(subset.length,c.curriculum.filter(x=>x.level===level).length);assert.ok(subset.length>0);assert.ok(subset.every(x=>x.level===level));}assert.equal(filterRows(rows,'','events','beginner').length,0);assert.ok(filterRows(rows,'replay','curriculum','advanced').length);assert.ok(all.some(x=>x.prerequisiteNames.includes('CS and computational thinking')));assert.ok(all.some(x=>x.problemNames.includes('Food waste ledger')));assert.ok(all.every(x=>x.acceptance.length>=2&&x.deliverable&&safeURL(x.source_url)));assert.ok(all.flatMap(x=>x.references??[]).every(x=>safeURL(x.url)));});

test('stage-aware boundary statuses and safe, nonduplicate registration links',()=>{
 const reg='2026-12-31T18:29:00Z',sub='2027-01-07T18:29:00Z',event={status:'open',deadline_kind:'registration',deadline_utc:reg,registration_deadline_utc:reg,submission_deadline_utc:sub,source_url:'https://example.org/',registration_url:'https://example.org/register'};
 const r=Date.parse(reg),s=Date.parse(sub);
 assert.equal(opportunityStatus(event,r-1),'registration-listed');
 assert.equal(opportunityStatus(event,r),'registration-closed-submission-ahead');
 assert.equal(opportunityStatus(event,s-1),'registration-closed-submission-ahead');
 assert.equal(opportunityStatus(event,s),'submission-closed');
 assert.equal(opportunityStatus({...event,submission_deadline_utc:null},r),'registration-closed');
 assert.equal(opportunityStatus({...event,deadline_kind:'registration-and-submission',submission_deadline_utc:reg},r),'submission-closed');
 assert.equal(opportunityStatus({...event,status:'closed'},r),'closed');
 assert.equal(opportunityStatus({...event,status:'unconfirmed'},r),'verify');
 assert.equal(registrationDetails(event,r-1),'https://example.org/register');
 assert.equal(registrationDetails(event,r),null);
 assert.equal(registrationDetails({...event,registration_url:event.source_url},r-1),null);
 assert.equal(registrationDetails({...event,registration_url:'javascript:alert(1)'},r-1),null);
 assert.equal(registrationDetails({...event,challenge_links:[{url:event.registration_url}]},r-1),null);
 assert.equal(opportunityStatus({status:'open',deadline_utc:'invalid'},r),'verify');
 const c=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url)));
 const foss=c.opportunities.find(x=>x.id==='foss-hack-2027');
 assert.equal(opportunityStatus(foss,r),'upcoming');
 assert.equal(opportunityStatus(foss,Date.parse(foss.submission_deadline_utc)),'submission-closed');
 assert.equal(opportunityStatus({...event,status:'unconfirmed',deadline_utc:null,registration_deadline_utc:null,submission_deadline_utc:null},r),'verify');
});


test('topic routes discover explicit MCP and Agent Skills across tool and curriculum entries',()=>{
 const fixture=[
  {id:'sdk',type:'tools',name:'MCP SDK',category:'Agent protocols'},
  {id:'connect',type:'curriculum',name:'Connect model context protocol',level:'beginner',category:'Protocol'},
  {id:'portable',type:'curriculum',name:'Portable workflows',summary:'Discover and write SKILL.md files',level:'intermediate'},
  {id:'both',type:'tools',name:'Agent Skills and MCP'},
  {id:'unrelated',type:'curriculum',name:'Communication skills',level:'beginner'},
  {id:'event',type:'events',name:'MCP hackathon'}
 ];
 assert.ok(catalogTopics.includes('mcp')&&catalogTopics.includes('skills'));
 assert.deepEqual(filterRows(fixture,'','mcp').map(x=>x.id),['sdk','connect','both']);
 assert.deepEqual(filterRows(fixture,'','skills').map(x=>x.id),['portable','both']);
 assert.deepEqual(filterRows(fixture,'SKILL.md','skills','intermediate').map(x=>x.id),['portable']);
 assert.deepEqual(filterRows(fixture,'','mcp','beginner').map(x=>x.id),['connect']);
 assert.equal(matchesTopic(fixture[4],'skills'),false);
 assert.equal(matchesTopic(fixture[5],'mcp'),false);
});
