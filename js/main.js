const root = document.documentElement;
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
