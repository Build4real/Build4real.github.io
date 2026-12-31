import {bindProposal} from './privacy-ui.mjs';
const repo = 'https://github.com/Build4real/Build4real.github.io';
const issues = repo + '/issues';
const threads = document.querySelector('#threads');
const refresh = document.querySelector('#refresh');

bindProposal(document.querySelector('#pitch'),issues+'/new?title=%5BProject%5D%20');

function projectCard(issue) {
  const card = document.createElement('article');
  card.className = 'project';
  const title = document.createElement('h3');
  const link = document.createElement('a');
  if(Number.isSafeInteger(issue.number)&&issue.number>0)link.href = issues + '/' + issue.number;
  link.textContent = issue.title.replace(/^\[Project\]\s*/i, '');
  title.append(link);
  card.append(title);
  return card;
}

async function loadBoard() {
  refresh.disabled = true;
  try {
    const q = 'repo:Build4real/Build4real.github.io is:issue is:open "[Project]" in:title';
    const response = await fetch('https://api.github.com/search/issues?sort=updated&per_page=50&q=' + encodeURIComponent(q), {cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(10000)});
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