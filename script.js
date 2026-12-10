const themeRoot = document.documentElement;
const themeToggle = document.querySelector('.theme-toggle');
const themeColor = document.querySelector('meta[name="theme-color"]');
let themeTransitionTimer;

function applyTheme(theme, animate = false) {
  if (animate) {
    themeRoot.classList.add('theme-transition');
    clearTimeout(themeTransitionTimer);
    themeTransitionTimer = setTimeout(() => themeRoot.classList.remove('theme-transition'), 260);
  }
  themeRoot.dataset.theme = theme;
  themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
  themeColor.content = getComputedStyle(themeRoot).getPropertyValue('--paper').trim();
}

themeToggle.hidden = false;
applyTheme(themeRoot.dataset.theme);
themeToggle.addEventListener('click', () => {
  savedTheme = themeRoot.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(themeKey, savedTheme); } catch {}
  applyTheme(savedTheme, true);
});
systemTheme.addEventListener('change', (event) => {
  if (!['light', 'dark'].includes(savedTheme)) applyTheme(event.matches ? 'dark' : 'light', true);
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const filters = document.querySelector('.filters');
const filterButtons = Array.from(filters.querySelectorAll('button'));
const cards = Array.from(document.querySelectorAll('.card'));
const status = document.querySelector('#filter-status');

filters.hidden = false;
filters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (!button || button.getAttribute('aria-pressed') === 'true') return;

  const previous = new Map(cards.filter((card) => !card.hidden).map((card) => [card, card.getBoundingClientRect()]));
  for (const card of cards) card.getAnimations().filter((animation) => animation.id === 'filter-motion').forEach((animation) => animation.cancel());

  for (const option of filterButtons) {
    option.setAttribute('aria-pressed', String(option === button));
  }

  const filter = button.dataset.filter;
  for (const card of cards) {
    card.hidden = filter !== 'all' && !card.dataset.stack.split(' ').includes(filter);
  }

  const visible = cards.filter((card) => !card.hidden);
  if (!reducedMotion.matches) {
    for (const card of visible) {
      const start = previous.get(card);
      const end = card.getBoundingClientRect();
      const x = start ? start.left - end.left : 0;
      const y = start ? start.top - end.top : 12;
      const animation = card.animate([
        { translate: `${x}px ${y}px`, opacity: start && (x || y) ? 1 : .55 },
        { translate: '0 0', opacity: 1 }
      ], { duration: 280, easing: 'ease-out' });
      animation.id = 'filter-motion';
    }
  }
  const count = visible.length;
  status.textContent = count === 1 ? '1 projeto exibido' : `${count} projetos exibidos`;
});

function bindProjectDialog(card, button, dialog, prepare = () => {}) {
  if (typeof dialog.showModal !== 'function') return;
  button.hidden = false;
  card.classList.add('project-interactive');

  function open() {
    prepare();
    dialog.showModal();
    dialog.addEventListener('close', () => button.focus(), { once: true });
  }
  button.addEventListener('click', open);
  card.addEventListener('click', (event) => {
    if (!event.target.closest('a, button')) open();
  });
}

for (const button of document.querySelectorAll('[data-dialog]')) {
  bindProjectDialog(button.closest('.card'), button, document.getElementById(button.dataset.dialog));
}

const languageIcons = new Map([
  ['JavaScript', 'javascript-plain'], ['TypeScript', 'typescript-plain'],
  ['React', 'react-original'], ['Python', 'python-plain'], ['C++', 'cplusplus-plain'],
  ['PHP', 'php-plain'], ['HTML', 'html5-plain'], ['CSS', 'css3-plain'],
  ['Delphi', 'delphi-plain'], ['Git', 'git-plain']
]);

function languageBadge(name) {
  const badge = document.createElement('span');
  const icon = document.createElement('i');
  const devicon = languageIcons.get(name);
  icon.className = devicon ? `tech-icon devicon-${devicon} colored`
    : name === 'SQL' ? 'tech-icon tech-database' : 'tech-icon tech-code';
  icon.setAttribute('aria-hidden', 'true');
  badge.append(icon, name);
  return badge;
}

