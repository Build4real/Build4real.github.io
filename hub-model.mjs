export const queueKey = 'build4real-task-queue-v1';
export const lanes = ['backlog','doing','done'];
export function safeURL(value) {
  if (typeof value !== 'string') return null;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : null; }
  catch { return null; }
}
export function githubIssue(value) {
  const url = safeURL(value);
  if (!url) return null;
  const u = new URL(url);
  return u.hostname === 'github.com' && !u.port && /^\/[\w.-]+\/[\w.-]+\/issues\/\d+\/?$/.test(u.pathname) ? u.origin + u.pathname.replace(/\/$/, '') : null;
}
export function taskState(task) {
  if (task.done) return 'done';
  return task.status === 'backlog' ? 'backlog' : 'doing';
}
export function setTaskState(task, status) {
  if (!lanes.includes(status)) throw new Error('Invalid status');
  return {...task, status, done:status === 'done'};
}
export function opportunityStatus(event, now = Date.now()) {
  if (event.status === 'closed') return 'closed';
  if (event.status === 'unconfirmed') return 'verify';
  const date = key => {
    const value=event[key];
    return typeof value==='string' && value.endsWith('Z') && Number.isFinite(Date.parse(value)) ? Date.parse(value) : null;
  };
  let registration=date('registration_deadline_utc'), submission=date('submission_deadline_utc');
  const deadline=date('deadline_utc'), start=date('submission_start_utc'), kind=event.deadline_kind;
  if (kind==='registration' || kind==='registration-and-submission') registration ??= deadline;
  if (kind==='submission' || kind==='registration-and-submission') submission ??= deadline;
  if (submission!==null && now>=submission) return 'submission-closed';
  if (registration!==null && now>=registration) return submission!==null?'registration-closed-submission-ahead':'registration-closed';
  if (registration===null && submission===null && deadline!==null && now>=deadline) return 'expired';
  if (start!==null && now<start || event.status==='upcoming' && start===null) return 'upcoming';
  if (registration!==null) return 'registration-listed';
  if (submission!==null) return 'verify-registration';
  if (deadline!==null) return start!==null?'open':event.status;
  return 'verify';
}
const opportunityLabels = {
  closed:'Closed', expired:'Deadline passed', upcoming:'Upcoming', open:'Listed as open',
  verify:'Verify organizer details', 'verify-registration':'Verify registration',
  'registration-listed':'Registration listed', 'registration-closed':'Registration closed',
  'registration-closed-submission-ahead':'Registration closed · submission deadline ahead',
  'submission-closed':'Submission closed'
};
export function registrationDetails(event, now = Date.now()) {
  if (['closed','expired','submission-closed','registration-closed','registration-closed-submission-ahead'].includes(opportunityStatus(event,now))) return null;
  const link=safeURL(event.registration_url);
  const otherLinks=[event.source_url,event.challenge_source_url,...(event.challenge_links??[]).map(entry=>entry.url)].map(safeURL);
  return link && !otherLinks.includes(link)?link:null;
}
export function catalogRows(catalog, now = Date.now()) {
  const modules = new Map((catalog.curriculum ?? []).map(x=>[x.id,x.name]));
  const problems = new Map((catalog.problem_statements ?? []).map(x=>[x.id,x.name]));
  return [
    ...(catalog.curriculum ?? []).map(x => ({...x,type:'curriculum',detail:x.deliverable,tag:x.level+' · '+x.category,prerequisiteNames:(x.prerequisites ?? []).map(id=>modules.get(id) ?? id),problemNames:(x.problem_ids ?? []).map(id=>problems.get(id) ?? id)})),
    ...(catalog.resources ?? []).map(x => ({...x, type:x.category === 'Student benefits' ? 'benefits' : 'tools', detail:x.next_step, tag:x.access})),
    ...(catalog.roadmaps ?? []).map(x => ({...x,type:'learning',detail:x.deliverable,tag:'Roadmap'})),
    ...(catalog.opportunities ?? []).map(x => ({...x,type:'events',tag:opportunityLabels[opportunityStatus(x,now)] ?? 'Verify organizer details',registrationDetails:registrationDetails(x,now),detail:x.deadline_original ? 'Deadline: '+x.deadline_original : 'Verify deadline with organizer'})),
    ...(catalog.problem_statements ?? []).map(x => ({...x,type:'problems',tag:x.source_kind === 'archived-challenge' ? 'Archived challenge inspiration' : 'Source-inspired brief',detail:x.region+' · '+x.source_organization})),
    ...(catalog.roadmaps ?? []).map(x => ({...x,id:'project-'+x.id,type:'projects',detail:x.deliverable,tag:'Project path'}))
  ];
}
// Topics are derived from explicit protocol/skill terminology, not a new catalog schema.
export const catalogTopics = ['all','mcp','skills','tools','curriculum','learning','events','problems','projects','benefits'];
const topicText = row => [row.id,row.name,row.category,row.summary,row.detail,...(row.steps ?? []),...(row.references ?? []).map(reference=>reference.name)].filter(Boolean).join(' ');
export function matchesTopic(row, topic) {
  if (topic === 'all') return true;
  if (topic !== 'mcp' && topic !== 'skills') return row.type === topic;
  // Project-path rows mirror roadmap records; avoid counting them twice in topics.
  if (!['tools','curriculum','learning'].includes(row.type)) return false;
  const text=topicText(row);
  if (topic==='mcp') return /\bMCP\b|model context protocol/i.test(text);
  return /\b(?:agent|codex|claude)[\s-]+skills?\b|\bskill\.md\b|\bskills?[\s-]+(?:registry|specification|loader|autho?r(?:ing)?)\b/i.test(text);
}
export function filterRows(rows, search, type, level = 'all') {
  const query = search.trim().toLowerCase();
  return rows.filter(x => matchesTopic(x,type) && (level === 'all' || x.type === 'curriculum' && x.level === level) && [topicText(x),x.eligibility,x.limitations,x.tag,x.challenge_summary,x.suggested_build,x.region,x.source_organization,x.level,...(x.acceptance ?? []),...(x.prerequisiteNames ?? []),...(x.problemNames ?? [])].join(' ').toLowerCase().includes(query));
}
