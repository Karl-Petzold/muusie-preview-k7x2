(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saver = !!(navigator.connection && navigator.connection.saveData);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- store links ---------- */
  const links = (window.RUUMS && window.RUUMS.links) || {};
  const ua = navigator.userAgent;
  const device = /android/i.test(ua) ? 'android' : /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : 'web';
  const toastEl = $('#toast'); let toastT;
  const toast = (t) => { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2400); };
  const soon = () => toast('This link will be ready soon.');
  $$('[data-store]').forEach((a) => {
    const url = links[a.dataset.store];
    if (url) { a.href = url; a.rel = 'noopener'; }
    else a.addEventListener('click', (e) => { e.preventDefault(); soon(); });
  });
  document.documentElement.dataset.os = device;
  // not on the App Store yet: css hides its badge, and iPhones get the web version
  const noIos = links.ios === null;
  document.documentElement.classList.toggle('no-ios', noIos);
  const direct = device === 'web' ? '' : noIos && device === 'ios' ? links.web : links[device];
  // the badge of this device comes first
  $$('.badges').forEach((b) => { if (device === 'android') b.prepend($('[data-store=android]', b)); });

  const pop = $('#getPop'), getBtn = $('#getBtn');
  const openPop = (on) => { pop.hidden = !on; getBtn.setAttribute('aria-expanded', on); if (on) $$('a', pop).find((a) => a.offsetParent).focus({ preventScroll: true }); };
  const get = () => { if (direct) location.href = direct; else openPop(pop.hidden); };
  getBtn.addEventListener('click', get);
  $('#barBtn').addEventListener('click', () => { if (direct) location.href = direct; else { openPop(true); } });
  document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !e.target.closest('.get-pop,#getBtn,#barBtn')) openPop(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { openPop(false); getBtn.focus(); } });

  /* ---------- the walk: the first scroll starts the film, then it plays alone ----------
     idle: the opening loops. play: the film runs to the campfire, stays there 2 s, then the next panel comes up.
     While it plays, a new scroll brings that panel up at once, but only after a short lock: the end of the gesture
     that started the film (a trackpad keeps sending it for a second or more) must not skip it. */
  const journey = $('#journey'), walk = $('#walk'), vid = $('#heroVid'), beats = $$('.beat'), cue = $('#cue'), first = $('#ruums');
  const tall = () => innerWidth / innerHeight <= 0.9;
  const LOCK = 1800, LOCK_AGAIN = 900, GAP = 160, V = '?v=7';
  let kind = '', state = 'idle', lockEnd = 0, seen = false, guard = 0, glide = null, absorb = 0;
  const top0 = () => scrollY <= 2, edge = () => journey.offsetHeight;
  const showBeat = (p) => beats.forEach((b) => { const f = +b.dataset.from, t = +b.dataset.to; b.classList.toggle('on', p >= f && p < t); b.classList.toggle('past', p >= t); });

  function setFilms() {
    const k = tall() ? 'm' : 'd'; if (k === kind) return; kind = k; rest();
    vid.classList.remove('on'); vid.src = `video/hero-${k}.mp4${V}`; if (top0()) vid.play().catch(() => {});
    const load = () => { walk.preload = 'auto'; walk.src = `video/walk-${k}.mp4${V}`; };
    if (document.readyState === 'complete') load(); else addEventListener('load', load, { once: true });
  }
  vid.addEventListener('playing', () => vid.classList.add('on'));
  walk.addEventListener('playing', () => { if (state === 'play') { walk.classList.add('on'); clearTimeout(guard); vid.pause(); } });
  walk.addEventListener('ended', () => { if (state !== 'play') return; state = 'held'; if (top0() && pop.hidden && !document.hidden) next(); });

  function start() {
    if (state !== 'idle' || calm) return;
    state = 'play'; lockEnd = performance.now() + (seen ? LOCK_AGAIN : LOCK); seen = true; cue.classList.add('off');
    try { walk.currentTime = 0; } catch (e) { /* not loaded yet */ }
    const p = walk.play(); if (p) p.catch(() => { if (state === 'play') next(); });   // films are blocked here (low power mode)
    guard = setTimeout(() => { if (state === 'play' && !walk.classList.contains('on')) next(); }, 4000);
    wake();
  }
  function rest() { state = 'idle'; clearTimeout(guard); walk.pause(); walk.classList.remove('on'); cue.classList.remove('off'); showBeat(0); }
  function next() {
    if (glide) return; const from = scrollY, to = edge(), t0 = performance.now(), D = 850; clearTimeout(guard);
    const go = (now) => {
      const u = clamp((now - t0) / D, 0, 1), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      scrollTo({ top: from + (to - from) * e, behavior: 'instant' });
      if (u < 1) glide = requestAnimationFrame(go); else { glide = null; absorb = performance.now() + 1500; }
    };
    glide = requestAnimationFrame(go);
  }
  // true: this gesture is ours, the page must not move
  const running = () => state !== 'idle' && top0();
  let wAt = 0, wPow = 0, peak = 0, old = false;   // old: still the gesture that started the film (or the one that brought the panel up)
  addEventListener('wheel', (e) => {
    if (calm || e.ctrlKey || !e.cancelable) return;
    const now = performance.now(), pow = Math.abs(e.deltaY), fresh = (now - wAt > GAP && pow > 4) || pow > wPow * 1.8 + 20; wAt = now; wPow = pow;
    if (fresh) { old = false; peak = 0; } peak = Math.max(peak, pow);
    if (glide) { old = true; return e.preventDefault(); }
    if (old && now < absorb) return e.preventDefault();
    if (state === 'idle') { if (top0() && e.deltaY > 0) { e.preventDefault(); old = true; start(); } return; }
    if (!running() || e.deltaY <= 0) return;
    e.preventDefault();
    if (now < lockEnd) old = true; else if (!old || (now > lockEnd + 1200 && pow > 30 && pow > peak * .7)) { old = true; next(); }
  }, { passive: false });
  let ty = 0, tx = 0, mine = false;
  addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; tx = e.touches[0].clientX; mine = false; }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (calm || e.touches.length > 1 || !e.cancelable) return;
    if (glide || mine) return e.preventDefault();
    const dy = ty - e.touches[0].clientY; if (dy <= 0 || Math.abs(tx - e.touches[0].clientX) > dy || !top0()) return;
    e.preventDefault(); if (dy < 6) return; mine = true;
    if (state === 'idle') start(); else if (performance.now() >= lockEnd) next();
  }, { passive: false });
  addEventListener('keydown', (e) => {
    if (calm || !['ArrowDown', 'PageDown', ' '].includes(e.key) || e.shiftKey || !top0() || e.target.closest('a,button,input,summary')) return;
    e.preventDefault(); if (state === 'idle') start(); else if (!glide && !e.repeat && performance.now() >= lockEnd) next();
  });
  cue.addEventListener('click', start);

  function measure() {
    if (!calm) setFilms();
    // a sheet taller than the screen scrolls to its end before the next one covers it
    $$('.panel').forEach((p) => p.style.setProperty('--top', Math.min(0, innerHeight - p.offsetHeight) + 'px'));
    wake();
  }

  /* ---------- one loop, asleep when nothing moves ---------- */
  let raf = 0;
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const nav = $('#nav'), bar = $('#bar'), panels = $$('.panel'); let lastY = scrollY;
  function tick() {
    raf = 0; const y = scrollY;
    if (!calm) {
      if (y >= edge() - 2) { if (state !== 'idle') rest(); vid.pause(); }
      else if (state === 'idle' && vid.paused && vid.src) vid.play().catch(() => {});
      if (state !== 'idle') showBeat(walk.classList.contains('on') && walk.duration ? walk.currentTime / walk.duration : 0);
    }
    // bar colours follow what is under them
    let under = null; for (const s of panels) if (s.getBoundingClientRect().top < 40) under = s;
    nav.classList.toggle('dark', !!under && !under.classList.contains('night'));
    if (Math.abs(y - lastY) > 6) { nav.classList.toggle('tuck', y > lastY && !!under); lastY = y; }
    const end = under && under.classList.contains('night'), on = y > edge() * .5 && !end; bar.classList.toggle('on', on); bar.inert = !on; nav.classList.toggle('barred', on);
    if (state === 'play') raf = requestAnimationFrame(tick);
  }
  addEventListener('scroll', wake, { passive: true });
  let rz, rw = 0, rh = 0;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth !== rw || Math.abs(innerHeight - rh) > 120) { rw = innerWidth; rh = innerHeight; measure(); } else wake(); }, 120); });
  new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(measure, 120); }).observe($('#top'));

  /* ---------- reveals ---------- */
  $$('.panel').forEach((p) => $$('h2,.lead,.doors,.phone,.chips,.orbit,.film,.booth,.room,.slide,.copy>.pill,.qs,.end .badges', p).forEach((e, i) => { e.classList.add('rise'); e.style.setProperty('--i', i); }));
  const onSee = new Map();
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); const f = onSee.get(e.target); f && f(); } }), { rootMargin: '0px 0px -28% 0px' });
  panels.forEach((p) => io.observe(p));

  // films only play while they are on screen
  const vio = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting: i }) => {
    if (i) { if (!v.src) v.src = v.dataset.src || (tall() ? v.dataset.srcM : v.dataset.srcD); if (!calm) v.play().catch(() => {}); } else v.pause();
  }), { rootMargin: '25% 0px' });
  $$('video[data-src],video[data-src-d]').forEach((v) => { if (!saver) vio.observe(v); });

  /* ---------- icons ---------- */
  // games: the genre glyphs of the app (name + glyph, never a third-party logo); the rest is drawn to match
  const ICO = {
    blocks: ['#8FD46B', '<rect x="3.5" y="12.5" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="12.5" width="7.5" height="7.5" rx="1.6"/><rect x="8.25" y="4" width="7.5" height="7.5" rx="1.6"/>'],
    pad: ['#FF9A8A', '<path d="M7.5 8h9a4.5 4.5 0 0 1 4.4 5.4l-0.6 3a2.6 2.6 0 0 1-4.6 1.1L14.5 16h-5l-1.2 1.5a2.6 2.6 0 0 1-4.6-1.1l-0.6-3A4.5 4.5 0 0 1 7.5 8z"/><path d="M8 10.8v3M6.5 12.3h3"/><circle cx="15.4" cy="11.3" r="0.5"/><circle cx="17.2" cy="13.3" r="0.5"/>'],
    chute: ['#8CC8FF', '<path d="M3.5 11a8.5 6.5 0 0 1 17 0"/><path d="M3.5 11c1.4-1 2.85-1 4.25 0 1.4-1 2.85-1 4.25 0 1.4-1 2.85-1 4.25 0 1.4-1 2.85-1 4.25 0"/><path d="M3.5 11l7.2 7M20.5 11l-7.2 7M12 11v7"/><rect x="10.2" y="18" width="3.6" height="3" rx="1"/>'],
    swords: ['#FFD23F', '<path d="M4.5 4.5l10 10M12.5 16.5l4-4M15.5 15.5l4 4M19.5 4.5l-10 10M7.5 12.5l4 4M8.5 15.5l-4 4"/>'],
    mask: ['#C6B1FF', '<path d="M2.5 9.5c3.2-1.6 6.3-1.3 9.5 0.8 3.2-2.1 6.3-2.4 9.5-0.8 0 4.3-2.1 7.3-5.2 7.3-2 0-3.3-1.4-4.3-3-1 1.6-2.3 3-4.3 3-3.1 0-5.2-3-5.2-7.3z"/><circle cx="7.6" cy="12.2" r="1.3"/><circle cx="16.4" cy="12.2" r="1.3"/>'],
    eye: ['#FFB4D9', '<path d="M2.5 12.5C5.5 6 18.5 6 21.5 12.5M5 9L3.2 6.8M19 9l1.8-2.2M7 18.2c3 1.5 7 1.5 10 0"/><circle cx="12" cy="13" r="3.7" fill="currentColor"/><circle cx="10.7" cy="11.7" r="1.4" fill="#fff" stroke="none"/>'],
    mic: ['#FFA6D3', '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'],
    ghost: ['#C3CAE0', '<path d="M6 20.5V10.5a6 6 0 0 1 12 0v10l-2-1.6-2 1.6-2-1.6-2 1.6-2-1.6z"/><circle cx="9.8" cy="11" r="0.9"/><circle cx="14.2" cy="11" r="0.9"/>'],
    note: ['#C6B1FF', '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'],
    board: ['#3DDC97', '<path d="M2.5 9.5c1.5 0 1.8 3 4 3h11c2.2 0 2.5-3 4-3"/><circle cx="8" cy="16.5" r="1.9"/><circle cx="16" cy="16.5" r="1.9"/>'],
    hanger: ['#FFD23F', '<path d="M9.5 6.7a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.1.8-1.1 1.7l8.5 5.6c1.3.9.7 2.7-.8 2.7H4.3c-1.5 0-2.1-1.8-.8-2.7L12 10.7"/>'],
    ball: ['#8FE8B8', '<circle cx="12" cy="12" r="8.5"/><path d="M12 8.3l3.3 2.4-1.3 3.9h-4l-1.3-3.9z"/><path d="M12 3.5v4.8M15.3 10.7l4.8-1.6M14 14.6l2.9 4.1M10 14.6l-2.9 4.1M8.7 10.7L3.9 9.1"/>'],
    pencil: ['#FFB072', '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/>'],
    clapper: ['#8CC8FF', '<path d="M4 9.5h16V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 9.5l14.8-4 0.7 2.6M8.2 8.4l1.3-3.1M12.8 7.2l1.3-3.1"/>'],
    laugh: ['#FFD23F', '<circle cx="12" cy="12" r="8.5"/><path d="M7.5 13h9c0 2.8-2 4.5-4.5 4.5S7.5 15.8 7.5 13zM7.3 9.7l1.3-1.2 1.3 1.2M14.1 9.7l1.3-1.2 1.3 1.2"/>']
  };
  const ico = (k) => `<i class="ico" style="--i:${ICO[k][0]}" aria-hidden="true"><svg viewBox="0 0 24 24">${ICO[k][1]}</svg></i>`;
  $$('[data-ico]').forEach((b) => b.insertAdjacentHTML('afterbegin', ico(b.dataset.ico)));

  /* ---------- pick a ruum ---------- */
  const COL = { kofi: '#7CC4FF', mia: '#FFA6D3', jorge: '#FFB072', lena: '#C6B1FF', oli: '#FFD95E', theo: '#8FE8B8', sam: '#8CC8FF', kai: '#FFB4D9', noor: '#A9D4FF' };
  const Cap = (s) => s[0].toUpperCase() + s.slice(1);
  const ROOMS = {
    boss: { log: [['kofi', 'died to the same boss 14 times'], ['mia', '14?? rookie numbers'], ['kofi', 'i need moral support not stats'], ['oli', 'ok what build are you running'], ['kofi', '...vibes'], ['oli', 'found the problem']],
      say: [['same 😭', ['kofi', 'finally someone gets it']], ['need a healer?', ['mia', 'YES get in here']], ['skill issue', ['kofi', 'wow okay']]] },
    mc: { log: [['theo', 'who put a cow on my roof'], ['jorge', 'the cow wanted a view'], ['theo', 'ok fair but she needs stairs'], ['kai', 'already building them'], ['kai', 'she has a balcony now'], ['theo', 'best neighbors ever']],
      say: [['name her Moozart', ['jorge', 'the sign is already up']], ['can i build too?', ['kai', 'grab some wood, we’re by the river']], ['justice for the roof', ['theo', 'thank you!!']]] },
    songs: { log: [['lena', 'wrote a chorus in the shower'], ['sam', 'sing it rn'], ['lena', 'only with the robot filter on'], ['sam', 'robot heartbreak era'], ['noor', 'wait this goes hard'], ['lena', 'ok now i need a second verse']],
      say: [['i play guitar', ['lena', 'pls stay']], ['again again', ['sam', 'encore!!']], ['robot is crying', ['noor', 'we all are']]] },
    study: { log: [['mia', '25 min of focus then we yap'], ['noor', 'mic off till the timer'], ['mia', 'what are you on'], ['noor', 'chem so pray for me'], ['oli', 'timer’s up'], ['oli', 'YAP']],
      say: [['chem buddies?', ['noor', 'omg yes let’s do chapter 6']], ['5 more minutes', ['mia', 'respect']], ['i’m so cooked', ['oli', 'we’re cooked together']]] },
    films: { log: [['jorge', 'hot take but the sequel is better'], ['lena', 'leave'], ['sam', 'no let him cook'], ['jorge', 'the soundtrack ALONE'], ['lena', 'ok the soundtrack ate'], ['jorge', 'thank you']],
      say: [['he’s right', ['jorge', 'my new best friend']], ['he’s so wrong', ['lena', 'THANK you']], ['rewatch tonight?', ['sam', 'bringing popcorn']]] }
  };
  const log = $('#chatLog'), say = $('#chatSay'); let chatRun = 0;
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
  const bubble = (who, text) => {
    const d = document.createElement('div');
    if (who === 'me') { d.className = 'msg me'; d.textContent = text; }
    else { d.className = 'msg'; d.style.setProperty('--c', COL[who]); d.innerHTML = `<img src="img/face-${who}.webp${V}" width="36" height="36" alt=""><b>${Cap(who)}</b><span></span>`; $('span', d).textContent = text; }
    log.append(d); while (log.children.length > 9) log.firstChild.remove(); return d;
  };
  async function talk(who, text, id, quick) {
    const d = bubble(who, ''), s = $('span', d); s.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>';
    await wait(quick || 420 + text.length * 17); if (id !== chatRun) return false; s.textContent = text; return true;
  }
  async function enter(key) {
    const id = ++chatRun, R = ROOMS[key], btn = $(`.door[data-room=${key}]`);
    $$('.door').forEach((d) => d.setAttribute('aria-pressed', d === btn)); $('#chatName').textContent = $('b', btn).textContent; $('#chatImg').src = `img/ruum-${key}.webp${V}`;
    log.textContent = ''; say.textContent = '';
    R.say.forEach(([t, [who, back]]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', async () => { const r = ++chatRun; b.remove(); $$('.dots', log).forEach((x) => x.closest('.msg').remove()); bubble('me', t); await wait(500); if (r === chatRun) talk(who, back, r); }); say.append(b); });
    bubble(...R.log[0]); bubble(...R.log[1]);
    for (const [who, t] of R.log.slice(2)) { await wait(520); if (id !== chatRun || !(await talk(who, t, id))) return; }
  }
  $$('.door').forEach((d) => d.addEventListener('click', () => { enter(d.dataset.room); if (innerWidth <= 860) d.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }));
  onSee.set($('#ruums'), () => enter('boss'));

  /* ---------- interests ---------- */
  // the five games come first, in the order of the app's own list (GAMES in the prototype)
  const LOVES = { 'Minecraft': 'theo jorge kai', 'Roblox': 'mia noor', 'Fortnite': 'jorge kofi oli', 'Brawl Stars': 'sam theo', 'Marvel Rivals': 'oli lena kofi', 'Anime': 'mia noor sam', 'K-pop': 'lena mia kai', 'Horror movies': 'jorge sam', 'Songwriting': 'lena noor', 'Skating': 'oli jorge', 'Thrifting': 'noor lena kai', 'Football': 'kofi sam oli', 'Drawing': 'theo mia', 'Bad puns': 'sam oli kofi theo' };
  const ICON = { 'Minecraft': 'blocks', 'Roblox': 'pad', 'Fortnite': 'chute', 'Brawl Stars': 'swords', 'Marvel Rivals': 'mask', 'Anime': 'eye', 'K-pop': 'mic', 'Horror movies': 'ghost', 'Songwriting': 'note', 'Skating': 'board', 'Thrifting': 'hanger', 'Football': 'ball', 'Drawing': 'pencil', 'Bad puns': 'laugh' };
  const WHO = ['kofi', 'mia', 'jorge', 'lena', 'oli', 'theo', 'sam', 'kai', 'noor'], chips = $('#chips'), orbit = $('#orbit'), match = $('#match'), picked = new Set();
  Object.keys(LOVES).forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.innerHTML = ico(ICON[k]) + k; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { picked.has(k) ? picked.delete(k) : picked.add(k); b.setAttribute('aria-pressed', picked.has(k)); seat(); }); chips.append(b); });
  const faces = {}; WHO.concat('mochi').forEach((w) => { const i = new Image(300, 300); i.src = `img/face-${w}.webp${V}`; i.alt = ''; i.loading = 'lazy'; if (w === 'mochi') i.className = 'you'; orbit.append(i); faces[w] = i; });
  function seat() {
    const W = orbit.clientWidth, H = orbit.clientHeight, s = faces.kofi.offsetWidth, me = faces.mochi.offsetWidth, sc = {};
    WHO.forEach((w) => { sc[w] = [...picked].filter((k) => LOVES[k].split(' ').includes(w)).length; });
    const inn = WHO.filter((w) => sc[w]).sort((a, b) => sc[b] - sc[a]), out = WHO.filter((w) => !sc[w]);
    const put = (w, x, y, k, off) => { faces[w].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k})`; faces[w].classList.toggle('off', off); };
    // matches line up on both sides, close to you; the others wait at the edges
    const step = Math.min(s * 1.12, (W / 2 - me / 2 - s * .62) / (W < 700 ? 1.6 : 3)), base = me / 2 + s * .62;
    const cols = (n) => (W < 700 && inn.length > 4 ? Math.min(n, 2) : n), mid = (cols(Math.ceil(inn.length / 2)) - cols(inn.length >> 1)) * step / 2;
    put('mochi', mid, 0, 1, false);
    inn.forEach((w, i) => { const side = i % 2 ? 1 : -1, k = i >> 1, two = W < 700 && inn.length > 4, col = two ? k % 2 : k, row = two ? (k >> 1) : 0;
      put(w, mid + side * (base + col * step), two ? (row ? 1 : -1) * s * .58 : 0, 1.06, false); });
    const SLOT = [[.93, -.8], [.8, .8], [.66, -.85], [.5, .85], [.36, -.85]];
    out.forEach((w, i) => { const [x, y] = SLOT[i >> 1], side = i % 2 ? 1 : -1; put(w, side * x * (W - s) / 2, side * y * (H - s) / 2, picked.size ? .64 : .82, picked.size > 0); });
    orbit.classList.toggle('full', inn.length > 6);
    const N = inn.map(Cap);
    match.textContent = !picked.size ? 'Pick one to see who else loves it.' : N.length === 1 ? `${N[0]} gets it.` : N.length <= 3 ? `${N.slice(0, -1).join(', ')} and ${N[N.length - 1]} get it.` : `${N[0]}, ${N[1]} and ${N.length - 2} others get it.`;
  }
  onSee.set($('#people'), () => { seat(); setTimeout(() => { if (!picked.size && !calm) $$('.chip')[0].click(); }, 1100); });
  addEventListener('resize', () => requestAnimationFrame(seat)); seat();

  /* ---------- the room ---------- */
  const deco = $('#deco'), pics = $$('#roomPics img'), room = $('#roomPics'), NAMES = ['Just moved in', 'Somewhere to sit', 'Good lighting', 'Now it’s yours', 'Ready for movie night'];
  let stageAt = 0;
  const show = () => { const v = +deco.value; deco.style.setProperty('--p', v * 25 + '%'); if (v === stageAt) return; stageAt = v; pics.forEach((p, i) => p.classList.toggle('on', i === v)); $('#decoName').textContent = NAMES[v]; deco.setAttribute('aria-valuetext', NAMES[v]); if (!calm) { room.classList.remove('bump'); void room.offsetWidth; room.classList.add('bump'); } };
  deco.addEventListener('input', () => { touched = true; show(); });
  let touched = false;
  onSee.set($('#room'), async () => {
    await Promise.all(pics.slice(1).map((p) => { p.src = p.dataset.src; return p.decode().catch(() => {}); }));
    if (!calm) for (const v of [1, 2, 3, 4]) { await wait(v === 1 ? 700 : 850); if (touched) return; deco.value = v; show(); }
  });

  rw = innerWidth; rh = innerHeight; measure();
})();
