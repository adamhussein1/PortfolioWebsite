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

// Footer year
document.getElementById('year').textContent = new Date().getFullYear();