for (const tile of document.querySelectorAll('.tech-tile')) {
  tile.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') tile.classList.add('tooltip-dismissed');
  });
  tile.addEventListener('blur', () => tile.classList.remove('tooltip-dismissed'));
  tile.addEventListener('pointerleave', () => tile.classList.remove('tooltip-dismissed'));
}

const githubOwner = 'dev-elbert';
const featuredRepos = new Set(['dev-elbert', 'flowdesk-react', 'helpdesk-flow']);
const repoList = document.querySelector('#repo-list');
const repoStatus = document.querySelector('#repo-status');
const repoMore = document.querySelector('#repo-more');
const shownRepos = new Set();
const pageSize = 30;
let nextPage = 1;

function projectItem(repo) {
  const item = document.createElement('li');
  item.className = 'repo-item';

  const title = document.createElement('h3');
  const link = document.createElement('a');
  link.href = `https://github.com/${githubOwner}/${encodeURIComponent(repo.name)}`;
  link.textContent = repo.name;
  const arrow = document.createElement('span');
  arrow.className = 'arrow-out';
  arrow.setAttribute('aria-hidden', 'true');
  title.append(link, ' ', arrow);
  item.append(title);

  if (repo.description) {
    const description = document.createElement('p');
    description.textContent = repo.description;
    item.append(description);
  }

  if (repo.language) {
    const tags = document.createElement('p');
    tags.className = 'tags';
    tags.append(languageBadge(repo.language));
    item.append(tags);
  }

  const details = document.createElement('button');
  details.type = 'button';
  details.className = 'text-link repo-details';
  details.textContent = 'Detalhes';
  details.hidden = true;
  item.append(details);
  bindProjectDialog(item, details, document.querySelector('#repo-dialog'), () => {
    document.querySelector('#repo-dialog-title').textContent = repo.name;
    document.querySelector('#repo-dialog-description').textContent = repo.description || 'Repositório público no GitHub.';
    document.querySelector('#repo-dialog-code').href = link.href;
    const demo = document.querySelector('#repo-dialog-demo');
    demo.hidden = true;
    demo.removeAttribute('href');
    if (repo.homepage) {
      try {
        const url = new URL(repo.homepage);
        if (url.protocol === 'https:' || url.protocol === 'http:') {
          demo.href = url.href;
          demo.hidden = false;
        }
      } catch {}
    }
  });
  return item;
}

async function loadRepos() {
  repoMore.disabled = true;
  repoStatus.textContent = 'Buscando repositórios no GitHub…';

  try {
    do {
      const query = new URLSearchParams({
        type: 'owner', sort: 'created', direction: 'desc',
        per_page: String(pageSize), page: String(nextPage)
      });
      const response = await fetch(`https://api.github.com/users/${githubOwner}/repos?${query}`, {
        cache: 'no-cache',
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) throw new Error('Falha ao consultar o GitHub');
      const repos = await response.json();
      const items = document.createDocumentFragment();

      for (const repo of repos) {
        const name = repo.name.toLowerCase();
        if (repo.private || repo.fork || repo.archived || repo.size === 0 ||
            featuredRepos.has(name) || shownRepos.has(name)) continue;

        shownRepos.add(name);
        items.append(projectItem(repo));
      }

      const newItems = Array.from(items.children);
      repoList.append(items);
      observeEntrance(newItems);
      nextPage = repos.length < pageSize ? 0 : nextPage + 1;
    } while (!shownRepos.size && nextPage);

    repoList.hidden = shownRepos.size === 0;
    repoStatus.textContent = !shownRepos.size ? 'Nenhum repositório adicional no momento.' : '';
    repoMore.textContent = 'Carregar mais projetos';
    repoMore.hidden = nextPage === 0;
  } catch {
    repoStatus.textContent = 'O GitHub está indisponível no momento. Você também pode abrir a lista pelo link acima.';
    repoMore.textContent = 'Tentar novamente';
    repoMore.hidden = false;
  } finally {
    repoMore.disabled = false;
  }
}

const revealObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    revealObserver.unobserve(entry.target);
    if (!reducedMotion.matches) entry.target.classList.add('entering');
  }
}, { threshold: .12 }) : null;

