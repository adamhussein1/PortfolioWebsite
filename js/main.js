const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Split the hero name into letters so each one can animate its weight.
// The intro builds its last two rows from these same lines, so it lands on identical type.
const heroName = document.getElementById('heroName');
heroName.querySelectorAll('.name-line').forEach((line) => {
  const text = line.textContent.trim();
  line.textContent = '';
  for (const ch of text) {
    const span = document.createElement('span');
    span.className = 'ch';
    span.textContent = ch;
    line.append(span);
  }
});
const letters = [...heroName.querySelectorAll('.ch')];

// The name waves hello: a dip in weight runs through the letters
function waveName() {
  if (reduceMotion) return;
  letters.forEach((ch, i) => {
    ch.style.animation = 'none';
    void ch.offsetWidth; // restart the animation if it's already run
    ch.style.animation = `name-wave 0.95s cubic-bezier(0.45, 0, 0.25, 1) ${i * 55}ms`;
  });
}

// With a mouse, letters near the pointer thin out and settle back as it moves away.
// Returns a function that re-measures the letters once the name is at rest.
function enableNameLens() {
  if (reduceMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {};
  const weight = letters.map(() => 800);
  const shown = letters.map(() => 800);
  let centers = [];
  let radius = 200;
  let px = -1e5;
  let py = -1e5;
  let raf = 0;

  const measure = () => {
    radius = parseFloat(getComputedStyle(heroName).fontSize) * 1.8;
    centers = letters.map((ch) => {
      const r = ch.getBoundingClientRect();
      return [r.left + r.width / 2 + window.scrollX, r.top + r.height / 2 + window.scrollY];
    });
  };
  const frame = () => {
    raf = 0;
    let moving = false;
    letters.forEach((ch, i) => {
      const k = Math.max(0, 1 - Math.hypot(px - centers[i][0], py - centers[i][1]) / radius);
      const target = 800 - 540 * k * k * (3 - 2 * k); // smooth falloff
      weight[i] += (target - weight[i]) * 0.18;
      if (Math.abs(target - weight[i]) < 0.5) weight[i] = target;
      else moving = true;
      const w = Math.round(weight[i]);
      if (w !== shown[i]) { shown[i] = w; ch.style.fontWeight = w; }
    });
    if (moving) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  measure();
  window.addEventListener('resize', measure);
  if (document.fonts) document.fonts.ready.then(measure);
  window.addEventListener('pointermove', (e) => { px = e.pageX; py = e.pageY; kick(); }, { passive: true });
  document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) { px = py = -1e5; kick(); } });
  return measure;
}

function heroReady(waveDelay) {
  if (reduceMotion) return;
  const measureLens = enableNameLens();
  setTimeout(() => {
    measureLens(); // the name has finished arriving, so measure it before it moves again
    waveName();
  }, waveDelay);
  heroName.addEventListener('click', waveName); // a tap or click waves again
}

// Intro: greetings roll past in a reel pinned exactly where the hero name sits,
// the reel lands on the name, then the dark curtain lifts and the page assembles around it
const intro = document.getElementById('intro');
if (intro && root.classList.contains('intro-on')) playIntro();
else heroReady(900); // after the hero's own entrance

function playIntro() {
  const reel = document.getElementById('introReel');
  const ring = document.getElementById('introRing');
  const greetings = ['Hello', 'Bonjour', 'Hola', 'Ciao', 'Hallo', 'Olá', 'नमस्ते', 'こんにちは', '안녕하세요', 'مرحبا'];

  const col = document.createElement('div');
  col.className = 'intro-col';
  const rows = greetings.map((word) => {
    const row = document.createElement('div');
    row.className = 'intro-row';
    row.textContent = word;
    return row;
  });
  heroName.querySelectorAll('.name-line').forEach((line) => {
    const row = document.createElement('div');
    row.className = 'intro-row';
    row.innerHTML = line.innerHTML;
    rows.push(row);
  });
  rows.forEach((row, i) => { row.style.setProperty('--n', i); col.append(row); });
  reel.append(col);

  intro.style.animation = 'none'; // the script is in charge now, so drop the CSS failsafe
  root.classList.add('intro-ran', 'intro-lock');

  // Pin the reel to wherever the name is (fonts loading or a resize can move it)
  let rowH = 100;
  let pinned = '';
  const pin = () => {
    const r = heroName.getBoundingClientRect();
    const onScreen = r.top >= 0 && r.bottom <= window.innerHeight;
    rowH = r.height / 2;
    const key = `${r.left}|${onScreen ? r.top : window.innerHeight * 0.3}|${rowH}`;
    if (key === pinned) return;
    pinned = key;
    const [x, y] = key.split('|');
    intro.style.setProperty('--reel-x', `${x}px`);
    intro.style.setProperty('--reel-y', `${y}px`);
    intro.style.setProperty('--row-h', `${rowH}px`);
  };

  // Timeline (ms): hold "Hello", tick through the greetings, then settle onto the name
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeLand = (x) => 1 - Math.pow(1 - x, 4);
  const steps = [];
  let t = 420;
  [140, 130, 120, 115, 115, 120, 130, 145, 165].forEach((gap, k) => {
    steps.push({ at: t, dur: Math.min(gap - 10, 125), from: k, ease: easeOut });
    t += gap;
  });
  t += 100;
  steps.push({ at: t, dur: 600, from: greetings.length - 1, ease: easeLand });
  const nameAt = t + 240;   // "Hussein" comes up as the reel settles
  const leaveAt = t + 860;

  const position = (ms) => {
    let p = 0;
    for (const s of steps) {
      if (ms < s.at) break;
      p = s.from + s.ease(Math.min(1, (ms - s.at) / s.dur));
    }
    return p;
  };
  // Brightness by distance from the focus line: a short trail above and below
  const trail = (d) => (d < 1 ? 1 - 0.76 * d : d < 2 ? 0.24 - 0.14 * (d - 1) : d < 3 ? 0.1 * (3 - d) : 0);

  const render = (ms) => {
    const p = position(ms);
    const reveal = easeOut(Math.min(1, Math.max(0, (ms - nameAt) / 320)));
    rows.forEach((row, i) => {
      let o = trail(Math.abs(i - p));
      o = i >= greetings.length ? o + (1 - o) * reveal : o * (1 - reveal);
      row.style.opacity = o.toFixed(3);
    });
    col.style.transform = `translate3d(0, ${(-p * rowH).toFixed(2)}px, 0)`;
    ring.style.strokeDashoffset = (100 - 100 * Math.min(1, p / greetings.length)).toFixed(2);
  };

  let fontsLoaded = !document.fonts;
  if (document.fonts) {
    Promise.race([
      document.fonts.load('800 1em "Bricolage Grotesque"'),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]).finally(() => { fontsLoaded = true; });
  }

  let start = 0;
  let skipped = false;
  let left = false;
  const frame = (now) => {
    if (!start) { start = now; intro.classList.add('is-ready'); }
    const ms = skipped ? leaveAt : now - start;
    pin();
    render(ms);
    if (ms >= leaveAt && (fontsLoaded || skipped)) leave();
    else requestAnimationFrame(frame);
  };

  const leave = () => {
    if (left) return;
    left = true;
    try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}
    col.style.willChange = 'auto';
    root.classList.remove('intro-lock'); // scrolling back on; the rest of the hero rises in
    pin();
    render(leaveAt);
    intro.classList.add('leave');
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      root.classList.remove('intro-on');
      intro.remove();
      heroReady(60);
    };
    intro.addEventListener('transitionend', (e) => { if (e.target === intro) finish(); });
    setTimeout(finish, 1300); // in case transitionend never fires
  };

  const skip = () => { skipped = true; };
  intro.addEventListener('click', skip);
  document.addEventListener('keydown', skip, { once: true });
  requestAnimationFrame(frame);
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

