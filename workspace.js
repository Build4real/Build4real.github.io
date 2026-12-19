const repo = 'https://github.com/Build4real/Build4real.github.io';
const issues = repo + '/issues';
const threads = document.querySelector('#threads');
const refresh = document.querySelector('#refresh');

document.querySelector('#pitch').addEventListener('submit', event => {
  event.preventDefault();
  const field = id => document.getElementById(id).value.trim();
  const params = new URLSearchParams({
    title: '[Project] ' + field('name'),
    body: '## Project goal\n' + field('goal') + '\n\n## Help wanted\n' + field('help')
  });
  location.assign(issues + '/new?' + params);
});

function projectCard(issue) {
  const card = document.createElement('article');
  card.className = 'project';
  const title = document.createElement('h3');
  const link = document.createElement('a');
  link.href = issues + '/' + issue.number;
  link.textContent = issue.title.replace(/^\[Project\]\s*/i, '');
  title.append(link);
  const goal = document.createElement('p');
  goal.textContent = (issue.body || '').replace(/^## Project goal\s*/i, '').split('## Help wanted')[0].trim().slice(0,240);
  const meta = document.createElement('small');
  meta.textContent = '@' + issue.user.login + ' · ' + issue.comments + (issue.comments === 1 ? ' reply' : ' replies');
  card.append(title, goal, meta);
  return card;
}

async function loadBoard() {
  refresh.disabled = true;
  try {
    const q = 'repo:Build4real/Build4real.github.io is:issue is:open "[Project]" in:title';
    const response = await fetch('https://api.github.com/search/issues?sort=updated&per_page=50&q=' + encodeURIComponent(q), {cache:'no-store', signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw new Error('Board unavailable');
    const data = await response.json();
    const projects = data.items.filter(issue => /^\[Project\]/i.test(issue.title));
    threads.replaceChildren(...projects.map(projectCard));
    if (!projects.length) threads.textContent = 'No open project proposals yet. Propose the first project above.';
  } catch {
    threads.textContent = 'The board could not refresh. Use View on GitHub to see the latest projects.';
  } finally {
    refresh.disabled = false;
  }
}
refresh.addEventListener('click', loadBoard);
loadBoard();