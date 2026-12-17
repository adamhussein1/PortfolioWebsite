const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Split the hero name into letters so each one can animate its weight.
// The intro rolls the first line's letters into place, so it lands on identical type.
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

// waveDelay: when to wave once the name has arrived, or null to skip the wave
function heroReady(waveDelay) {
  if (reduceMotion) return;
  const measureLens = enableNameLens();
  setTimeout(() => {
    measureLens(); // the name has finished arriving, so measure it before it moves again
    if (waveDelay !== null) waveName();
  }, waveDelay ?? 0);
  heroName.addEventListener('click', waveName); // a tap or click waves
}

// Intro, once per session (see the script in <head>): the first name is a slot that says hello
// in a few languages, rolling up like a departures board, then lands on "Adam" as "Hussein"
// rises in. It plays in place, so the page can be read and scrolled the whole time.
if (root.classList.contains('intro-on')) playIntro();
else heroReady(900); // after the hero's own entrance

function playIntro() {
  const greetings = ['Hello', 'Hola', 'नमस्ते', '你好', 'مرحبا'];
  const PITCH = 1.5; // em between rows; keep in step with .slot-word in style.css
  const [first, last] = heroName.querySelectorAll('.name-line');

  // first > slot (clips above and below) > reel (moves) > greetings stacked above, then the name
  const slot = document.createElement('span');
  slot.className = 'slot';
  const reel = document.createElement('span');
  reel.className = 'slot-reel';
  greetings.forEach((word, i) => {
    const row = document.createElement('span');
    row.className = 'slot-word';
    row.textContent = word;
    row.style.setProperty('--k', greetings.length - i);
    reel.append(row);
  });
  const name = document.createElement('span');
  name.append(...first.childNodes);
  reel.append(name);
  slot.append(reel);
  first.append(slot);

  // Moves of the reel: [start ms, end ms, row to land on, easing]. Rows count up from the name (0)
  // to an empty row above "Hello" (greetings.length + 1), where the reel starts.
  const tick = 'cubic-bezier(0.3, 0.7, 0.2, 1)';
  const moves = [[60, 300, greetings.length, 'cubic-bezier(0.2, 0.8, 0.2, 1)']]; // "Hello" rises in
  let t = 440; // and holds for a beat
  for (let row = greetings.length - 1; row >= 1; row--) {
    moves.push([t, t + 90, row, tick]);
    t += 125;
  }
  moves.push([t, t + 380, 0, 'cubic-bezier(0.16, 1, 0.3, 1)']); // lands on the name
  const total = t + 380;
  const at = (row) => ({ transform: `translateY(${row * PITCH}em)` });
  let row = greetings.length + 1;
  const frames = [{ offset: 0, ...at(row) }];
  for (const [start, end, to, easing] of moves) {
    frames.push({ offset: start / total, ...at(row), easing });
    frames.push({ offset: end / total, ...at(to) });
    row = to;
  }

  const begin = () => {
    root.classList.add('intro-ran');
    root.classList.remove('intro-on'); // the script is in charge now, so drop the CSS failsafe
    try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}
    const roll = reel.animate(frames, { duration: total, fill: 'forwards' });
    last.animate(
      [{ opacity: 0, transform: 'translateY(0.3em)' }, { opacity: 1, transform: 'none' }],
      { duration: 460, delay: t + 120, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' },
    );
    roll.finished.then(() => {
      first.replaceChildren(...name.childNodes); // back to plain letters for the hover effect
      heroReady(null);
    });
  };

  // Start once the display font is in (or after a short wait) so the name doesn't change font as it lands
  if (!document.fonts) return begin();
  Promise.race([
    document.fonts.load('800 1em "Bricolage Grotesque"'),
    new Promise((resolve) => setTimeout(resolve, 600)),
  ]).then(begin, begin);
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

// Coffee chats, one day a week. Visitors pick a day, then the button opens Calendly on that day to
// choose a time, or, until a Calendly link is set, an email asking for that day.
// The Calendly link lives on the Calendly square in the contact section of index.html.
const COFFEE = {
  email: 'adam.hussein231@gmail.com',
  weekday: 4, // the day you're free: 1 Monday, 2 Tuesday, 3 Wednesday, 4 Thursday, 5 Friday
  weeksAhead: 8, // how far ahead people can book
  // Days you're not free, as YYYY-MM-DD: public holidays, leave, anything else
  blocked: [],
};
const coffeeApp = document.getElementById('coffeeApp');
if (coffeeApp) setUpCoffee(coffeeApp);

function setUpCoffee(app) {
  const fmt = (opts, timeZone = 'UTC') => new Intl.DateTimeFormat('en-AU', { timeZone, ...opts });
  // Calendar days are UTC midnights, so day maths never shifts with the visitor's time zone
  const dayOf = (y, m, d) => new Date(Date.UTC(y, m, d));
  const iso = (day) => day.toISOString().slice(0, 10);
  const fromIso = (s) => dayOf(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
  const dateLong = (day) => fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(day);
  const dateShort = (day) => `${fmt({ weekday: 'short' }).format(day)} ${day.getUTCDate()} ${fmt({ month: 'short' }).format(day)}`;
  const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][COFFEE.weekday];
  const column = (COFFEE.weekday + 6) % 7; // its column in a week that starts on Monday

  // Today in Sydney, whatever the visitor's own time zone
  const p = Object.fromEntries(fmt({ year: 'numeric', month: 'numeric', day: 'numeric' }, 'Australia/Sydney')
    .formatToParts(new Date()).filter((x) => x.type !== 'literal').map((x) => [x.type, Number(x.value)]));
  const today = dayOf(p.year, p.month - 1, p.day);

  // Every free chat day from tomorrow to the end of the booking window
  const open = new Set();
  const lastDay = dayOf(p.year, p.month - 1, p.day + COFFEE.weeksAhead * 7);
  for (let d = dayOf(p.year, p.month - 1, p.day + 1); d <= lastDay; d.setUTCDate(d.getUTCDate() + 1)) {
    if (d.getUTCDay() === COFFEE.weekday && !COFFEE.blocked.includes(iso(d))) open.add(iso(d));
  }

  const fallback = document.querySelector('.coffee-fallback');
  if (!open.size) {
    fallback.firstElementChild.textContent = `No ${dayName}s are open in the next few weeks. Email me to find a time.`;
    return;
  }
  fallback.hidden = true;
  app.hidden = false;

  const grid = document.getElementById('calGrid');
  const monthLabel = document.getElementById('calMonth');
  const prev = document.getElementById('calPrev');
  const next = document.getElementById('calNext');
  const when = document.getElementById('coffeeWhen');
  const send = document.getElementById('coffeeSend');
  const cup = document.getElementById('coffeeCup');
  const cupLabel = document.getElementById('coffeeCupLabel');
  const note = document.getElementById('coffeeNote');

  const mailto = (day) => {
    const body = [
      'Hi Adam,',
      '',
      `Could we have a coffee chat on ${dateLong(day)}?`,
      '',
      'Times that suit me:',
      'In person or video call:',
      'A bit about me:',
      '',
      'Thanks,',
    ].join('\n');
    return `mailto:${COFFEE.email}?subject=${encodeURIComponent(`Coffee chat: ${dateLong(day)}`)}&body=${encodeURIComponent(body)}`;
  };

  // Calendly: only used when the Calendly square has a real calendly.com link
  const calendly = (() => {
    try {
      const url = new URL(document.getElementById('calendlyTile')?.getAttribute('href') || '');
      return url.protocol === 'https:' && url.hostname === 'calendly.com' ? url.href : null;
    } catch {
      return null;
    }
  })();
  // The booking page for one day: Calendly opens straight onto that date
  const calendlyDay = (dayIso) => {
    const url = new URL(calendly);
    const css = getComputedStyle(root);
    const hex = (name) => css.getPropertyValue(name).trim().replace('#', '');
    url.searchParams.set('month', dayIso.slice(0, 7));
    url.searchParams.set('date', dayIso);
    url.searchParams.set('hide_gdpr_banner', '1');
    // The site's colours. Calendly only uses these on its paid plans, so free plans stay white.
    url.searchParams.set('background_color', hex('--surface'));
    url.searchParams.set('text_color', hex('--text'));
    url.searchParams.set('primary_color', hex('--accent'));
    return url.href;
  };
  // Calendly's script is only fetched once someone picks a day
  let calendlyScript = null;
  const loadCalendly = () => {
    calendlyScript ||= new Promise((resolve, reject) => {
      const base = 'https://assets.calendly.com/assets/external/widget';
      const script = Object.assign(document.createElement('script'), { src: `${base}.js`, async: true });
      script.onload = () => (window.Calendly ? resolve(window.Calendly) : reject(new Error('Calendly missing')));
      script.onerror = () => { script.remove(); reject(new Error('Calendly blocked')); };
      document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `${base}.css` }), script);
    }).catch((err) => { calendlyScript = null; throw err; }); // let the next try fetch it again
    return calendlyScript;
  };

  if (calendly) {
    document.querySelector('.coffee-sub').textContent =
      `I keep ${dayName}s free for coffee chats, in Sydney or on a video call. Pick a ${dayName}, then choose a time that suits you.`;
    send.textContent = 'Choose a time';
    note.textContent = "Booked through Calendly. You'll get a calendar invite.";
  }

  let picked = null; // the chosen day, as YYYY-MM-DD
  const firstMonth = dayOf(today.getUTCFullYear(), today.getUTCMonth(), 1);
  const lastMonth = dayOf(lastDay.getUTCFullYear(), lastDay.getUTCMonth(), 1);
  const firstOpen = fromIso([...open][0]);
  let view = dayOf(firstOpen.getUTCFullYear(), firstOpen.getUTCMonth(), 1);

  const replay = (cls, el = cup) => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };

  const renderMonth = () => {
    const y = view.getUTCFullYear();
    const m = view.getUTCMonth();
    monthLabel.textContent = fmt({ month: 'long', year: 'numeric' }).format(view);
    prev.disabled = view <= firstMonth;
    next.disabled = view >= lastMonth;

    const lead = (view.getUTCDay() + 6) % 7; // weeks start on Monday
    const days = dayOf(y, m + 1, 0).getUTCDate();
    const weeks = Math.ceil((lead + days) / 7);
    const cells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => {
      const el = document.createElement('span');
      el.className = `cal-cell cal-dow${i === column ? ' cal-band' : ''}`;
      el.textContent = d;
      el.setAttribute('aria-hidden', 'true');
      return el;
    });
    for (let i = 0; i < weeks * 7; i++) {
      const date = i - lead + 1;
      const chatDay = i % 7 === column;
      const el = document.createElement('span');
      el.className = 'cal-cell';
      if (date >= 1 && date <= days) {
        const day = dayOf(y, m, date);
        if (chatDay && open.has(iso(day))) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cal-day';
          btn.textContent = date;
          btn.dataset.day = iso(day);
          btn.setAttribute('aria-label', dateLong(day));
          btn.setAttribute('aria-pressed', String(iso(day) === picked));
          el.append(btn);
        } else if (iso(day) === iso(today)) {
          const ring = document.createElement('span');
          ring.className = 'cal-today';
          ring.textContent = date;
          ring.title = 'Today';
          el.append(ring);
          el.setAttribute('aria-label', `Today, ${dateLong(day)}`);
        } else {
          el.textContent = date;
          el.setAttribute('aria-hidden', 'true');
        }
        if (chatDay && !open.has(iso(day)) && iso(day) !== iso(today)) { el.classList.add('cal-off'); el.title = 'Not available'; }
      } else {
        el.setAttribute('aria-hidden', 'true');
      }
      if (chatDay) {
        el.classList.add('cal-band');
        if (i >= (weeks - 1) * 7) el.classList.add('cal-band-end');
      }
      cells.push(el);
    }
    grid.replaceChildren(...cells);
  };

  const choose = (dayIso) => {
    picked = dayIso;
    const day = fromIso(dayIso);
    grid.querySelectorAll('.cal-day').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.day === dayIso)));
    when.classList.remove('is-empty');
    when.textContent = dateLong(day);
    send.setAttribute('aria-disabled', 'false');
    if (calendly) {
      send.href = calendlyDay(dayIso); // only followed if the booking window can't open
      loadCalendly().catch(() => {}); // fetch it now so the booking window opens ready
    } else {
      send.href = mailto(day);
    }

    // The cup: write the date on it, and pour the first time round
    cupLabel.textContent = dateShort(day);
    replay('is-labelled');
    if (!cup.classList.contains('is-full')) {
      cup.classList.add('is-pouring', 'is-full');
      setTimeout(() => cup.classList.remove('is-pouring'), 1400);
    }
  };

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.cal-day');
    if (btn && btn.dataset.day !== picked) choose(btn.dataset.day);
  });
  prev.addEventListener('click', () => { view = dayOf(view.getUTCFullYear(), view.getUTCMonth() - 1, 1); renderMonth(); });
  next.addEventListener('click', () => { view = dayOf(view.getUTCFullYear(), view.getUTCMonth() + 1, 1); renderMonth(); });
  // The booking window: the chosen day and a copy of the cup on top, Calendly underneath
  const booking = document.getElementById('booking');
  const bookingCup = document.getElementById('bookingCup');
  const bookingTitle = document.getElementById('bookingTitle');
  const bookingSub = document.getElementById('bookingSub');
  const bookingBody = document.getElementById('bookingBody');
  let opened = 0; // counts openings, so a slow load can't fill a window opened since
  let booked = false;

  // Copy the cup as it is now (full, date on it), renaming ids so they don't clash with the original
  const copyCup = () => {
    const copy = cup.cloneNode(true);
    copy.removeAttribute('id');
    copy.classList.remove('is-cheers');
    copy.querySelectorAll('[id]').forEach((el) => {
      const old = el.id;
      el.id = `booking-${old}`;
      copy.querySelectorAll(`[clip-path="url(#${old})"]`).forEach((ref) => ref.setAttribute('clip-path', `url(#${el.id})`));
    });
    bookingCup.replaceChildren(copy);
  };

  const openBooking = async () => {
    const run = ++opened;
    const url = calendlyDay(picked);
    booked = false;
    booking.classList.remove('is-booked');
    bookingTitle.textContent = dateLong(fromIso(picked));
    bookingSub.textContent = 'Choose a time, then add your name and email to book it.';
    copyCup();
    bookingBody.replaceChildren();
    booking.showModal();
    replay('is-labelled', bookingCup.firstElementChild); // write the date on again
    try {
      const Calendly = await Promise.race([
        loadCalendly(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Calendly timed out')), 10000)),
      ]);
      if (run !== opened || !booking.open) return;
      Calendly.initInlineWidget({ url, parentElement: bookingBody });
    } catch {
      if (run !== opened || !booking.open) return;
      const fail = document.createElement('div');
      fail.className = 'booking-fail';
      const msg = document.createElement('p');
      msg.textContent = "The booking calendar didn't load. A browser extension may be blocking it.";
      const link = Object.assign(document.createElement('a'), {
        className: 'btn btn-primary', href: url, target: '_blank', rel: 'noopener', textContent: 'Open the booking page',
      });
      fail.append(msg, link);
      bookingBody.replaceChildren(fail);
    }
  };

  send.addEventListener('click', (e) => {
    if (!picked) { e.preventDefault(); return; }
    if (!calendly) { replay('is-cheers'); return; }
    if (e.metaKey || e.ctrlKey || e.shiftKey || !booking.showModal) return; // the link opens Calendly itself
    e.preventDefault();
    openBooking();
  });

  if (calendly) {
    document.getElementById('bookingClose').addEventListener('click', () => booking.close());
    // A click on the dimmed page around the window closes it too
    booking.addEventListener('click', (e) => { if (e.target === booking) booking.close(); });
    booking.addEventListener('close', () => {
      bookingBody.replaceChildren(); // drop Calendly's page so the next opening starts fresh
      if (!booked) return;
      when.textContent = "You're booked in. Check your email for the invite.";
      replay('is-cheers');
    });
    // Calendly tells the page when a chat is booked
    window.addEventListener('message', (e) => {
      if (e.origin !== 'https://calendly.com' || e.data?.event !== 'calendly.event_scheduled' || !booking.open) return;
      booked = true;
      booking.classList.add('is-booked');
      bookingTitle.textContent = "You're booked in";
      bookingSub.textContent = 'Calendly has emailed you an invite with the time and details.';
      replay('is-cheers', bookingCup.firstElementChild);
    });
  }

  renderMonth();
}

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
  Java: '#b07219', Python: '#3572a5', Rust: '#ec6e25', HTML: '#e34c26', CSS: '#663399',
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
  // "Updated …" and the latest commit only show on projects marked data-activity, and only
  // while they're active: after 5 months without a commit, the card shows just its language
  const showActivity = 'activity' in el.dataset && Date.now() - when < 152 * 86400000;
  if (!showActivity && !data.lang) return; // nothing to show: leave the line hidden
  el.innerHTML = '';
  if (data.lang) {
    const lang = document.createElement('span');
    lang.className = 'gh-lang';
    lang.title = `Most of the code is ${data.lang.name}`;
    lang.style.setProperty('--lang', LANG_COLORS[data.lang.name] || 'var(--text-3)');
    lang.textContent = `${data.lang.name} ${data.lang.pct}%`;
    el.append(lang);
  }
  if (showActivity) appendActivity(el, data, when);
  el.hidden = false;
  el.classList.add('is-in');
}

function appendActivity(el, data, when) {
  const recent = Date.now() - when < 30 * 86400000; // green pulsing dot for the last month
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
}
document.querySelectorAll('.gh-live[data-repo]').forEach((el) => loadRepo(el).catch(() => {}));

// Footer year
document.getElementById('year').textContent = new Date().getFullYear();