function observeEntrance(elements) {
  elements.forEach((element, index) => {
    element.style.setProperty('--entrance-delay', `${Math.min(index, 4) * 65}ms`);
    revealObserver?.observe(element);
  });
}

for (const selector of ['.section-head, .about > div, .stack h3', '.cards > .card', '.stack li', '.timeline li']) {
  observeEntrance(Array.from(document.querySelectorAll(selector)));
}

const header = document.querySelector('.top');
const progress = document.querySelector('.scroll-progress');
const sections = Array.from(document.querySelectorAll('main > section'));
const sectionLinks = new Map(
  Array.from(header.querySelectorAll('a[href^="#"]'), (link) => [link.hash.slice(1), link])
);
let activeLink;
let scrollFrame;

function updateScroll() {
  scrollFrame = undefined;
  const distance = document.documentElement.scrollHeight - innerHeight;
  const fraction = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0;
  const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const headerEdge = Math.max(header.getBoundingClientRect().bottom, scrollPadding) + 8;
  let activeSection = sections[0];

  for (const section of sections) {
    if (section.getBoundingClientRect().top <= headerEdge) activeSection = section;
  }
  if (distance > 0 && distance - scrollY <= 2) activeSection = sections.at(-1);

  progress.style.transform = `scaleX(${fraction})`;
  const link = sectionLinks.get(activeSection.id === 'mais-projetos' ? 'projetos' : activeSection.id === 'experiencia' ? 'sobre' : activeSection.id);
  if (link !== activeLink) {
    activeLink?.removeAttribute('aria-current');
    link?.setAttribute('aria-current', 'location');
    activeLink = link;
  }
}

function scheduleScrollUpdate() {
  scrollFrame ??= requestAnimationFrame(updateScroll);
}

window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
window.addEventListener('resize', scheduleScrollUpdate);
if ('ResizeObserver' in window) new ResizeObserver(scheduleScrollUpdate).observe(document.querySelector('main'));
scheduleScrollUpdate();

repoMore.addEventListener('click', loadRepos);
loadRepos();

const pointerEffects = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');

function trackPointer(bounds, target, update) {
  let pointerFrame;
  function reset() {
    if (pointerFrame !== undefined) cancelAnimationFrame(pointerFrame);
    pointerFrame = undefined;
    target.classList.remove('pointer-active');
    target.style.removeProperty('--spot-x');
    target.style.removeProperty('--spot-y');
    target.style.removeProperty('--tilt-x');
    target.style.removeProperty('--tilt-y');
  }

  bounds.addEventListener('pointermove', (event) => {
    if (!pointerEffects.matches || event.pointerType !== 'mouse') return;
    if (pointerFrame !== undefined) cancelAnimationFrame(pointerFrame);
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = undefined;
      const rect = bounds.getBoundingClientRect();
      const x = Math.max(-.5, Math.min(.5, (event.clientX - rect.left) / rect.width - .5));
      const y = Math.max(-.5, Math.min(.5, (event.clientY - rect.top) / rect.height - .5));
      update(target.style, x, y, rect);
      target.classList.add('pointer-active');
    });
  }, { passive: true });
  bounds.addEventListener('pointerleave', reset);
  bounds.addEventListener('pointercancel', reset);
  pointerEffects.addEventListener('change', reset);
}

const hero = document.querySelector('.hero');
trackPointer(hero, hero, (style, x, y, rect) => {
  style.setProperty('--spot-x', `${x * rect.width * .8}px`);
  style.setProperty('--spot-y', `${y * rect.height * .8}px`);
});

for (const card of cards) {
  trackPointer(card, card, (style, x, y) => {
    style.setProperty('--tilt-x', `${-y * 7}deg`);
    style.setProperty('--tilt-y', `${x * 7}deg`);
  });
}