// Live Sydney time: the colon ticks every second, the digits roll over when they change
const clock = document.getElementById('clock');
const clockFmt = new Intl.DateTimeFormat('en-AU', {
  timeZone: 'Australia/Sydney', hour: 'numeric', minute: '2-digit', hour12: true,
});
let shownTime = null;
const tick = () => {
  const parts = clockFmt.formatToParts(new Date());
  const part = (type) => (parts.find((x) => x.type === type) || {}).value || '';
  const now = { h: part('hour'), m: part('minute'), ap: part('dayPeriod').toLowerCase() };
  if (shownTime && now.m === shownTime.m && now.h === shownTime.h) return;
  const roll = (key) => (shownTime && now[key] !== shownTime[key] ? ' class="clock-roll"' : '');
  clock.innerHTML = `<span${roll('h')}>${now.h}</span><span class="clock-sep">:</span>` +
    `<span${roll('m')}>${now.m}</span> ${now.ap}`;
  shownTime = now;
};
tick();
setInterval(tick, 1000);

// Project illustrations only animate while they're on screen
if ('IntersectionObserver' in window) {
  const artObserver = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.classList.toggle('is-live', e.isIntersecting)),
    { threshold: 0.2 }
  );
  document.querySelectorAll('.project-art').forEach((el) => artObserver.observe(el));
}

// Demo servers on free hosting sleep when idle. Wake them as soon as someone heads
// for the demo, so they're ready by the time the visitor has signed up.
document.querySelectorAll('[data-wake]').forEach((link) => {
  let woken = false;
  const wake = () => {
    if (woken) return;
    woken = true;
    link.dataset.wake.split(' ').forEach((url) => {
      fetch(url, { mode: 'no-cors', cache: 'no-store' }).catch(() => {});
    });
  };
  ['pointerenter', 'focus', 'click'].forEach((type) => link.addEventListener(type, wake));
});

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

async function fetchRepo(repo, branch) {
  const api = `https://api.github.com/repos/${repo}`;
  const opts = { headers: { Accept: 'application/vnd.github+json' } };
  const [commitsRes, langsRes] = await Promise.all([
    fetch(`${api}/commits?per_page=1${branch ? `&sha=${encodeURIComponent(branch)}` : ''}`, opts),
    fetch(`${api}/languages`, opts).catch(() => null),
  ]);
  if (!commitsRes.ok) return null;
  const [c] = await commitsRes.json();
  if (!c) return null;
  const data = {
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
  return data;
}

const liveTimes = [];
setInterval(() => liveTimes.forEach(([el, when]) => { el.textContent = `Updated ${ago(when)}`; }), 60000);

async function loadRepo(el) {
  const repo = el.dataset.repo;
  const branch = el.dataset.branch;
  const key = `gh2:${repo}:${branch || ''}`;
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
  let data = cached && Date.now() - cached.at < 15 * 60 * 1000 ? cached.data : null;

  if (!data) {
    data = await fetchRepo(repo, branch).catch(() => null);
    if (data) {
      try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data })); } catch (e) {}
    } else if (cached) {
      data = cached.data; // GitHub refused (usually its hourly limit): show the last activity we saw
    } else {
      return; // nothing to show: leave the line hidden
    }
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
  liveTimes.push([time, when]);
  el.hidden = false;
  el.classList.add('is-in');
}
document.querySelectorAll('.gh-live[data-repo]').forEach((el) => loadRepo(el).catch(() => {}));

// Footer year
document.getElementById('year').textContent = new Date().getFullYear();
