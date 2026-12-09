const root = document.documentElement;

// Intro: cycle "hello" through several languages, then lift the panel
const intro = document.getElementById('intro');
if (root.classList.contains('intro-on')) {
  const wordEl = document.getElementById('introWord');
  const words = ['Hello', 'Bonjour', 'Hola', 'Ciao', 'Hallo', 'Olá', 'नमस्ते', 'こんにちは', '안녕하세요', 'مرحبا'];
  let i = 0;
  let timer;
  let finished = false;

  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}
    root.classList.remove('intro-playing');   // hero entrance starts as the panel lifts
    intro.classList.add('leave');
    const done = () => root.classList.remove('intro-on');
    intro.addEventListener('transitionend', done, { once: true });
    setTimeout(done, 1200);                     // fallback if transitionend never fires
  };

  const next = () => {
    i += 1;
    if (i >= words.length) { timer = setTimeout(finish, 250); return; }
    wordEl.classList.add('swap');               // restart the fade-in for each word
    void wordEl.offsetWidth;
    wordEl.textContent = words[i];
    wordEl.classList.remove('swap');
    timer = setTimeout(next, i === words.length - 1 ? 350 : 150);
  };

  timer = setTimeout(next, 550);                // hold the first "Hello" a little longer
  intro.addEventListener('click', finish);
  document.addEventListener('keydown', finish, { once: true });
}
const navWrap = document.querySelector('.nav-wrap');
const navToggle = document.getElementById('navToggle');
const navLinks = document.querySelectorAll('.nav-links a');

// Mobile menu
function setMenu(open) {
  navWrap.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
navToggle.addEventListener('click', () => setMenu(!navWrap.classList.contains('open')));
navLinks.forEach((a) => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

// Nav border once the page scrolls
const onScroll = () => navWrap.classList.toggle('scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Theme toggle: flips whatever is currently showing and remembers it
const themeToggle = document.getElementById('themeToggle');
const isDark = () =>
  root.dataset.theme === 'dark' ||
  (!root.dataset.theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
themeToggle.addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark';
  root.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch (e) {}
});

// Highlight the nav link for the section in view
const linkFor = new Map([...navLinks].map((a) => [a.getAttribute('href').slice(1), a]));
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((a) => a.classList.remove('is-active'));
      const link = linkFor.get(entry.target.id);
      if (link) link.classList.add('is-active');
    });
  },
  { rootMargin: '-45% 0px -50% 0px' }
);
document.querySelectorAll('main section[id]').forEach((s) => sectionObserver.observe(s));

// Live Sydney time
const clock = document.getElementById('clock');
const fmt = new Intl.DateTimeFormat('en-AU', {
  timeZone: 'Australia/Sydney', hour: 'numeric', minute: '2-digit', hour12: true,
});
const tick = () => { clock.textContent = fmt.format(new Date()); };
tick();
setInterval(tick, 15000);

// Copy email
const copyBtn = document.getElementById('copyEmail');
copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copyBtn.dataset.email);
    copyBtn.textContent = 'Copied';
    copyBtn.classList.add('copied');
    setTimeout(() => { copyBtn.textContent = 'Copy email'; copyBtn.classList.remove('copied'); }, 2000);
  } catch (e) {
    window.location.href = 'mailto:' + copyBtn.dataset.email;
  }
});

// Live GitHub activity on project cards (cached for 15 minutes to stay well
// under GitHub's 60 requests/hour limit for visitors without a login)
const ago = (date) => {
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const secs = (date - Date.now()) / 1000;
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [unit, size] of units) {
    if (Math.abs(secs) >= size) return rtf.format(Math.round(secs / size), unit);
  }
  return 'just now';
};

// GitHub's own colours for the languages these repos are likely to use
const LANG_COLORS = {
  TypeScript: '#3178c6', JavaScript: '#f1e05a', 'C#': '#178600', C: '#555555', 'C++': '#f34b7d',
  Java: '#b07219', Python: '#3572a5', Rust: '#dea584', HTML: '#e34c26', CSS: '#663399',
};

async function loadRepo(el) {
  const repo = el.dataset.repo;
  const branch = el.dataset.branch;
  const key = `gh2:${repo}:${branch || ''}`;
  let data;
  try {
    const cached = JSON.parse(localStorage.getItem(key) || 'null');
    if (cached && Date.now() - cached.at < 15 * 60 * 1000) data = cached.data;
  } catch (e) {}

  if (!data) {
    const api = `https://api.github.com/repos/${repo}`;
    const opts = { headers: { Accept: 'application/vnd.github+json' } };
    const [commitsRes, langsRes] = await Promise.all([
      fetch(`${api}/commits?per_page=1${branch ? `&sha=${encodeURIComponent(branch)}` : ''}`, opts),
      fetch(`${api}/languages`, opts).catch(() => null),
    ]);
    if (!commitsRes.ok) return; // rate-limited or unavailable: leave the line hidden
    const [c] = await commitsRes.json();
    if (!c) return;
    data = {
      message: c.commit.message.split('\n')[0],
      date: c.commit.committer?.date || c.commit.author.date,
      url: c.html_url,
    };
    // Languages come back as { name: bytes }; keep the biggest and its share
    if (langsRes && langsRes.ok) {
      const langs = Object.entries(await langsRes.json());
      const total = langs.reduce((sum, [, bytes]) => sum + bytes, 0);
      const [name, bytes] = langs.sort((a, b) => b[1] - a[1])[0] || [];
      if (name && total) data.lang = { name, pct: Math.round((bytes / total) * 100) };
    }
    try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data })); } catch (e) {}
  }

  const when = new Date(data.date);
  const recent = Date.now() - when < 30 * 86400000;
  el.innerHTML = '';
  if (data.lang) {
    const lang = document.createElement('span');
    lang.className = 'gh-lang';
    lang.title = `Most of the code is ${data.lang.name}`;
    lang.style.setProperty('--lang', LANG_COLORS[data.lang.name] || 'var(--text-3)');
    lang.textContent = `${data.lang.name} ${data.lang.pct}%`;
    el.append(lang);
  }
  const dot = document.createElement('span');
  dot.className = 'gh-dot' + (recent ? ' is-recent' : '');
  const time = document.createElement('time');
  time.dateTime = data.date;
  time.title = when.toLocaleString('en-AU');
  time.textContent = `Updated ${ago(when)}`;
  const link = document.createElement('a');
  link.className = 'gh-commit';
  link.href = data.url;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = data.message;
  link.setAttribute('aria-label', `Latest commit: ${data.message}`);
  el.append(dot, time, link);
  el.hidden = false;
}
document.querySelectorAll('.gh-live[data-repo]').forEach((el) => loadRepo(el).catch(() => {}));

// Footer year
document.getElementById('year').textContent = new Date().getFullYear();
