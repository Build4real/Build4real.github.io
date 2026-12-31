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
export function catalogRows(catalog, now = Date.now()) {
  const modules = new Map((catalog.curriculum ?? []).map(x=>[x.id,x.name]));
  const problems = new Map((catalog.problem_statements ?? []).map(x=>[x.id,x.name]));
  return [
    ...(catalog.curriculum ?? []).map(x => ({...x,type:'curriculum',detail:x.deliverable,tag:x.level+' · '+x.category,prerequisiteNames:(x.prerequisites ?? []).map(id=>modules.get(id) ?? id),problemNames:(x.problem_ids ?? []).map(id=>problems.get(id) ?? id)})),
    ...(catalog.resources ?? []).map(x => ({...x, type:x.category === 'Student benefits' ? 'benefits' : 'tools', detail:x.next_step, tag:x.access})),
    ...(catalog.roadmaps ?? []).map(x => ({...x,type:'learning',detail:x.deliverable,tag:'Roadmap'})),
    ...(catalog.opportunities ?? []).map(x => ({...x,type:'events',tag: x.status === 'closed' ? 'Closed' : x.deadline_utc && Date.parse(x.deadline_utc) <= now ? 'Deadline passed' : x.submission_start_utc && Date.parse(x.submission_start_utc) > now ? 'Upcoming' : !x.deadline_utc || x.registration_deadline_utc === null && x.status !== 'upcoming' ? 'Verify registration' : x.status === 'open' || x.submission_start_utc ? 'Listed as open' : x.status,detail:x.deadline_original ? 'Deadline: '+x.deadline_original : 'Verify deadline with organizer'})),
    ...(catalog.problem_statements ?? []).map(x => ({...x,type:'problems',tag:x.source_kind === 'archived-challenge' ? 'Archived challenge inspiration' : 'Source-inspired brief',detail:x.region+' · '+x.source_organization})),
    ...(catalog.roadmaps ?? []).map(x => ({...x,id:'project-'+x.id,type:'projects',detail:x.deliverable,tag:'Project path'}))
  ];
}
export function filterRows(rows, search, type, level = "all") {
  const query = search.trim().toLowerCase();
  return rows.filter(x => (type === 'all' || x.type === type) && (level === 'all' || x.type === 'curriculum' && x.level === level) && [x.name,x.category,x.summary,x.detail,x.eligibility,x.limitations,x.tag,x.challenge_summary,x.suggested_build,x.region,x.source_organization,x.level,...(x.acceptance ?? []),...(x.prerequisiteNames ?? []),...(x.problemNames ?? []),...(x.steps ?? [])].join(' ').toLowerCase().includes(query));
}