const codePanel = document.querySelector('.code-lines');
let typingDelay = 320;
for (const line of codePanel.querySelectorAll('div > span')) {
  const characters = line.textContent.length;
  const duration = characters * 27;
  line.style.setProperty('--type-steps', characters);
  line.style.setProperty('--type-delay', `${typingDelay}ms`);
  line.style.setProperty('--type-duration', `${duration}ms`);
  typingDelay += duration + 45;
}
codePanel.classList.add('typing');

const roles = ['Desenvolvedor de software', 'Desenvolvedor web', 'Desenvolvedor front-end'];
const heroRole = document.querySelector('#hero-role');
const roleToggle = document.querySelector('#role-toggle');
let roleIndex = 0;
let roleLength = roles[0].length;
let deletingRole = true;
let rolesPaused = false;
let roleTimer;

function typeRole() {
  if (reducedMotion.matches || document.hidden || rolesPaused) return;
  roleLength += deletingRole ? -1 : 1;
  heroRole.textContent = roles[roleIndex].slice(0, roleLength);
  if (roleLength === 0) {
    roleIndex = (roleIndex + 1) % roles.length;
    deletingRole = false;
  } else if (roleLength === roles[roleIndex].length) {
    deletingRole = true;
    roleTimer = setTimeout(typeRole, 1800);
    return;
  }
  roleTimer = setTimeout(typeRole, deletingRole ? 36 : 55);
}

const pageTitle = document.title;
function updateRolePlayback() {
  clearTimeout(roleTimer);
  roleToggle.hidden = reducedMotion.matches;
  if (reducedMotion.matches) {
    roleIndex = 0;
    roleLength = roles[0].length;
    deletingRole = true;
    heroRole.textContent = roles[0];
  } else if (!rolesPaused && !document.hidden) {
    roleTimer = setTimeout(typeRole, 1600);
  }
}

roleToggle.addEventListener('click', () => {
  rolesPaused = !rolesPaused;
  roleToggle.textContent = rolesPaused ? '▶' : 'Ⅱ';
  roleToggle.setAttribute('aria-label', rolesPaused ? 'Retomar animação dos cargos' : 'Pausar animação dos cargos');
  if (rolesPaused) {
    heroRole.textContent = roles[roleIndex];
    roleLength = roles[roleIndex].length;
    deletingRole = true;
  }
  updateRolePlayback();
});
reducedMotion.addEventListener('change', updateRolePlayback);
document.addEventListener('visibilitychange', () => {
  document.title = document.hidden ? 'Até logo! · Elbert Nunes' : pageTitle;
  updateRolePlayback();
});
updateRolePlayback();

const emailLink = document.querySelector('#email-link');
const copyEmail = document.querySelector('#copy-email');
const copyStatus = document.querySelector('#copy-status');
let copyTimer;
if (navigator.clipboard?.writeText) {
  copyEmail.hidden = false;
  copyEmail.addEventListener('click', async () => {
    clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText(emailLink.getAttribute('href').slice('mailto:'.length));
      copyStatus.textContent = 'E-mail copiado!';
    } catch {
      copyStatus.textContent = 'Não foi possível copiar. Use o link E-mail.';
    }
    copyTimer = setTimeout(() => { copyStatus.textContent = ''; }, 3500);
  });
}

const konamiDialog = document.querySelector('#konami-dialog');
const konamiKeys = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
const recentKeys = [];
document.addEventListener('keydown', (event) => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest('input, textarea, select, [contenteditable], dialog')) return;
  recentKeys.push(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  if (recentKeys.length > konamiKeys.length) recentKeys.shift();
  if (recentKeys.length === konamiKeys.length && recentKeys.every((key, i) => key === konamiKeys[i])) {
    recentKeys.length = 0;
    if (!document.querySelector('dialog[open]') && typeof konamiDialog.showModal === 'function') konamiDialog.showModal();
  }
});
