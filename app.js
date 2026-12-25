/* Time. Screen clocks. Series 01 and 02. No dependencies, no trackers. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const p2 = n => String(n).padStart(2, '0');
const TAU = Math.PI * 2;
const params = new URLSearchParams(location.search);

/* ---------- number words ---------- */
const EN1 = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const EN10 = ['','','twenty','thirty','forty','fifty'];
const en = n => n < 20 ? EN1[n] : EN10[Math.floor(n / 10)] + (n % 10 ? '-' + EN1[n % 10] : '');
const FR1 = ['zéro','un','deux','trois','quatre','cinq','six','sept','huit','neuf','dix','onze','douze','treize','quatorze','quinze','seize','dix-sept','dix-huit','dix-neuf'];
const FR10 = ['','','vingt','trente','quarante','cinquante'];
const fr = (n, fem) => {
  let w;
  if (n < 20) w = FR1[n];
  else { const t = Math.floor(n / 10), u = n % 10; w = FR10[t] + (u === 0 ? '' : u === 1 ? ' et un' : '-' + FR1[u]); }
  return fem ? w.replace(/(^|\s)un$/, '$1une') : w;
};
function wordsEN(d) {
  const H = d.getHours(), M = d.getMinutes(), S = d.getSeconds();
  let hour = en(H % 12 || 12);
  if (M === 0 && H === 0) hour = 'midnight';
  if (M === 0 && H === 12) hour = 'noon';
  const min = M === 0 ? ((H === 0 || H === 12) ? '' : "o'clock") : M < 10 ? 'oh ' + en(M) : en(M);
  const sec = S === 0 ? 'exactly' : S === 1 ? 'and one second' : 'and ' + en(S) + ' seconds';
  const per = (H === 0 || H === 12) && M === 0 ? '' : H < 5 ? 'at night' : H < 12 ? 'in the morning' : H < 18 ? 'in the afternoon' : H < 22 ? 'in the evening' : 'at night';
  return { lines: [hour, min].filter(Boolean), sec, per };
}
function wordsFR(d) {
  const H = d.getHours(), M = d.getMinutes(), S = d.getSeconds();
  const hour = H === 0 ? 'minuit' : H === 12 ? 'midi' : H === 1 ? 'une heure' : fr(H) + ' heures';
  const min = M === 0 ? '' : fr(M, true);
  const sec = S === 0 ? 'pile' : 'et ' + fr(S, true) + (S === 1 ? ' seconde' : ' secondes');
  return { lines: [hour, min].filter(Boolean), sec, per: '' };
}

/* ---------- shared helpers ---------- */
const tzOffset = d => { const o = -d.getTimezoneOffset(), s = o >= 0 ? '+' : '-', a = Math.abs(o); return s + p2(Math.floor(a / 60)) + ':' + p2(a % 60); };
const isoLocal = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}${tzOffset(d)}`;
const dayOfYear = d => Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 0)) / 864e5);
const msOfDay = d => ((d.getHours() * 60 + d.getMinutes()) * 60 + d.getSeconds()) * 1000 + d.getMilliseconds();
function flash(el, text) {
  if (el.textContent === text) return;
  el.textContent = text;
  el.classList.remove('fade'); el.classList.add('chg');
  requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add('fade'); el.classList.remove('chg'); }));
}

/* ======================================================================
   01  TIME DILATION
   Seconds within each minute follow f(x) = x - a·sin(2πx)/2π.
   f(0)=0, f(1)=1, monotonic (a<1): slow around the minute, fast mid-minute.
   ====================================================================== */
const A = 0.85;
const dilF = x => x - A * Math.sin(TAU * x) / TAU;
const dilRate = x => 1 - A * Math.cos(TAU * x);
const dilInv = y => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; dilF(m) < y ? lo = m : hi = m; } return (lo + hi) / 2; };
const DIL_X = Array.from({ length: 61 }, (_, i) => dilInv(i / 60));
function dilState(d) {
  const x = (d.getSeconds() + d.getMilliseconds() / 1000) / 60;
  const disp = Math.min(59.999, 60 * dilF(x));
  return { x, disp, sec: Math.floor(disp), rate: dilRate(x), drift: disp - 60 * x };
}
const dilation = {
  id: 'dilation', title: 'Time dilation', desc: 'Uneven seconds, exact minutes.',
  preview(d) { return `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(dilState(d).sec)}`; },
  mount(root) {
    root.className = 'clk dil';
    root.innerHTML = `<div class="d-comp"><div class="d-time"><span class="d-hm"></span>:<span class="d-s"></span></div>
      <canvas></canvas><div class="d-meta"></div></div>
      <div><p class="caption"><b>Time dilation.</b> Every minute lasts exactly sixty seconds, but its seconds are not equal. They crawl as the minute turns and rush through the middle. Hours and minutes are always exact; the seconds lag, lead, then land on time.</p></div>`;
    this.hm = $('.d-hm', root); this.s = $('.d-s', root); this.meta = $('.d-meta', root);
    this.cv = $('canvas', root); this.ctx = this.cv.getContext('2d'); this.last = {};
  },
  resize() { const r = this.cv.getBoundingClientRect(), k = devicePixelRatio || 1; this.cv.width = Math.round(r.width * k); this.cv.height = Math.round(r.height * k); this.k = k; },
  frame(d) {
    const st = dilState(d);
    const hm = `${p2(d.getHours())}:${p2(d.getMinutes())}`;
    if (this.last.hm !== hm) this.hm.textContent = this.last.hm = hm;
    const ss = p2(st.sec);
    if (this.last.ss !== ss) this.s.textContent = this.last.ss = ss;
    // white where time crawls (around :00), real red where it rushes (mid-minute); continuous with the rate
    const t = Math.min(1, Math.max(0, (st.rate - (1 - A)) / (2 * A)));
    const col = `rgb(255,${Math.round(255 - 213 * t)},${Math.round(255 - 229 * t)})`;
    this.s.style.color = col; this.col = col;
    const dr = ((st.drift >= 0 ? '+' : '−') + Math.abs(st.drift).toFixed(1)).padStart(5, ' ');
    this.meta.innerHTML = `drift  <b style="color:${this.col}">${dr} s</b>   rate  ${st.rate.toFixed(2)}×`;
    this.draw(st);
  },
  draw(st) {
    const kk = devicePixelRatio || 1;
    if (Math.round(this.cv.clientWidth * kk) !== this.cv.width || Math.round(this.cv.clientHeight * kk) !== this.cv.height) this.resize();
    const c = this.ctx, W = this.cv.width, H = this.cv.height, k = this.k || 1;
    if (!W) return;
    c.clearRect(0, 0, W, H);
    const top = 12 * k, bot = H - 2 * k, pad = 1 * k, w = W - 2 * pad;
    c.font = `${10 * k}px ui-monospace,monospace`; c.fillStyle = '#555'; c.textBaseline = 'top';
    [0, 15, 30, 45].forEach(i => c.fillText(String(i), pad + i / 60 * w + 2 * k, 0));
    c.lineWidth = Math.max(1, k);
    for (let i = 0; i <= 60; i++) {
      const xt = pad + i / 60 * w, xb = pad + DIL_X[i] * w;
      c.strokeStyle = i <= st.sec ? '#cfcfcf' : '#2c2c2c';
      if (i === 60) c.strokeStyle = '#2c2c2c';
      c.beginPath(); c.moveTo(xt, top); c.lineTo(xb, bot); c.stroke();
    }
    c.strokeStyle = '#FF2A1A'; c.lineWidth = 2 * k;
    c.beginPath(); c.moveTo(pad + st.disp / 60 * w, top - 3 * k); c.lineTo(pad + st.x * w, bot); c.stroke();
    c.fillStyle = '#FF2A1A'; c.fillRect(pad + st.x * w - 3 * k, bot - 1 * k, 6 * k, 3 * k);
  }
};

/* ======================================================================
   02  TIME CODE   SMPTE HH:MM:SS:FF @ 25 fps (EBU, non-drop)
   ====================================================================== */
const tcOf = d => { const ms = msOfDay(d); return { ff: Math.floor((ms % 1000) / 40), frames: Math.floor(ms / 40) }; };
const timecode = {
  id: 'timecode', title: 'Time code', desc: 'Broadcast timecode, 25 frames a second.',
  preview(d) { return `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}:${p2(tcOf(d).ff)}`; },
  mount(root) {
    root.className = 'clk tc';
    const cell = (k, cls) => `<div class="s-cell"><span class="s-k">${k}</span><span class="s-v ${cls}"></span></div>`;
    root.innerHTML = `<div class="slate"><div class="clap"></div>
      <div class="s-row">${cell('Prod.', 'v-prod')}${cell('Roll', 'v-roll')}${cell('Scene', 'v-scene')}${cell('Take', 'v-take')}</div>
      <div class="s-row"><div class="s-cell s-tc"><div class="tcd"></div><div class="fbar">${'<i></i>'.repeat(25)}</div></div></div>
      <div class="s-row">${cell('Date', 'v-date')}${cell('Zone', 'v-tz')}${cell('Frame', 'v-fr')}${cell('<span class="rec"></span>25 fps', 'v-fps')}</div>
    </div>
    <p class="caption"><b>Time code.</b> The time of day as broadcast SMPTE timecode: hours, minutes, seconds and frames, 25 to the second. The slate claps on every minute.</p>`;
    this.q = s => $(s, root);
    this.q('.v-prod').textContent = 'TIME.';
    this.q('.v-fps').textContent = 'EBU ND';
    this.tcd = this.q('.tcd'); this.bars = [...root.querySelectorAll('.fbar i')];
    this.clap = this.q('.clap'); this.rec = this.q('.rec');
    this.tcd.innerHTML = '<span class="hh"></span><span class="sep">:</span><span class="mm"></span><span class="sep">:</span><span class="ss"></span><span class="sep">:</span><span class="ff"></span>';
    this.el = { hh: this.q('.hh'), mm: this.q('.mm'), ss: this.q('.ss'), ff: this.q('.ff') };
    this.last = {};
  },
  set(k, v) { if (this.last[k] !== v) { this.last[k] = v; (this.el[k] || this.q('.v-' + k)).textContent = v; } },
  frame(d) {
    const { ff, frames } = tcOf(d);
    if (this.last.frames === frames) return;
    this.last.frames = frames;
    this.set('hh', p2(d.getHours())); this.set('mm', p2(d.getMinutes())); this.set('ss', p2(d.getSeconds())); this.set('ff', p2(ff));
    this.set('roll', 'A' + String(dayOfYear(d)).padStart(3, '0'));
    this.set('scene', p2(d.getHours())); this.set('take', String(d.getMinutes() + 1));
    this.set('date', `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`);
    this.set('tz', 'UTC' + tzOffset(d)); this.set('fr', String(frames).padStart(7, '0'));
    this.bars.forEach((b, i) => { b.className = i === ff ? 'on' : i < ff ? 'past' : ''; });
    this.clap.classList.toggle('open', d.getSeconds() === 59 && ff >= 13);
    this.rec.classList.toggle('off', ff >= 13);
  }
};

/* ======================================================================
   03  HTML. TIME.
   ====================================================================== */
const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const html = {
  id: 'html', title: 'HTML. Time.', desc: 'The time as live markup.',
  preview(d) { return `<time>\n  ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}\n</time>`; },
  mount(root) {
    root.className = 'clk html';
    const P = s => `<span class="tk-p">${s}</span>`;
    const L = (n, inner, cls = '') => `<div class="ln ${cls}"><span class="no">${n}</span><span class="src">${inner}</span></div>`;
    root.innerHTML = `<div class="code">${[L(1, '<span class="tk-c">&lt;!-- HTML. Time. --&gt;</span>'),
      L(2, P('&lt;') + '<span class="tk-t">time</span>'),
      L(3, '  <span class="tk-a">datetime</span>' + P('=') + '<span class="tk-q">"</span><span class="tk-s dt"><span class="g-d"></span>T<span class="g-h"></span>:<span class="g-m"></span>:<span class="g-s"></span><span class="g-z"></span></span><span class="tk-q">"</span>'),
      L(4, '  <span class="tk-a">title</span>' + P('=') + '<span class="tk-q">"</span><span class="tk-s g-t"></span><span class="tk-q">"</span>' + P('&gt;')),
      L(5, '  <span class="txt"><span class="g-txt"></span><span class="caret"></span></span>', 'big'),
      L(6, P('&lt;/') + '<span class="tk-t">time</span>' + P('&gt;'))].join('')}</div>
    <p class="caption"><b>HTML. Time.</b> The clock as its own source code: a valid HTML &lt;time&gt; element, rewritten every second. Changed characters light up.</p>`;
    this.root = root; this.code = $('.code', root);
    this.g = {}; ['d', 'h', 'm', 's', 'z', 't', 'txt'].forEach(k => this.g[k] = $('.g-' + k, root));
  },
  resize() {
    const r = this.root.getBoundingClientRect();
    // longest small line ≈ 45 ch incl. gutter; mono ≈ 0.6em per ch
    const cs = Math.max(11, Math.min(28, r.width / (46 * 0.61), r.height / 16));
    const bs = Math.max(cs * 1.5, Math.min((r.width - 7 * cs * 0.61) / (8.6 * 0.62), (r.height - cs * 1.55 * 5 - 90) / 1.15));
    this.code.style.setProperty('--cs', cs.toFixed(1) + 'px');
    this.code.style.setProperty('--bs', bs.toFixed(1) + 'px');
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec && this.lastT) return;
    this.lastS = sec; this.lastT = 1;
    const g = this.g;
    flash(g.d, `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`);
    flash(g.h, p2(d.getHours())); flash(g.m, p2(d.getMinutes())); flash(g.s, p2(sec)); flash(g.z, tzOffset(d));
    flash(g.t, `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`);
    g.txt.textContent = `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(sec)}`;
  }
};

/* ======================================================================
   04  TIME STOP
   Runs, then now and then stops dead for a moment, then races to catch up.
   Hold anywhere to stop it yourself.
   ====================================================================== */
const rand = (a, b) => a + Math.random() * (b - a);
const stop = {
  id: 'stop', title: 'Time stop', desc: 'Freezes, then catches up. Hold to stop.',
  holdToStop: true,
  preview(d) { return `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`; },
  mount(root) {
    root.className = 'clk stp';
    let ticks = '';
    for (let i = 0; i < 60; i++) {
      const big = i % 5 === 0;
      ticks += `<rect x="${big ? -3.2 : -0.9}" y="${big ? -97 : -97}" width="${big ? 6.4 : 1.8}" height="${big ? 24 : 7}" fill="#fff" transform="rotate(${i * 6})"/>`;
    }
    root.innerHTML = `<svg viewBox="-104 -104 208 208" aria-label="Clock">
      <circle r="103" fill="none" stroke="#1c1c1c" stroke-width="1"/>
      ${ticks}
      <g class="hh"><rect x="-4.6" y="-58" width="9.2" height="72" fill="#fff"/></g>
      <g class="mh"><rect x="-3.4" y="-90" width="6.8" height="110" fill="#fff"/></g>
      <g class="sh"><rect x="-1" y="-62" width="2" height="90" fill="#FF4D00"/><circle cy="-64" r="7.5" fill="#FF4D00"/><circle r="2.2" fill="#FF4D00"/></g>
    </svg>
    <div class="s-side">
      <div class="s-read"><b class="s-dig"></b><span class="s-state"></span></div>
      <p class="caption"><b>Time stop.</b> Now and then the clock stops dead, then races to catch up. Hold the screen to stop it yourself. It never loses a second.</p>
    </div>`;
    this.hh = $('.hh', root); this.mh = $('.mh', root); this.sh = $('.sh', root);
    this.dig = $('.s-dig', root); this.stEl = $('.s-state', root);
    const now = Date.now();
    this.D = now; this.mode = 'run'; this.lastNow = now; this.held = false;
    this.nextAt = now + rand(6000, 11000);
    root.addEventListener('pointerdown', () => { this.held = true; this.freeze(Date.now(), Infinity); });
    const up = () => { if (!this.held) return; this.held = false; this.mode = 'catch'; };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('pointerleave', up);
  },
  freeze(now, dur) { if (this.mode !== 'stop') { this.mode = 'stop'; this.stopStart = now; } this.stopUntil = now + dur; },
  frame(d) {
    const now = d.getTime(), dt = Math.min(100, now - this.lastNow); this.lastNow = now;
    if (this.mode === 'run') {
      this.D = now;
      if (now >= this.nextAt) this.freeze(now, rand(1500, 6000));
    } else if (this.mode === 'stop') {
      if (!this.held && now >= this.stopUntil) this.mode = 'catch';
    }
    if (this.mode === 'catch') {
      const gap = now - this.D;
      this.D += Math.max(gap * (1 - Math.exp(-dt / 160)), Math.min(gap, dt * 2));
      if (now - this.D < 6) { this.D = now; this.mode = 'run'; this.nextAt = now + rand(14000, 42000); }
    }
    const t = new Date(this.D);
    const s = t.getSeconds() + t.getMilliseconds() / 1000, m = t.getMinutes() + s / 60, hr = (t.getHours() % 12) + m / 60;
    this.sh.setAttribute('transform', `rotate(${(s * 6).toFixed(2)})`);
    this.mh.setAttribute('transform', `rotate(${(m * 6).toFixed(2)})`);
    this.hh.setAttribute('transform', `rotate(${(hr * 30).toFixed(2)})`);
    const dig = `${p2(t.getHours())}:${p2(t.getMinutes())}:${p2(t.getSeconds())}`;
    if (this.lastDig !== dig) this.dig.textContent = this.lastDig = dig;
    let st = 'running', cls = '';
    if (this.mode === 'stop') { st = 'stopped ' + ((now - this.stopStart) / 1000).toFixed(1) + ' s'; cls = 'stopped'; }
    else if (this.mode === 'catch') st = 'catching up −' + ((now - this.D) / 1000).toFixed(1) + ' s';
    this.stEl.textContent = st; this.stEl.className = 's-state ' + cls;
  }
};

/* ======================================================================
   05  TIME TIME   the time in words
   ====================================================================== */
let lang = localStorage.getItem('tc-lang') || ((navigator.language || '').startsWith('fr') ? 'fr' : 'en');
const words = {
  id: 'words', title: 'Time time', desc: 'The time, spelled out.',
  preview(d) { return wordsEN(d).lines.join('\n'); },
  mount(root) {
    root.className = 'clk wrd';
    root.innerHTML = `<div class="w-box"></div><div class="w-foot"><p class="caption"><b>Time time.</b> The time, said the way you would say it. Spelled out in full, every second.</p><button class="lang"></button></div>`;
    this.box = $('.w-box', root); this.btn = $('.lang', root);
    this.btn.addEventListener('pointerdown', e => e.stopPropagation());
    this.btn.addEventListener('pointerup', e => e.stopPropagation());
    this.btn.addEventListener('click', e => { e.stopPropagation(); lang = lang === 'en' ? 'fr' : 'en'; localStorage.setItem('tc-lang', lang); this.key = null; this.paint(); });
    this.paint();
  },
  paint() {
    this.btn.innerHTML = lang === 'en' ? '<b>EN</b> <span>/ FR</span>' : '<span>EN /</span> <b>FR</b>';
    this.key = null; this.frame(new Date());
  },
  resize() { this.key = null; this.frame(new Date()); },
  frame(d) {
    const w = (lang === 'fr' ? wordsFR : wordsEN)(d);
    const key = lang + w.lines.join('|') + w.sec + w.per;
    if (key === this.key) return; this.key = key;
    const phr = w.lines.map(t => [t, '']).concat([[w.sec, 'a']]); if (w.per) phr.push([w.per, 's']);
    const wordy = []; phr.forEach(([t, c]) => t.split(' ').forEach(x => wordy.push([x, c])));
    const render = ls => { this.box.innerHTML = ls.map(([t, c]) => `<div class="w-l ${c}">${t}</div>`).join(''); return this.fit(); };
    const a = render(wordy), b = render(phr);
    if (a > b * 1.08) render(wordy);
  },
  fit() {
    const box = this.box, W = box.clientWidth, H = box.clientHeight; if (!W || !H) return 0;
    box.style.fontSize = '100px';
    let maxW = 0; for (const el of box.children) maxW = Math.max(maxW, el.scrollWidth);
    const totalH = box.scrollHeight;
    const k = Math.min(W / maxW, H / totalH) * 0.98;
    const fs = Math.min(100 * k, 260); box.style.fontSize = fs.toFixed(1) + 'px'; return fs;
  }
};

/* ======================================================================
   SERIES 02
   ====================================================================== */
const hm = d => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
const hms = d => `${hm(d)}:${p2(d.getSeconds())}`;
/* fit one block of text into a box: scales font-size so the widest line and the height both fit */
function fitBox(box, el, maxPx) {
  const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
  el.style.fontSize = '100px';
  const w = el.scrollWidth || 1, hgt = el.scrollHeight || 1;
  el.style.fontSize = Math.max(8, Math.min(100 * W / w, 100 * H / hgt, maxPx || 9999)).toFixed(1) + 'px';
}

/* ======================================================================
   06  LIVE BY THE CLOCK. DIE BY THE CLOCK.
   The sentence is the dial. LIVE sits at 12, DIE at 6; the hands cut through the words.
   ====================================================================== */
const livedie = {
  id: 'livedie', series: 2, title: 'Live by the clock', desc: 'Live at 12. Die at 6. The hands cut through the words.',
  preview(d) { return `LIVE\n${hm(d)}\nDIE`; },
  mount(root) {
    root.className = 'clk stp ld';
    let ticks = '';
    for (let i = 0; i < 60; i++) { const big = i % 5 === 0; ticks += `<rect x="${big ? -1.6 : -.6}" y="-103" width="${big ? 3.2 : 1.2}" height="${big ? 9 : 4}" fill="${big ? '#fff' : '#666'}" transform="rotate(${i * 6})"/>`; }
    root.innerHTML = `<svg viewBox="-104 -104 208 208" aria-label="Clock">${ticks}
      <g class="ld-t" fill="#fff" text-anchor="middle" font-weight="700">
        <text y="-40" font-size="50" letter-spacing="-2.4">LIVE</text>
        <text y="-22" font-size="15.2" letter-spacing="-.3">BY THE CLOCK.</text>
        <text y="52" font-size="50" letter-spacing="-2.4">DIE</text>
        <text y="73" font-size="15.2" letter-spacing="-.3">BY THE CLOCK.</text>
      </g>
      <g class="ld-h" style="mix-blend-mode:difference"><g class="hh"><rect x="-4" y="-60" width="8" height="72" fill="#fff"/></g><g class="mh"><rect x="-2.6" y="-96" width="5.2" height="110" fill="#fff"/></g></g>
      <g class="sh"><rect x="-.9" y="-92" width="1.8" height="112" fill="#FF4D00"/><circle r="3.4" fill="#FF4D00"/></g>
    </svg>
    <div class="s-side">
      <div class="s-read"><b class="s-dig"></b></div>
      <p class="caption"><b>Live by the clock. Die by the clock.</b> The sentence is the dial. LIVE sits at 12, DIE at 6, and the hands cut through the words all day. Read it like any clock.</p>
    </div>`;
    this.hh = $('.hh', root); this.mh = $('.mh', root); this.sh = $('.sh', root); this.dig = $('.s-dig', root);
  },
  frame(d) {
    const s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, hr = (d.getHours() % 12) + m / 60;
    this.sh.setAttribute('transform', `rotate(${(s * 6).toFixed(2)})`);
    this.mh.setAttribute('transform', `rotate(${(m * 6).toFixed(2)})`);
    this.hh.setAttribute('transform', `rotate(${(hr * 30).toFixed(2)})`);
    const t = hms(d); if (this.last !== t) { this.dig.textContent = this.last = t; }
  }
};

/* ======================================================================
   07  TIME IS HERE
   A wayfinding map. The 12 hours are stops on a loop; the pin is YOU ARE HERE.
   The track fills from the last stop to the pin, so the minute shows too.
   ====================================================================== */
const here = {
  id: 'here', series: 2, title: 'Time is here', desc: 'You are here, on the 12-hour loop.',
  preview(d) { return `YOU ARE HERE\n${hm(d)}`; },
  mount(root) {
    root.className = 'clk hr';
    root.innerHTML = `<div class="h-map"><svg></svg><div class="h-mid"><div class="h-you">You are here</div><div class="h-time"></div><div class="h-next"></div></div></div>
      <p class="caption"><b>Time is here.</b> The hours are stops on a loop and the pin is you. The line fills toward the next stop, so you can read the minute off the map.</p>`;
    this.map = $('.h-map', root); this.svg = $('svg', root); this.t = $('.h-time', root); this.nx = $('.h-next', root);
    this.lastH = -1;
  },
  geom() {
    const W = this.map.clientWidth, Hh = this.map.clientHeight, m = 20;
    const x0 = m, y0 = m, w = W - 2 * m, h = Hh - 2 * m, P = 2 * (w + h);
    const cd = [w / 2, w / 2 + h, w / 2 + h + w, w / 2 + 2 * h + w];
    const pt = dd => {
      dd = ((dd % P) + P) % P;
      if (dd <= cd[0]) return [x0 + w / 2 + dd, y0];
      if (dd <= cd[1]) return [x0 + w, y0 + dd - cd[0]];
      if (dd <= cd[2]) return [x0 + w - (dd - cd[1]), y0 + h];
      if (dd <= cd[3]) return [x0, y0 + h - (dd - cd[2])];
      return [x0 + (dd - cd[3]), y0];
    };
    Object.assign(this, { W, Hh, x0, y0, w, h, P, cd, pt });
  },
  pathPts(d1, d2) {
    const { P, cd, pt } = this; if (d2 < d1) d2 += P;
    const pts = [pt(d1)];
    const cs = []; cd.forEach(c => { cs.push(c, c + P); });
    cs.filter(c => c > d1 && c < d2).sort((a, b) => a - b).forEach(c => pts.push(pt(c)));
    pts.push(pt(d2)); return pts;
  },
  resize() {
    if (!this.map.clientWidth) return;
    this.geom();
    const { W, Hh, x0, y0, w, h, P, pt } = this;
    this.svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`); this.svg.setAttribute('width', W); this.svg.setAttribute('height', Hh);
    let s = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="#2a2a2a" stroke-width="3"/>`;
    s += `<polyline class="h-prog" fill="none" stroke="#FF4D00" stroke-width="5" points=""/>`;
    for (let i = 0; i < 12; i++) {
      const [x, y] = pt(P * i / 12); const n = i === 0 ? 12 : i;
      s += `<g class="h-st" data-i="${i}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><rect x="-15" y="-15" width="30" height="30" fill="#000" stroke="#fff" stroke-width="2"/><text y="5.5" text-anchor="middle" font-size="16" font-weight="700" fill="#fff" font-family="Helvetica Neue,Helvetica,Arial,sans-serif">${n}</text></g>`;
    }
    s += `<g class="h-pin"><rect class="h-halo" x="-17" y="-17" width="34" height="34" fill="none" stroke="#FF4D00" stroke-width="2" transform="rotate(45)"/><rect x="-10" y="-10" width="20" height="20" fill="#FF4D00" transform="rotate(45)"/><rect x="-3.5" y="-3.5" width="7" height="7" fill="#000" transform="rotate(45)"/></g>`;
    this.svg.innerHTML = s;
    this.prog = $('.h-prog', this.svg); this.pin = $('.h-pin', this.svg); this.halo = $('.h-halo', this.svg);
    this.sts = [...this.svg.querySelectorAll('.h-st')]; this.lastH = -1;
  },
  frame(d) {
    if (!this.sts) { this.resize(); if (!this.sts) return; }
    const H = d.getHours() % 12, M = d.getMinutes(), S = d.getSeconds() + d.getMilliseconds() / 1000;
    const u = (H + (M + S / 60) / 60) / 12, dd = u * this.P;
    const [px, py] = this.pt(dd);
    this.pin.setAttribute('transform', `translate(${px.toFixed(1)},${py.toFixed(1)})`);
    this.halo.setAttribute('opacity', (0.35 + 0.65 * Math.abs(Math.sin(S * Math.PI))).toFixed(2));
    this.prog.setAttribute('points', this.pathPts(this.P * H / 12, dd).map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '));
    if (this.lastH !== H) {
      this.lastH = H;
      this.sts.forEach((g, i) => { const on = i === H; $('rect', g).setAttribute('fill', on ? '#fff' : '#000'); $('text', g).setAttribute('fill', on ? '#000' : '#fff'); });
    }
    const t = hm(d); if (this.lastT !== t) {
      this.t.textContent = this.lastT = t;
      const next = H === 11 ? 12 : H + 1 || 12, left = 60 - M;
      this.nx.textContent = `next stop ${next} in ${left} min`;
    }
  }
};

/* ======================================================================
   08  IS IT TIME
   It only ever answers the question. Not yet, until the hour. Then: Yes.
   ====================================================================== */
const isit = {
  id: 'isit', series: 2, title: 'Is it time', desc: 'Not yet. Not yet. Not yet. Yes.',
  preview(d) { return `Is it time?\n${isitAns(d).a}`; },
  mount(root) {
    root.className = 'clk isit';
    root.innerHTML = `<div class="i-q">Is it time?</div><div class="i-box"><div class="i-a"></div></div>
      <div class="i-foot"><div class="i-eta"></div><div class="i-now"></div></div><div class="i-bar"><i></i></div>
      <p class="caption"><b>Is it time?</b> The only clock that just answers the question. Not yet, until the top of the hour. Then, for one minute: Yes.</p>`;
    this.box = $('.i-box', root); this.a = $('.i-a', root); this.eta = $('.i-eta', root); this.now = $('.i-now', root); this.bar = $('.i-bar i', root);
  },
  resize() { this.ans = null; this.frame(new Date()); },
  frame(d) {
    const r = isitAns(d);
    if (this.ans !== r.a) { this.ans = r.a; this.a.textContent = r.a; this.a.className = 'i-a' + (r.yes ? ' yes' : ''); fitBox(this.box, this.a, 420); }
    const t = hms(d);
    if (this.lastT !== t) {
      this.lastT = t; this.now.textContent = t;
      const m = Math.floor(r.rem / 60), s = r.rem % 60, nh = (d.getHours() + 1) % 24;
      this.eta.textContent = r.yes ? `${hm(d).slice(0, 2)}:00, right now` : `${p2(nh)}:00 in ${p2(m)}:${p2(s)}`;
    }
    this.bar.style.width = (((d.getMinutes() * 60 + d.getSeconds()) + d.getMilliseconds() / 1000) / 36).toFixed(2) + '%';
  }
};
function isitAns(d) {
  const sec = d.getMinutes() * 60 + d.getSeconds(), rem = 3600 - sec;
  if (d.getMinutes() === 0) return { a: 'Yes.', yes: true, rem: 0 };
  return { a: rem > 600 ? 'Not yet.' : rem > 60 ? 'Soon.' : 'Almost.', yes: false, rem: rem % 3600 };
}

/* ======================================================================
   09  TIME IS ALL WE HAVE
   Not the time: what is left of today. Counts down to midnight.
   The marker on the bar is the real time now.
   ====================================================================== */
const left = {
  id: 'left', series: 2, title: 'Time is all we have', desc: 'What is left of today, to the second.',
  preview(d) { return `${leftStr(d)}\nleft today`; },
  mount(root) {
    root.className = 'clk lft';
    let cells = ''; for (let i = 0; i < 24; i++) cells += '<i></i>';
    root.innerHTML = `<div class="l-top"><span>Time is all we have.</span><span class="l-pct"></span></div>
      <div class="l-box"><div class="l-big"><span class="l-hm"></span><span class="l-s"></span></div><div class="l-lab">left today</div></div>
      <div class="l-bar"><div class="l-mark"><span></span></div><div class="l-cells">${cells}</div><div class="l-ax"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div></div>
      <p class="caption"><b>Time is all we have.</b> Not what time it is, but how much of today is left. The bar is the day, midnight to midnight, and the marker is now.</p>`;
    this.box = $('.l-box', root); this.big = $('.l-big', root); this.hmE = $('.l-hm', root); this.sE = $('.l-s', root); this.pct = $('.l-pct', root);
    this.cells = [...root.querySelectorAll('.l-cells i')]; this.mark = $('.l-mark', root); this.markT = $('span', this.mark);
    this.lastH = -1; this.fitted = false;
  },
  resize() { this.fitted = false; },
  frame(d) {
    const day0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()), day1 = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    const total = day1 - day0, gone = d - day0, remMs = day1 - d, f = gone / total;
    const rs = Math.floor(remMs / 1000), H = Math.floor(rs / 3600), M = Math.floor(rs % 3600 / 60), S = rs % 60;
    const a = `${p2(H)}:${p2(M)}:`, b = p2(S);
    if (this.lastB !== b) this.sE.textContent = this.lastB = b;
    if (this.lastA !== a) this.hmE.textContent = this.lastA = a;
    if (!this.fitted) { fitBox(this.box, this.big, 400); this.fitted = true; }
    this.pct.textContent = (100 * (1 - f)).toFixed(2) + ' % left';
    const k = f * 24;
    this.cells.forEach((c, i) => { const e = Math.min(1, Math.max(0, k - i)); const key = e.toFixed(3); if (c._k !== key) { c._k = key; c.style.background = e <= 0 ? '#fff' : e >= 1 ? '#262626' : `linear-gradient(to right,#262626 ${(e * 100).toFixed(1)}%,#fff ${(e * 100).toFixed(1)}%)`; } });
    this.mark.style.left = (f * 100).toFixed(3) + '%';
    const t = hms(d); if (this.lastT !== t) { this.markT.textContent = 'now ' + t; this.lastT = t; }
    this.markT.style.transform = f < .18 ? 'translateX(0)' : f > .82 ? 'translateX(-100%)' : 'translateX(-50%)';
  }
};
function leftStr(d) {
  const nx = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), rs = Math.floor((nx - d) / 1000);
  return `${p2(Math.floor(rs / 3600))}:${p2(Math.floor(rs % 3600 / 60))}:${p2(rs % 60)}`;
}

/* ======================================================================
   10  TIME TO WAIT
   A waiting-room board. The counter is the hour, the ticket being served is the minute.
   ====================================================================== */
const wait = {
  id: 'wait', series: 2, title: 'Time to wait', desc: 'Now serving: the minute. Counter: the hour.',
  preview(d) { return `COUNTER ${p2(d.getHours())}\nNOW SERVING ${p2(d.getMinutes())}`; },
  mount(root) {
    root.className = 'clk wt';
    root.innerHTML = `<div class="w-head"><span>Now serving</span><span class="w-clk"></span></div>
      <div class="w-main"><div class="w-ticket"><div class="w-k">Ticket</div><div class="w-n w-tn"></div></div>
      <div class="w-counter"><div class="w-k">Counter</div><div class="w-n w-cn"></div></div></div>
      <div class="w-next"><div class="w-k">Next</div><div class="w-q"></div></div>
      <div class="w-wait"><span class="w-ws"></span><div class="w-wb"><i></i></div></div>
      <p class="caption"><b>Time to wait.</b> A waiting-room board. The counter is the hour and the ticket now being served is the minute. Your wait for the next one is the seconds.</p>`;
    this.tn = $('.w-tn', root); this.cn = $('.w-cn', root); this.q = $('.w-q', root); this.ws = $('.w-ws', root); this.wb = $('.w-wb i', root); this.clk = $('.w-clk', root);
    this.root = root;
  },
  frame(d) {
    const M = d.getMinutes(), H = d.getHours(), S = d.getSeconds() + d.getMilliseconds() / 1000;
    const key = H + ':' + M;
    if (this.key !== key) {
      this.key = key; flash(this.tn, p2(M)); flash(this.cn, p2(H));
      this.q.innerHTML = [1, 2, 3, 4].map(i => `<span>${p2((M + i) % 60)}</span>`).join('');
      this.clk.textContent = `${p2(H)}:${p2(M)}`;
    }
    const s = Math.floor(S); if (this.lastS !== s) { this.lastS = s; this.ws.textContent = `waiting ${p2(s)} s`; }
    this.wb.style.width = (S / 60 * 100).toFixed(2) + '%';
  }
};

/* ======================================================================
   SERIES 03
   ====================================================================== */

/* ======================================================================
   11  TIME IS MONEY
   A running meter showing time as units being spent from the daily allowance.
   Each second is a unit ticking away. Conceptual, not real currency.
   ====================================================================== */
const money = {
  id: 'money', series: 3, title: 'Time is money', desc: 'The daily allowance, running down.',
  preview(d) { const s = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); return `SPENT\n${s.toLocaleString()}`; },
  mount(root) {
    root.className = 'clk mny';
    root.innerHTML = `<div class="m-head"><span class="m-date"></span><span class="m-clk"></span></div>
      <div class="m-main">
        <div class="m-meter"><div class="m-lab">UNITS SPENT</div><div class="m-val m-spent"></div></div>
        <div class="m-meter m-rem"><div class="m-lab">REMAINING</div><div class="m-val m-left"></div></div>
      </div>
      <div class="m-bar"><i></i></div>
      <div class="m-foot">
        <div class="m-line"><span>Daily allowance</span><span class="m-tot">86,400</span></div>
        <div class="m-line"><span>Rate</span><span>1 unit / second</span></div>
      </div>
      <p class="caption"><b>Time is money.</b> You start each day with 86,400 units. One ticks away every second, no refunds, no overdraft. This meter tracks what you've spent and what you have left.</p>`;
    this.date = $('.m-date', root); this.clk = $('.m-clk', root);
    this.spent = $('.m-spent', root); this.leftEl = $('.m-left', root); this.bar = $('.m-bar i', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const total = 86400;
    const gone = d.getHours() * 3600 + d.getMinutes() * 60 + sec;
    const rem = total - gone;
    this.spent.textContent = gone.toLocaleString();
    this.leftEl.textContent = rem.toLocaleString();
    this.bar.style.width = (gone / total * 100).toFixed(3) + '%';
    this.clk.textContent = hms(d);
    const ds = `${DAYS[d.getDay()].slice(0, 3).toUpperCase()} ${p2(d.getDate())} ${MONTHS[d.getMonth()].slice(0, 3).toUpperCase()}`;
    if (this.lastD !== ds) { this.date.textContent = this.lastD = ds; }
  }
};

/* ======================================================================
   12  DO YOU HAVE THE TIME
   A conversational interface. Someone keeps asking, you keep answering.
   ====================================================================== */
const ASKS = [
  'Do you have the time?',
  'What time is it?',
  'Got the time?',
  'Know what time it is?',
  'Excuse me, the time?',
  "What's the time?",
  'Time?',
  'Can you tell me the time?',
  'Hey, what time you got?'
];
const doyou = {
  id: 'doyou', series: 3, title: 'Do you have the time', desc: 'Someone keeps asking. You keep answering.',
  preview(d) { return `Q: Time?\nA: ${hms(d)}`; },
  mount(root) {
    root.className = 'clk doy';
    root.innerHTML = `<div class="d-chat"></div>
      <p class="caption"><b>Do you have the time?</b> A stranger asks. You answer. They ask again. Every minute, a new question. Every second, the same answer: now.</p>`;
    this.chat = $('.d-chat', root);
    this.lines = [];
    this.askIdx = 0;
    this.lastMin = -1;
    this.lastSec = -1;
  },
  resize() {
    this.chat.innerHTML = '';
    this.lines = [];
    this.lastMin = -1;
    this.lastSec = -1;
  },
  frame(d) {
    const M = d.getMinutes(), sec = d.getSeconds();
    if (M !== this.lastMin) {
      this.lastMin = M;
      this.askIdx = (this.askIdx + 1) % ASKS.length;
      const q = h('div', 'd-q', ASKS[this.askIdx]);
      this.chat.appendChild(q);
      this.lines.push(q);
      const a = h('div', 'd-a', '');
      this.chat.appendChild(a);
      this.ansEl = a;
      this.lines.push(a);
      while (this.lines.length > 10) { this.lines.shift().remove(); }
      this.chat.scrollTop = this.chat.scrollHeight;
    }
    if (sec !== this.lastSec && this.ansEl) {
      this.lastSec = sec;
      this.ansEl.textContent = hms(d);
      this.chat.scrollTop = this.chat.scrollHeight;
    }
  }
};

/* ======================================================================
   13  TIME MACHINE
   A sci-fi control panel. Present time as coordinates, velocity at 1.00x.
   ====================================================================== */
const machine = {
  id: 'machine', series: 3, title: 'Time Machine', desc: 'Present coordinates. Velocity: 1.00×.',
  preview(d) { return `PRESENT\n${hms(d)}`; },
  mount(root) {
    root.className = 'clk tm';
    root.innerHTML = `<div class="tm-panel">
      <div class="tm-head">TIME MACHINE</div>
      <div class="tm-row">
        <div class="tm-cell"><div class="tm-k">DATE COORDINATE</div><div class="tm-v tm-date"></div></div>
        <div class="tm-cell"><div class="tm-k">TIME COORDINATE</div><div class="tm-v tm-time"></div></div>
      </div>
      <div class="tm-row">
        <div class="tm-cell tm-vel-cell">
          <div class="tm-k">VELOCITY</div>
          <div class="tm-dial">
            <svg viewBox="-50 -50 100 100"><circle r="46" fill="none" stroke="#333" stroke-width="2"/><path class="tm-arc" fill="none" stroke="#FF4D00" stroke-width="4" stroke-linecap="round"/><line class="tm-needle" x1="0" y1="0" x2="0" y2="-38" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle r="5" fill="#fff"/></svg>
            <div class="tm-vv">1.00×</div>
          </div>
        </div>
        <div class="tm-cell"><div class="tm-k">STATUS</div><div class="tm-status"><i class="tm-led"></i>PRESENT</div></div>
      </div>
      <div class="tm-row tm-dest"><div class="tm-cell"><div class="tm-k">DESTINATION</div><div class="tm-v dim">—</div></div></div>
    </div>
    <p class="caption"><b>Time Machine.</b> Control panel for a machine that only goes one direction, at one speed. Destination: always now. Velocity: always 1×. You are a passenger.</p>`;
    this.dateEl = $('.tm-date', root); this.timeEl = $('.tm-time', root);
    this.needle = $('.tm-needle', root); this.arc = $('.tm-arc', root); this.led = $('.tm-led', root);
    this.lastT = '';
  },
  frame(d) {
    const t = hms(d);
    if (this.lastT === t) return;
    this.lastT = t;
    this.timeEl.textContent = t;
    const ds = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
    if (this.lastD !== ds) { this.dateEl.textContent = this.lastD = ds; }
    const s = d.getSeconds();
    const angle = -135 + (s / 60) * 270;
    this.needle.setAttribute('transform', `rotate(${angle.toFixed(1)})`);
    const r = 38, startA = -135 * Math.PI / 180, endA = angle * Math.PI / 180;
    const x1 = r * Math.cos(startA), y1 = r * Math.sin(startA);
    const x2 = r * Math.cos(endA), y2 = r * Math.sin(endA);
    const large = (angle + 135) > 180 ? 1 : 0;
    this.arc.setAttribute('d', `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`);
    this.led.style.opacity = (0.4 + 0.6 * Math.abs(Math.sin(s * Math.PI))).toFixed(2);
  }
};

/* ======================================================================
   14  TIME IN A BOX
   A shipping manifest. Dimensions = hours × minutes × seconds.
   ====================================================================== */
const inbox = {
  id: 'inbox', series: 3, title: 'Time in a box', desc: 'Dimensions: hours × minutes × seconds.',
  preview(d) { return `${p2(d.getHours())}×${p2(d.getMinutes())}×${p2(d.getSeconds())}\nFRAGILE`; },
  mount(root) {
    root.className = 'clk box';
    root.innerHTML = `<div class="b-label">
      <div class="b-head"><span class="b-co">TIME.</span><span class="b-ship">SHIPPING MANIFEST</span></div>
      <div class="b-body">
        <div class="b-sec b-dims">
          <div class="b-k">DIMENSIONS</div>
          <div class="b-dim"><span class="b-h"></span> <span class="dim">H</span> × <span class="b-m"></span> <span class="dim">M</span> × <span class="b-s"></span> <span class="dim">S</span></div>
        </div>
        <div class="b-row">
          <div class="b-sec"><div class="b-k">CONTENTS</div><div class="b-cv">THE PRESENT MOMENT</div></div>
          <div class="b-sec"><div class="b-k">WEIGHT</div><div class="b-cv b-wt"></div></div>
        </div>
        <div class="b-row">
          <div class="b-sec"><div class="b-k">ORIGIN</div><div class="b-cv">00:00:00</div></div>
          <div class="b-sec"><div class="b-k">DESTINATION</div><div class="b-cv">23:59:59</div></div>
        </div>
        <div class="b-frag"><span>⚠</span> FRAGILE — HANDLE WITH CARE</div>
      </div>
      <div class="b-bar"></div>
    </div>
    <p class="caption"><b>Time in a box.</b> The present moment, packaged for delivery. Dimensions shift every second. Contents: irreplaceable. Handle with care.</p>`;
    this.hEl = $('.b-h', root); this.mEl = $('.b-m', root); this.sEl = $('.b-s', root);
    this.wt = $('.b-wt', root); this.bar = $('.b-bar', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const H = d.getHours(), M = d.getMinutes();
    flash(this.hEl, p2(H)); flash(this.mEl, p2(M)); flash(this.sEl, p2(sec));
    const vol = (H || 24) * (M || 60) * (sec || 60);
    this.wt.textContent = vol.toLocaleString() + ' units';
    const pct = ((H * 3600 + M * 60 + sec) / 864).toFixed(1);
    this.bar.style.background = `repeating-linear-gradient(90deg,#fff 0 ${pct}%,#333 ${pct}% 100%)`;
  }
};

/* ======================================================================
   15  ON TIME
   A status board: are you on time for life's daily events?
   ====================================================================== */
const EVENTS = [
  { name: 'Wake up', h: 7, m: 0 },
  { name: 'Morning coffee', h: 8, m: 0 },
  { name: 'Lunch', h: 12, m: 30 },
  { name: 'Afternoon break', h: 15, m: 0 },
  { name: 'Dinner', h: 19, m: 0 },
  { name: 'Wind down', h: 22, m: 0 },
  { name: 'Sleep', h: 23, m: 30 }
];
const ontime = {
  id: 'ontime', series: 3, title: 'On time', desc: 'Are you on time for life?',
  preview(d) {
    const now = d.getHours() * 60 + d.getMinutes();
    const next = EVENTS.find(e => e.h * 60 + e.m > now) || EVENTS[0];
    return `${next.name}\n${ontimeSt(d, next).status}`;
  },
  mount(root) {
    root.className = 'clk ont';
    root.innerHTML = `<div class="o-head"><span>Schedule</span><span class="o-clk"></span></div>
      <div class="o-list"></div>
      <p class="caption"><b>On time.</b> Life runs on a schedule nobody gave you. This board tracks whether you're keeping up. The events are made up, but the seconds are real.</p>`;
    this.list = $('.o-list', root); this.clk = $('.o-clk', root);
    this.rows = [];
    EVENTS.forEach(ev => {
      const row = h('div', 'o-row');
      row.innerHTML = `<span class="o-name">${ev.name}</span><span class="o-time">${p2(ev.h)}:${p2(ev.m)}</span><span class="o-st"></span>`;
      this.list.appendChild(row);
      this.rows.push({ el: row, stEl: $('span.o-st', row), ev });
    });
    this.lastMin = -1;
  },
  frame(d) {
    const t = hms(d);
    if (this.lastT !== t) { this.clk.textContent = this.lastT = t; }
    const M = d.getMinutes();
    if (M === this.lastMin) return;
    this.lastMin = M;
    this.rows.forEach(r => {
      const st = ontimeSt(d, r.ev);
      r.stEl.textContent = st.status;
      r.stEl.className = 'o-st ' + st.cls;
      r.el.className = 'o-row' + (st.active ? ' active' : '');
    });
  }
};
function ontimeSt(d, ev) {
  const nowMin = d.getHours() * 60 + d.getMinutes();
  const evMin = ev.h * 60 + ev.m;
  const diff = evMin - nowMin;
  if (diff > 60) return { status: `in ${Math.floor(diff / 60)}h ${diff % 60}m`, cls: 'dim', active: false };
  if (diff > 0) return { status: `in ${diff} min`, cls: 'soon', active: true };
  if (diff === 0) return { status: 'NOW', cls: 'now', active: true };
  if (diff > -30) return { status: `${-diff} min ago`, cls: 'past', active: false };
  return { status: 'done', cls: 'dim', active: false };
}

/* ======================================================================
   SERIES 04
   ====================================================================== */

/* ======================================================================
   16  TIME O RAMA
   Panoramic/cinerama-style widescreen: time as a sweeping title card.
   The viewport is letterboxed to ultra-wide, with the time as a dramatic title.
   ====================================================================== */
const orama = {
  id: 'orama', series: 4, title: 'Time o rama', desc: 'The time, in glorious widescreen.',
  preview(d) { return `${hm(d)}\n◀─────▶`; },
  mount(root) {
    root.className = 'clk ora';
    root.innerHTML = `<div class="o-screen">
      <div class="o-band o-top"></div>
      <div class="o-stage">
        <div class="o-pres">TIME PRESENTS</div>
        <div class="o-time"><span class="o-h"></span><span class="o-sep">:</span><span class="o-m"></span><span class="o-sep o-sep2">:</span><span class="o-s"></span></div>
        <div class="o-sub"><span class="o-day"></span><span class="o-zone"></span></div>
      </div>
      <div class="o-band o-bot"></div>
    </div>
    <p class="caption"><b>Time o rama.</b> The time presented in glorious widescreen. No borders, no limits—just the sweeping drama of now, letterboxed for the ages.</p>`;
    this.hEl = $('.o-h', root); this.mEl = $('.o-m', root); this.sEl = $('.o-s', root);
    this.dayEl = $('.o-day', root); this.zoneEl = $('.o-zone', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    flash(this.hEl, p2(d.getHours())); flash(this.mEl, p2(d.getMinutes())); flash(this.sEl, p2(sec));
    const day = `${DAYS[d.getDay()].toUpperCase()} · ${MONTHS[d.getMonth()].toUpperCase()} ${d.getDate()}, ${d.getFullYear()}`;
    if (this.lastDay !== day) { this.dayEl.textContent = this.lastDay = day; }
    const zone = 'UTC' + tzOffset(d);
    if (this.lastZone !== zone) { this.zoneEl.textContent = this.lastZone = zone; }
  }
};

/* ======================================================================
   17  TIME IN A HALF
   Everything halved: 12h/2, minute halves, etc.
   Shows time as fractions that resolve to the exact time.
   ====================================================================== */
function halfExpr(val, max, unit) {
  if (val === 0) return { expr: '0', val: 0 };
  let cur = max, num = 0, denom = 1;
  while (cur > val) { cur /= 2; denom *= 2; }
  num = Math.floor(val / cur);
  const shown = num * cur;
  const rem = val - shown;
  if (num === 1 && denom === 1) return { expr: `${max}${unit}`, val: shown, rem };
  if (num === 1) return { expr: `${max}${unit}÷${denom}`, val: shown, rem };
  return { expr: `${num}×(${max}${unit}÷${denom})`, val: shown, rem };
}
const half = {
  id: 'half', series: 4, title: 'Time in a half', desc: 'Halved, halved again, then halved once more.',
  preview(d) { return `${p2(d.getHours())}:${p2(d.getMinutes())}\n÷2÷2÷2`; },
  mount(root) {
    root.className = 'clk hlf';
    root.innerHTML = `<div class="hf-main">
      <div class="hf-row"><span class="hf-k">HOURS</span><span class="hf-ex hf-h"></span><span class="hf-eq">=</span><span class="hf-v hf-hv"></span></div>
      <div class="hf-row"><span class="hf-k">MINUTES</span><span class="hf-ex hf-m"></span><span class="hf-eq">=</span><span class="hf-v hf-mv"></span></div>
      <div class="hf-row"><span class="hf-k">SECONDS</span><span class="hf-ex hf-s"></span><span class="hf-eq">=</span><span class="hf-v hf-sv"></span></div>
      <div class="hf-sum"><span class="hf-time"></span></div>
    </div>
    <p class="caption"><b>Time in a half.</b> The day split in half, those halves halved again, over and over. The fractions still add up to now, exactly.</p>`;
    this.hEx = $('.hf-h', root); this.hV = $('.hf-hv', root);
    this.mEx = $('.hf-m', root); this.mV = $('.hf-mv', root);
    this.sEx = $('.hf-s', root); this.sV = $('.hf-sv', root);
    this.time = $('.hf-time', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const H = d.getHours(), M = d.getMinutes(), S = sec;
    const hh = halfExpr(H, 24, 'h');
    const mm = halfExpr(M, 60, 'm');
    const ss = halfExpr(S, 60, 's');
    this.hEx.textContent = hh.expr; this.hV.textContent = p2(hh.val);
    this.mEx.textContent = mm.expr; this.mV.textContent = p2(mm.val);
    this.sEx.textContent = ss.expr; this.sV.textContent = p2(ss.val);
    this.time.textContent = hms(d);
  }
};

/* ======================================================================
   18  TIME HALF BAKED
   An oven/baking timer metaphor: hour/minute/second as bake progress.
   Shows doneness states that map to the actual time.
   ====================================================================== */
const DONENESS = [
  { pct: 0, state: 'RAW', color: '#6b6b6b' },
  { pct: 15, state: 'WARMING', color: '#8b7355' },
  { pct: 30, state: 'RISING', color: '#a08060' },
  { pct: 50, state: 'BROWNING', color: '#c4956a' },
  { pct: 70, state: 'CRISPING', color: '#d4a574' },
  { pct: 85, state: 'GOLDEN', color: '#e8b923' },
  { pct: 95, state: 'DONE', color: '#FF4D00' },
  { pct: 100, state: 'PERFECT', color: '#FF4D00' }
];
function getDoneness(pct) {
  for (let i = DONENESS.length - 1; i >= 0; i--) {
    if (pct >= DONENESS[i].pct) return DONENESS[i];
  }
  return DONENESS[0];
}
const baked = {
  id: 'baked', series: 4, title: 'Time half baked', desc: 'The day in the oven. How done is now?',
  preview(d) {
    const pct = msOfDay(d) / 864e5 * 100;
    return `${getDoneness(pct).state}\n${pct.toFixed(0)}%`;
  },
  mount(root) {
    root.className = 'clk bkd';
    root.innerHTML = `<div class="bk-oven">
      <div class="bk-head"><span class="bk-title">OVEN</span><span class="bk-clk"></span></div>
      <div class="bk-window">
        <div class="bk-glow"></div>
        <div class="bk-item">TODAY</div>
        <div class="bk-state"></div>
      </div>
      <div class="bk-panel">
        <div class="bk-dial"><div class="bk-k">TEMP</div><div class="bk-dv">24h</div></div>
        <div class="bk-meter">
          <div class="bk-k">PROGRESS</div>
          <div class="bk-bar"><i></i></div>
          <div class="bk-pct"></div>
        </div>
        <div class="bk-timer"><div class="bk-k">TIME</div><div class="bk-tv"></div></div>
      </div>
    </div>
    <p class="caption"><b>Time half baked.</b> The day is in the oven, baking from midnight to midnight. This is how done it is now. No timer—just doneness.</p>`;
    this.clk = $('.bk-clk', root); this.state = $('.bk-state', root);
    this.bar = $('.bk-bar i', root); this.pct = $('.bk-pct', root);
    this.tv = $('.bk-tv', root); this.glow = $('.bk-glow', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const ms = msOfDay(d), total = 864e5;
    const pct = ms / total * 100;
    const done = getDoneness(pct);
    this.clk.textContent = hms(d);
    this.state.textContent = done.state;
    this.state.style.color = done.color;
    this.bar.style.width = pct.toFixed(2) + '%';
    this.bar.style.background = done.color;
    this.pct.textContent = pct.toFixed(1) + '%';
    const left = Math.floor((total - ms) / 1000);
    const lh = Math.floor(left / 3600), lm = Math.floor(left % 3600 / 60), ls = left % 60;
    this.tv.textContent = `${p2(lh)}:${p2(lm)}:${p2(ls)} left`;
    this.glow.style.opacity = (0.3 + pct / 100 * 0.7).toFixed(2);
  }
};

/* ======================================================================
   19  TIME SURPRISE
   Mostly calm, with a different surprise reveal of the time each minute.
   The reveal type is deterministic from the minute for testability.
   ====================================================================== */
const SURPRISES = [
  { type: 'flip', label: 'FLIP' },
  { type: 'zoom', label: 'ZOOM' },
  { type: 'slide', label: 'SLIDE' },
  { type: 'fade', label: 'FADE' },
  { type: 'bounce', label: 'BOUNCE' },
  { type: 'spin', label: 'SPIN' }
];
const surprise = {
  id: 'surprise', series: 4, title: 'Time surprise', desc: 'Calm, then a reveal. A new one every minute.',
  preview(d) {
    const idx = d.getMinutes() % SURPRISES.length;
    return `${hm(d)}\n${SURPRISES[idx].label}`;
  },
  mount(root) {
    root.className = 'clk sur';
    root.innerHTML = `<div class="su-stage">
      <div class="su-calm"><span class="su-dot"></span></div>
      <div class="su-reveal">
        <div class="su-time"></div>
        <div class="su-type"></div>
      </div>
    </div>
    <div class="su-foot"><span class="su-next"></span><span class="su-sec"></span></div>
    <p class="caption"><b>Time surprise.</b> Most of the time: calm. Then at the top of each minute, a reveal. The style changes every time, but it's always the truth.</p>`;
    this.calm = $('.su-calm', root); this.reveal = $('.su-reveal', root);
    this.time = $('.su-time', root); this.type = $('.su-type', root);
    this.dot = $('.su-dot', root); this.next = $('.su-next', root);
    this.secEl = $('.su-sec', root); this.root = root;
    this.lastMin = -1; this.lastS = -1;
  },
  frame(d) {
    const M = d.getMinutes(), S = d.getSeconds();
    const inReveal = S < 5;
    const idx = M % SURPRISES.length;
    const sur = SURPRISES[idx];
    if (M !== this.lastMin) {
      this.lastMin = M;
      this.time.textContent = hm(d);
      this.type.textContent = sur.label;
      this.root.dataset.sur = sur.type;
    }
    this.calm.style.display = inReveal ? 'none' : 'flex';
    this.reveal.style.display = inReveal ? 'flex' : 'none';
    if (inReveal) {
      this.reveal.className = 'su-reveal su-' + sur.type + ' su-active';
    } else {
      this.reveal.className = 'su-reveal';
    }
    if (S !== this.lastS) {
      this.lastS = S;
      this.dot.style.opacity = (0.3 + 0.7 * Math.abs(Math.sin(S * Math.PI / 2))).toFixed(2);
      const toNext = 60 - S;
      this.next.textContent = `next in ${toNext}s`;
      this.secEl.textContent = hms(d);
    }
  }
};

/* ======================================================================
   20  TIME WELL SPENT
   A ledger/receipt of how today's hours have been "spent".
   Each passed hour is a line item on the receipt.
   ====================================================================== */
const spent = {
  id: 'spent', series: 4, title: 'Time well spent', desc: 'A receipt for today. Every hour, a line item.',
  preview(d) {
    const H = d.getHours();
    return `${H}h spent\n${24 - H}h left`;
  },
  mount(root) {
    root.className = 'clk spt';
    root.innerHTML = `<div class="sp-receipt">
      <div class="sp-head">
        <div class="sp-store">TIME WELL SPENT</div>
        <div class="sp-date"></div>
      </div>
      <div class="sp-line sp-line-dash"></div>
      <div class="sp-items"></div>
      <div class="sp-line sp-line-dash"></div>
      <div class="sp-totals">
        <div class="sp-row"><span>HOURS SPENT</span><span class="sp-spent"></span></div>
        <div class="sp-row"><span>HOURS LEFT</span><span class="sp-left"></span></div>
        <div class="sp-row sp-total"><span>DAY TOTAL</span><span>24</span></div>
      </div>
      <div class="sp-line sp-line-dash"></div>
      <div class="sp-now"><span>NOW</span><span class="sp-time"></span></div>
      <div class="sp-bar"></div>
    </div>
    <p class="caption"><b>Time well spent.</b> A running receipt for today. Each hour that passes is a line item. No refunds, no exchanges—just the tally of now.</p>`;
    this.dateEl = $('.sp-date', root); this.items = $('.sp-items', root);
    this.spentEl = $('.sp-spent', root); this.leftEl = $('.sp-left', root);
    this.timeEl = $('.sp-time', root); this.barEl = $('.sp-bar', root);
    this.lastH = -1; this.lastS = -1;
  },
  frame(d) {
    const H = d.getHours(), M = d.getMinutes(), S = d.getSeconds();
    if (H !== this.lastH) {
      this.lastH = H;
      const ds = `${DAYS[d.getDay()].toUpperCase()} ${p2(d.getDate())} ${MONTHS[d.getMonth()].toUpperCase().slice(0,3)} ${d.getFullYear()}`;
      this.dateEl.textContent = ds;
      let items = '';
      for (let i = 0; i < H; i++) {
        items += `<div class="sp-row"><span>Hour ${p2(i)}-${p2(i+1)}</span><span>1</span></div>`;
      }
      if (H < 24) {
        items += `<div class="sp-row sp-current"><span>Hour ${p2(H)}-${p2(H+1)}</span><span class="sp-prog"></span></div>`;
      }
      this.items.innerHTML = items;
      this.prog = $('.sp-prog', this.items);
      this.spentEl.textContent = H;
      this.leftEl.textContent = 24 - H - 1;
    }
    if (S !== this.lastS) {
      this.lastS = S;
      this.timeEl.textContent = hms(d);
      const hourPct = ((M * 60 + S) / 3600 * 100).toFixed(0);
      if (this.prog) this.prog.textContent = hourPct + '%';
      const dayPct = ((H * 3600 + M * 60 + S) / 86400 * 100).toFixed(2);
      this.barEl.style.background = `linear-gradient(to right, #fff ${dayPct}%, #333 ${dayPct}%)`;
    }
  }
};

/* ======================================================================
   SERIES 05
   ====================================================================== */

/* ======================================================================
   21  TIME TOUPEE
   Time worn as a hairpiece: a bald head whose "hair" is the time.
   Deadpan, conceptual. The digits sit awkwardly on top of the head.
   ====================================================================== */
const toupee = {
  id: 'toupee', series: 5, title: 'Time toupee', desc: 'Time worn as a hairpiece. Fits awkwardly.',
  preview(d) { return `${hms(d)}\n◠ bald`; },
  mount(root) {
    root.className = 'clk tpe';
    root.innerHTML = `<div class="tp-stage">
      <div class="tp-head">
        <div class="tp-hair"><span class="tp-h"></span><span class="tp-sep">:</span><span class="tp-m"></span><span class="tp-sep">:</span><span class="tp-s"></span></div>
        <svg class="tp-face" viewBox="0 0 200 220">
          <ellipse cx="100" cy="110" rx="85" ry="100" fill="#1a1a1a" stroke="#333" stroke-width="2"/>
          <ellipse cx="65" cy="95" rx="8" ry="4" fill="#333"/>
          <ellipse cx="135" cy="95" rx="8" ry="4" fill="#333"/>
          <ellipse cx="100" cy="130" rx="6" ry="4" fill="#333"/>
          <path d="M70 165 Q100 180 130 165" fill="none" stroke="#333" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </div>
    </div>
    <div class="tp-label">TOUPEE</div>
    <p class="caption"><b>Time toupee.</b> A bald head. The time is the hair. It doesn't quite fit. It never does.</p>`;
    this.hEl = $('.tp-h', root); this.mEl = $('.tp-m', root); this.sEl = $('.tp-s', root);
    this.hair = $('.tp-hair', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    flash(this.hEl, p2(d.getHours())); flash(this.mEl, p2(d.getMinutes())); flash(this.sEl, p2(sec));
    const tilt = Math.sin(sec * 0.3) * 3;
    this.hair.style.transform = `rotate(${tilt.toFixed(1)}deg)`;
  }
};

/* ======================================================================
   22  TIME IS PRECIOUS
   A jewel/auction display. Hours as carats, minutes as appraisal value,
   seconds as sparkle/brilliance rating.
   ====================================================================== */
const precious = {
  id: 'precious', series: 5, title: 'Time is precious', desc: 'Hours as carats. Minutes as appraisal. Seconds sparkle.',
  preview(d) { return `${d.getHours()} CARAT\nLOT ${p2(d.getMinutes())}`; },
  mount(root) {
    root.className = 'clk prc';
    root.innerHTML = `<div class="pr-case">
      <div class="pr-head"><span class="pr-lot"></span><span class="pr-clk"></span></div>
      <div class="pr-gem">
        <div class="pr-jewel"><span class="pr-facet"></span></div>
      </div>
      <div class="pr-specs">
        <div class="pr-row"><span class="pr-k">CARAT</span><span class="pr-v pr-ct"></span></div>
        <div class="pr-row"><span class="pr-k">APPRAISAL</span><span class="pr-v pr-ap"></span></div>
        <div class="pr-row"><span class="pr-k">BRILLIANCE</span><span class="pr-v pr-br"></span></div>
        <div class="pr-row pr-est"><span class="pr-k">ESTIMATE</span><span class="pr-v pr-est-v"></span></div>
      </div>
      <div class="pr-bar"><i></i></div>
    </div>
    <p class="caption"><b>Time is precious.</b> This moment, authenticated and appraised. Hours are carats, minutes set the value, seconds add the sparkle. Handle with reverence.</p>`;
    this.lot = $('.pr-lot', root); this.clk = $('.pr-clk', root);
    this.ct = $('.pr-ct', root); this.ap = $('.pr-ap', root); this.br = $('.pr-br', root);
    this.est = $('.pr-est-v', root); this.bar = $('.pr-bar i', root);
    this.facet = $('.pr-facet', root); this.jewel = $('.pr-jewel', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const H = d.getHours(), M = d.getMinutes();
    this.lot.textContent = `LOT ${p2(H)}${p2(M)}`;
    this.clk.textContent = hms(d);
    this.ct.textContent = `${H || 24} ct`;
    this.ap.textContent = `${(M * 1000 + sec * 16).toLocaleString()} units`;
    const brill = ['FAINT', 'WEAK', 'FAIR', 'GOOD', 'VERY GOOD', 'EXCELLENT'][Math.floor(sec / 10)];
    this.br.textContent = brill;
    const total = H * 3600 + M * 60 + sec;
    this.est.textContent = total.toLocaleString();
    this.bar.style.width = (sec / 60 * 100).toFixed(2) + '%';
    const sparkle = 0.5 + 0.5 * Math.sin(sec * Math.PI / 5);
    this.facet.style.opacity = sparkle.toFixed(2);
    this.jewel.style.transform = `rotate(${(sec * 6).toFixed(0)}deg)`;
  }
};

/* ======================================================================
   23  TIME ON OUR HANDS
   Hands literally: two hands counting hours (fingers up to 12) and minutes.
   Shows exact digits alongside the gesture representation.
   ====================================================================== */
const FINGER_HOUR = ['✊','☝️','✌️','🤟','🖖','🖐️','🤙','🤘','🤞','👌','👍','👆','🙌'];
const FINGER_MIN_L = ['✊','☝️','✌️','🤟','🖖','🖐️'];
const FINGER_MIN_R = ['✊','☝️','✌️','🤟','🖖','🖐️'];
const hands = {
  id: 'hands', series: 5, title: 'Time on our hands', desc: 'Fingers count the hours. Literally.',
  preview(d) { const h12 = d.getHours() % 12 || 12; return `${FINGER_HOUR[h12]}\n${p2(d.getHours())}:${p2(d.getMinutes())}`; },
  mount(root) {
    root.className = 'clk hnd';
    root.innerHTML = `<div class="hn-main">
      <div class="hn-block">
        <div class="hn-k">HOURS</div>
        <div class="hn-hands hn-hr"></div>
        <div class="hn-dig hn-hd"></div>
      </div>
      <div class="hn-sep">:</div>
      <div class="hn-block">
        <div class="hn-k">MINUTES</div>
        <div class="hn-hands hn-mn"></div>
        <div class="hn-dig hn-md"></div>
      </div>
      <div class="hn-sep hn-sep2">:</div>
      <div class="hn-block hn-sec-block">
        <div class="hn-k">SECONDS</div>
        <div class="hn-dig hn-sd"></div>
      </div>
    </div>
    <div class="hn-time"></div>
    <p class="caption"><b>Time on our hands.</b> We always have it on our hands. Here it is: fingers counting hours, hands counting minutes. The time is in your hands.</p>`;
    this.hr = $('.hn-hr', root); this.hd = $('.hn-hd', root);
    this.mn = $('.hn-mn', root); this.md = $('.hn-md', root);
    this.sd = $('.hn-sd', root); this.time = $('.hn-time', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const H = d.getHours(), M = d.getMinutes();
    const h12 = H % 12 || 12;
    this.hr.textContent = FINGER_HOUR[h12];
    this.hd.textContent = p2(H);
    const tenM = Math.floor(M / 10), oneM = M % 10;
    const minHands = (FINGER_MIN_L[Math.min(tenM, 5)] || '🖐️') + (FINGER_MIN_R[Math.min(oneM, 5)] || '🖐️');
    this.mn.textContent = minHands;
    this.md.textContent = p2(M);
    this.sd.textContent = p2(sec);
    this.time.textContent = hms(d);
  }
};

/* ======================================================================
   24  TIME CRISIS
   An arcade/alert crisis console. Status escalates through the minute,
   resets at :00. Shows exact time prominently.
   ====================================================================== */
const CRISIS_LEVELS = [
  { pct: 0, level: 'ALL CLEAR', cls: 'clear' },
  { pct: 10, level: 'ADVISORY', cls: 'advisory' },
  { pct: 25, level: 'WATCH', cls: 'watch' },
  { pct: 50, level: 'WARNING', cls: 'warning' },
  { pct: 75, level: 'ALERT', cls: 'alert' },
  { pct: 90, level: 'CRITICAL', cls: 'critical' },
  { pct: 98, level: 'CRISIS', cls: 'crisis' }
];
function getCrisisLevel(sec) {
  const pct = (sec / 60) * 100;
  for (let i = CRISIS_LEVELS.length - 1; i >= 0; i--) {
    if (pct >= CRISIS_LEVELS[i].pct) return CRISIS_LEVELS[i];
  }
  return CRISIS_LEVELS[0];
}
const crisis = {
  id: 'crisis', series: 5, title: 'Time crisis', desc: 'Calm at :00. Crisis by :59. Resets every minute.',
  preview(d) { const lv = getCrisisLevel(d.getSeconds()); return `${lv.level}\n${hm(d)}`; },
  mount(root) {
    root.className = 'clk crs';
    root.innerHTML = `<div class="cr-console">
      <div class="cr-head"><span class="cr-sys">CRISIS MONITOR</span><span class="cr-clk"></span></div>
      <div class="cr-display">
        <div class="cr-level"></div>
        <div class="cr-time"></div>
        <div class="cr-countdown"></div>
      </div>
      <div class="cr-meters">
        <div class="cr-meter"><div class="cr-mk">THREAT</div><div class="cr-bar"><i></i></div></div>
        <div class="cr-meter"><div class="cr-mk">URGENCY</div><div class="cr-bar cr-urg"><i></i></div></div>
      </div>
      <div class="cr-status">
        <span class="cr-led"></span>
        <span class="cr-stat-text">MONITORING</span>
      </div>
    </div>
    <p class="caption"><b>Time crisis.</b> Every minute starts calm. Every minute ends in crisis. The threat builds, the countdown runs, then at :00 it all resets. The only constant is the loop.</p>`;
    this.clk = $('.cr-clk', root); this.level = $('.cr-level', root);
    this.time = $('.cr-time', root); this.countdown = $('.cr-countdown', root);
    this.bar = $('.cr-bar i', root); this.urg = $('.cr-urg i', root);
    this.led = $('.cr-led', root); this.statText = $('.cr-stat-text', root);
    this.console = $('.cr-console', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const lv = getCrisisLevel(sec);
    this.console.dataset.level = lv.cls;
    this.level.textContent = lv.level;
    this.level.className = 'cr-level cr-' + lv.cls;
    this.time.textContent = hms(d);
    this.clk.textContent = `${p2(d.getHours())}:${p2(d.getMinutes())}`;
    const left = 60 - sec;
    this.countdown.textContent = `RESET IN ${left}s`;
    const pct = sec / 60 * 100;
    this.bar.style.width = pct.toFixed(2) + '%';
    this.urg.style.width = Math.min(100, pct * 1.5).toFixed(2) + '%';
    const pulse = 0.3 + 0.7 * Math.abs(Math.sin(sec * Math.PI / (lv.cls === 'crisis' ? 2 : lv.cls === 'critical' ? 3 : 5)));
    this.led.style.opacity = pulse.toFixed(2);
    this.statText.textContent = sec < 5 ? 'RESET' : 'MONITORING';
  }
};

/* ======================================================================
   25  TIME TO GO
   A departures board. The next "departure" is the next hour.
   Countdown to go, exact time prominent.
   ====================================================================== */
const togo = {
  id: 'go', series: 5, title: 'Time to go', desc: 'Next departure: the next hour. Countdown to go.',
  preview(d) {
    const nextH = (d.getHours() + 1) % 24;
    const left = 60 - d.getMinutes();
    return `${p2(nextH)}:00\n${left} MIN`;
  },
  mount(root) {
    root.className = 'clk tgo';
    root.innerHTML = `<div class="tg-board">
      <div class="tg-head"><span>DEPARTURES</span><span class="tg-clk"></span></div>
      <div class="tg-row tg-next">
        <span class="tg-dest">NEXT HOUR</span>
        <span class="tg-time-col tg-dep"></span>
        <span class="tg-status">ON TIME</span>
      </div>
      <div class="tg-row tg-current">
        <span class="tg-dest">NOW</span>
        <span class="tg-time-col tg-now"></span>
        <span class="tg-status tg-boarding">BOARDING</span>
      </div>
      <div class="tg-countdown">
        <div class="tg-cd-label">TIME TO GO</div>
        <div class="tg-cd-val"><span class="tg-min"></span>:<span class="tg-sec"></span></div>
      </div>
      <div class="tg-bar"><i></i></div>
      <div class="tg-later">
        <div class="tg-lrow"><span>+2</span><span class="tg-l2"></span></div>
        <div class="tg-lrow"><span>+3</span><span class="tg-l3"></span></div>
        <div class="tg-lrow"><span>+4</span><span class="tg-l4"></span></div>
      </div>
    </div>
    <p class="caption"><b>Time to go.</b> A departures board for the hours. The next one leaves at :00. The countdown runs. You're always boarding.</p>`;
    this.clk = $('.tg-clk', root); this.dep = $('.tg-dep', root);
    this.now = $('.tg-now', root); this.minEl = $('.tg-min', root);
    this.secEl = $('.tg-sec', root); this.bar = $('.tg-bar i', root);
    this.l2 = $('.tg-l2', root); this.l3 = $('.tg-l3', root); this.l4 = $('.tg-l4', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const H = d.getHours(), M = d.getMinutes();
    const nextH = (H + 1) % 24;
    this.clk.textContent = hms(d);
    this.dep.textContent = `${p2(nextH)}:00`;
    this.now.textContent = `${p2(H)}:${p2(M)}`;
    const leftM = 59 - M, leftS = 60 - sec;
    const totalLeft = leftM * 60 + (leftS === 60 ? 0 : leftS);
    this.minEl.textContent = p2(Math.floor(totalLeft / 60));
    this.secEl.textContent = p2(totalLeft % 60);
    const pct = ((M * 60 + sec) / 3600) * 100;
    this.bar.style.width = pct.toFixed(2) + '%';
    this.l2.textContent = `${p2((H + 2) % 24)}:00`;
    this.l3.textContent = `${p2((H + 3) % 24)}:00`;
    this.l4.textContent = `${p2((H + 4) % 24)}:00`;
  }
};

/* ======================================================================
   SERIES 06
   ====================================================================== */

/* ======================================================================
   26  TIME IS EVERYTHING
   An everything-index/inventory: every unit categorized and cataloged.
   The day broken down into an exhaustive taxonomy.
   ====================================================================== */
const CATEGORIES = [
  { name: 'DAWN', h: [0, 1, 2, 3, 4, 5], color: '#4a4a6a' },
  { name: 'MORNING', h: [6, 7, 8, 9, 10, 11], color: '#6a6a4a' },
  { name: 'AFTERNOON', h: [12, 13, 14, 15, 16, 17], color: '#6a5a4a' },
  { name: 'EVENING', h: [18, 19, 20, 21, 22, 23], color: '#5a4a6a' }
];
const everything = {
  id: 'everything', series: 6, title: 'Time is everything', desc: 'Every unit categorized. The day as inventory.',
  preview(d) { return `${hms(d)}\nINDEX`; },
  mount(root) {
    root.className = 'clk evr';
    root.innerHTML = `<div class="ev-head"><span>TIME INDEX</span><span class="ev-clk"></span></div>
      <div class="ev-main">
        <div class="ev-cat">
          <div class="ev-k">CATEGORY</div>
          <div class="ev-cv"></div>
        </div>
        <div class="ev-data">
          <div class="ev-row"><span class="ev-k">HOUR</span><span class="ev-v ev-h"></span><span class="ev-unit">/ 24</span></div>
          <div class="ev-row"><span class="ev-k">MINUTE</span><span class="ev-v ev-m"></span><span class="ev-unit">/ 60</span></div>
          <div class="ev-row"><span class="ev-k">SECOND</span><span class="ev-v ev-s"></span><span class="ev-unit">/ 60</span></div>
        </div>
        <div class="ev-time"></div>
      </div>
      <div class="ev-index">
        <div class="ev-ik">TODAY'S ALLOCATION</div>
        <div class="ev-slots"></div>
      </div>
      <p class="caption"><b>Time is everything.</b> Every unit of the day, categorized and indexed. Hours filed by period, minutes counted, seconds tallied. Everything accounted for.</p>`;
    this.clk = $('.ev-clk', root); this.cv = $('.ev-cv', root);
    this.hEl = $('.ev-h', root); this.mEl = $('.ev-m', root); this.sEl = $('.ev-s', root);
    this.time = $('.ev-time', root); this.slots = $('.ev-slots', root);
    let sl = '';
    for (let i = 0; i < 24; i++) sl += `<i data-h="${i}"></i>`;
    this.slots.innerHTML = sl;
    this.slotEls = [...this.slots.querySelectorAll('i')];
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const H = d.getHours(), M = d.getMinutes();
    this.clk.textContent = hms(d);
    const cat = CATEGORIES.find(c => c.h.includes(H)) || CATEGORIES[0];
    this.cv.textContent = cat.name;
    this.cv.style.color = cat.color;
    flash(this.hEl, p2(H)); flash(this.mEl, p2(M)); flash(this.sEl, p2(sec));
    this.time.textContent = hms(d);
    this.slotEls.forEach((el, i) => {
      const st = i < H ? 'past' : i === H ? 'now' : 'future';
      if (el.dataset.st !== st) { el.dataset.st = st; el.className = 'ev-' + st; }
    });
  }
};

/* ======================================================================
   27  TIMEX
   Watch-ad parody: deadpan product page with torture-test log.
   "Takes a licking, keeps on ticking."
   ====================================================================== */
const TESTS = [
  'DROP TEST (10m)', 'WATER SUBMERSION', 'VIBRATION TEST', 'THERMAL SHOCK',
  'IMPACT RESISTANCE', 'PRESSURE TEST', 'UV EXPOSURE', 'DUST INGRESS'
];
const timex = {
  id: 'timex', series: 6, title: 'Timex', desc: 'Takes a licking. Keeps on ticking.',
  preview(d) { return `${hms(d)}\nSTILL TICKING`; },
  mount(root) {
    root.className = 'clk tmx';
    root.innerHTML = `<div class="tx-head"><span class="tx-brand">TIMEX</span><span class="tx-tag">Takes a licking. Keeps on ticking.</span></div>
      <div class="tx-main">
        <div class="tx-watch">
          <div class="tx-face">
            <div class="tx-time"></div>
            <div class="tx-status">OPERATIONAL</div>
          </div>
        </div>
        <div class="tx-log">
          <div class="tx-lh">TORTURE TEST LOG</div>
          <div class="tx-tests"></div>
          <div class="tx-result"><span class="tx-led"></span>STILL TICKING</div>
        </div>
      </div>
      <div class="tx-spec">
        <div class="tx-sr"><span>RUNTIME</span><span class="tx-run"></span></div>
        <div class="tx-sr"><span>TICKS</span><span class="tx-ticks"></span></div>
        <div class="tx-sr"><span>STATUS</span><span class="tx-st">PASSED</span></div>
      </div>
      <p class="caption"><b>Timex.</b> Every second is another test passed. It takes a licking. It keeps on ticking. The only torture is the relentless march of time.</p>`;
    this.time = $('.tx-time', root); this.tests = $('.tx-tests', root);
    this.run = $('.tx-run', root); this.ticks = $('.tx-ticks', root);
    this.led = $('.tx-led', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    this.time.textContent = hms(d);
    const total = d.getHours() * 3600 + d.getMinutes() * 60 + sec;
    const h = Math.floor(total / 3600), m = Math.floor(total % 3600 / 60), s = total % 60;
    this.run.textContent = `${p2(h)}:${p2(m)}:${p2(s)}`;
    this.ticks.textContent = total.toLocaleString();
    const testIdx = Math.floor(sec / 8) % TESTS.length;
    let tests = '';
    for (let i = 0; i <= testIdx; i++) {
      tests += `<div class="tx-test"><span>${TESTS[i]}</span><span class="tx-pass">PASS</span></div>`;
    }
    this.tests.innerHTML = tests;
    const pulse = 0.4 + 0.6 * Math.abs(Math.sin(sec * Math.PI));
    this.led.style.opacity = pulse.toFixed(2);
  }
};

/* ======================================================================
   28  TIME SOLDIER
   Military drill/roll-call: hours as ranks, minutes as marching count,
   seconds as cadence. 24h orders format.
   ====================================================================== */
const RANKS = ['0000','0100','0200','0300','0400','0500','0600','0700','0800','0900','1000','1100','1200','1300','1400','1500','1600','1700','1800','1900','2000','2100','2200','2300'];
const soldier = {
  id: 'soldier', series: 6, title: 'Time soldier', desc: 'Hours as rank. Minutes as march. Seconds as cadence.',
  preview(d) { return `${RANKS[d.getHours()]}\nATTENTION`; },
  mount(root) {
    root.className = 'clk sld';
    root.innerHTML = `<div class="sl-head"><span>DAILY ORDERS</span><span class="sl-date"></span></div>
      <div class="sl-main">
        <div class="sl-rank">
          <div class="sl-k">CURRENT HOUR</div>
          <div class="sl-rv"></div>
        </div>
        <div class="sl-orders">
          <div class="sl-row"><span class="sl-k">MARCH COUNT</span><span class="sl-v sl-march"></span></div>
          <div class="sl-row"><span class="sl-k">CADENCE</span><span class="sl-v sl-cad"></span></div>
          <div class="sl-row"><span class="sl-k">TIME</span><span class="sl-v sl-time"></span></div>
        </div>
      </div>
      <div class="sl-bar"><i></i></div>
      <div class="sl-call"><span class="sl-cmd"></span></div>
      <p class="caption"><b>Time soldier.</b> Report for duty. The hour is your rank. The minute is your march count. The second is your cadence. Fall in.</p>`;
    this.date = $('.sl-date', root); this.rv = $('.sl-rv', root);
    this.march = $('.sl-march', root); this.cad = $('.sl-cad', root);
    this.time = $('.sl-time', root); this.bar = $('.sl-bar i', root);
    this.cmd = $('.sl-cmd', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const H = d.getHours(), M = d.getMinutes();
    const ds = `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`;
    if (this.lastD !== ds) { this.date.textContent = this.lastD = ds; }
    this.rv.textContent = RANKS[H];
    this.march.textContent = p2(M);
    this.cad.textContent = p2(sec);
    this.time.textContent = `${p2(H)}:${p2(M)}:${p2(sec)}`;
    this.bar.style.width = (sec / 60 * 100).toFixed(2) + '%';
    const cmds = ['ATTENTION', 'AT EASE', 'FORWARD', 'HALT', 'MARCH'];
    this.cmd.textContent = cmds[Math.floor(sec / 12) % cmds.length];
  }
};

/* ======================================================================
   29  TIME TO FULFILL YOUR DESTINY
   Epic quest/fate screen: day as quest progress, hour as chapter,
   time as the prophecy.
   ====================================================================== */
const CHAPTERS = [
  'THE DARKEST HOUR', 'BEFORE THE DAWN', 'FIRST LIGHT', 'THE AWAKENING',
  'CALL TO ADVENTURE', 'THE JOURNEY BEGINS', 'TRIALS AHEAD', 'ALLIES GATHER',
  'THE MIDDAY SUN', 'TESTS OF COURAGE', 'SHADOWS LENGTHEN', 'THE APPROACH',
  'THE THRESHOLD', 'INTO THE UNKNOWN', 'ORDEALS', 'THE DEEPEST CAVE',
  'SEIZING THE SWORD', 'THE ROAD BACK', 'RESURRECTION', 'THE TWILIGHT',
  'RETURN WITH ELIXIR', 'NIGHT FALLS', 'THE VIGIL', 'THE PROPHECY FULFILLED'
];
const destiny = {
  id: 'destiny', series: 6, title: 'Time to fulfill your destiny', desc: 'The day as quest. The hour as chapter. The time as prophecy.',
  preview(d) { return `CHAPTER ${d.getHours() + 1}\n${hm(d)}`; },
  mount(root) {
    root.className = 'clk dst';
    root.innerHTML = `<div class="ds-head"><span class="ds-fate">YOUR DESTINY AWAITS</span></div>
      <div class="ds-main">
        <div class="ds-chapter">
          <div class="ds-cn"></div>
          <div class="ds-ct"></div>
        </div>
        <div class="ds-prophecy">
          <div class="ds-pk">THE PROPHECY</div>
          <div class="ds-pv"></div>
        </div>
        <div class="ds-progress">
          <div class="ds-prk">QUEST PROGRESS</div>
          <div class="ds-bar"><i></i></div>
          <div class="ds-pct"></div>
        </div>
      </div>
      <div class="ds-foot"><span class="ds-remain"></span></div>
      <p class="caption"><b>Time to fulfill your destiny.</b> Every hour is a chapter. Every second brings you closer. The prophecy is written in the numbers. Your destiny unfolds.</p>`;
    this.cn = $('.ds-cn', root); this.ct = $('.ds-ct', root);
    this.pv = $('.ds-pv', root); this.bar = $('.ds-bar i', root);
    this.pct = $('.ds-pct', root); this.remain = $('.ds-remain', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const H = d.getHours(), M = d.getMinutes();
    this.cn.textContent = `CHAPTER ${H + 1}`;
    this.ct.textContent = CHAPTERS[H];
    this.pv.textContent = hms(d);
    const total = H * 3600 + M * 60 + sec;
    const pct = (total / 86400 * 100);
    this.bar.style.width = pct.toFixed(2) + '%';
    this.pct.textContent = pct.toFixed(1) + '%';
    const left = 86400 - total;
    const lh = Math.floor(left / 3600), lm = Math.floor(left % 3600 / 60);
    this.remain.textContent = `${lh}h ${lm}m until destiny`;
  }
};

/* ======================================================================
   30  TILE EXPANSION
   Time rendered as a grid of crisp square tiles. Model 1 re-animates all
   tiles each second; Model 2 uses differential updates (only changing tiles
   animate), 4 digits per line (HH MM / SS MS), and a 3-row date mosaic.
   ====================================================================== */
const DIGIT_PATTERNS_M1 = {
  '0': [[1,1,1],[1,0,1],[1,0,1],[1,0,1],[1,1,1]],
  '1': [[0,1,0],[1,1,0],[0,1,0],[0,1,0],[1,1,1]],
  '2': [[1,1,1],[0,0,1],[1,1,1],[1,0,0],[1,1,1]],
  '3': [[1,1,1],[0,0,1],[1,1,1],[0,0,1],[1,1,1]],
  '4': [[1,0,1],[1,0,1],[1,1,1],[0,0,1],[0,0,1]],
  '5': [[1,1,1],[1,0,0],[1,1,1],[0,0,1],[1,1,1]],
  '6': [[1,1,1],[1,0,0],[1,1,1],[1,0,1],[1,1,1]],
  '7': [[1,1,1],[0,0,1],[0,0,1],[0,0,1],[0,0,1]],
  '8': [[1,1,1],[1,0,1],[1,1,1],[1,0,1],[1,1,1]],
  '9': [[1,1,1],[1,0,1],[1,1,1],[0,0,1],[1,1,1]],
  ':': [[0],[1],[0],[1],[0]]
};

const TILE_FONT = {
  '0': [0b01110,0b10001,0b10011,0b10101,0b11001,0b10001,0b01110],
  '1': [0b00100,0b01100,0b00100,0b00100,0b00100,0b00100,0b01110],
  '2': [0b01110,0b10001,0b00001,0b00110,0b01000,0b10000,0b11111],
  '3': [0b01110,0b10001,0b00001,0b00110,0b00001,0b10001,0b01110],
  '4': [0b00010,0b00110,0b01010,0b10010,0b11111,0b00010,0b00010],
  '5': [0b11111,0b10000,0b11110,0b00001,0b00001,0b10001,0b01110],
  '6': [0b00110,0b01000,0b10000,0b11110,0b10001,0b10001,0b01110],
  '7': [0b11111,0b00001,0b00010,0b00100,0b01000,0b01000,0b01000],
  '8': [0b01110,0b10001,0b10001,0b01110,0b10001,0b10001,0b01110],
  '9': [0b01110,0b10001,0b10001,0b01111,0b00001,0b00010,0b01100],
  'A': [0b01110,0b10001,0b10001,0b11111,0b10001,0b10001,0b10001],
  'B': [0b11110,0b10001,0b10001,0b11110,0b10001,0b10001,0b11110],
  'C': [0b01110,0b10001,0b10000,0b10000,0b10000,0b10001,0b01110],
  'D': [0b11110,0b10001,0b10001,0b10001,0b10001,0b10001,0b11110],
  'E': [0b11111,0b10000,0b10000,0b11110,0b10000,0b10000,0b11111],
  'F': [0b11111,0b10000,0b10000,0b11110,0b10000,0b10000,0b10000],
  'G': [0b01110,0b10001,0b10000,0b10111,0b10001,0b10001,0b01110],
  'H': [0b10001,0b10001,0b10001,0b11111,0b10001,0b10001,0b10001],
  'I': [0b01110,0b00100,0b00100,0b00100,0b00100,0b00100,0b01110],
  'J': [0b00111,0b00010,0b00010,0b00010,0b00010,0b10010,0b01100],
  'K': [0b10001,0b10010,0b10100,0b11000,0b10100,0b10010,0b10001],
  'L': [0b10000,0b10000,0b10000,0b10000,0b10000,0b10000,0b11111],
  'M': [0b10001,0b11011,0b10101,0b10101,0b10001,0b10001,0b10001],
  'N': [0b10001,0b11001,0b10101,0b10011,0b10001,0b10001,0b10001],
  'O': [0b01110,0b10001,0b10001,0b10001,0b10001,0b10001,0b01110],
  'P': [0b11110,0b10001,0b10001,0b11110,0b10000,0b10000,0b10000],
  'Q': [0b01110,0b10001,0b10001,0b10001,0b10101,0b10010,0b01101],
  'R': [0b11110,0b10001,0b10001,0b11110,0b10100,0b10010,0b10001],
  'S': [0b01110,0b10001,0b10000,0b01110,0b00001,0b10001,0b01110],
  'T': [0b11111,0b00100,0b00100,0b00100,0b00100,0b00100,0b00100],
  'U': [0b10001,0b10001,0b10001,0b10001,0b10001,0b10001,0b01110],
  'V': [0b10001,0b10001,0b10001,0b10001,0b10001,0b01010,0b00100],
  'W': [0b10001,0b10001,0b10001,0b10101,0b10101,0b11011,0b10001],
  'X': [0b10001,0b10001,0b01010,0b00100,0b01010,0b10001,0b10001],
  'Y': [0b10001,0b10001,0b01010,0b00100,0b00100,0b00100,0b00100],
  'Z': [0b11111,0b00001,0b00010,0b00100,0b01000,0b10000,0b11111],
  ' ': [0b00000,0b00000,0b00000,0b00000,0b00000,0b00000,0b00000],
};

const DAYS_SHORT = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
const DAY_NAMES_FULL = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
const MONTHS_SHORT_T = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

const LETTER_PATTERNS_M3 = {
  'A': [[0,1,0],[1,0,1],[1,1,1],[1,0,1],[1,0,1]],
  'B': [[1,1,0],[1,0,1],[1,1,0],[1,0,1],[1,1,0]],
  'C': [[0,1,1],[1,0,0],[1,0,0],[1,0,0],[0,1,1]],
  'D': [[1,1,0],[1,0,1],[1,0,1],[1,0,1],[1,1,0]],
  'E': [[1,1,1],[1,0,0],[1,1,0],[1,0,0],[1,1,1]],
  'F': [[1,1,1],[1,0,0],[1,1,0],[1,0,0],[1,0,0]],
  'G': [[0,1,1],[1,0,0],[1,0,1],[1,0,1],[0,1,1]],
  'H': [[1,0,1],[1,0,1],[1,1,1],[1,0,1],[1,0,1]],
  'I': [[1,1,1],[0,1,0],[0,1,0],[0,1,0],[1,1,1]],
  'J': [[0,0,1],[0,0,1],[0,0,1],[1,0,1],[0,1,0]],
  'K': [[1,0,1],[1,0,1],[1,1,0],[1,0,1],[1,0,1]],
  'L': [[1,0,0],[1,0,0],[1,0,0],[1,0,0],[1,1,1]],
  'M': [[1,0,1],[1,1,1],[1,0,1],[1,0,1],[1,0,1]],
  'N': [[1,0,1],[1,1,1],[1,1,1],[1,0,1],[1,0,1]],
  'O': [[0,1,0],[1,0,1],[1,0,1],[1,0,1],[0,1,0]],
  'P': [[1,1,0],[1,0,1],[1,1,0],[1,0,0],[1,0,0]],
  'Q': [[0,1,0],[1,0,1],[1,0,1],[1,1,1],[0,1,1]],
  'R': [[1,1,0],[1,0,1],[1,1,0],[1,0,1],[1,0,1]],
  'S': [[0,1,1],[1,0,0],[0,1,0],[0,0,1],[1,1,0]],
  'T': [[1,1,1],[0,1,0],[0,1,0],[0,1,0],[0,1,0]],
  'U': [[1,0,1],[1,0,1],[1,0,1],[1,0,1],[0,1,1]],
  'V': [[1,0,1],[1,0,1],[1,0,1],[1,0,1],[0,1,0]],
  'W': [[1,0,1],[1,0,1],[1,0,1],[1,1,1],[1,0,1]],
  'X': [[1,0,1],[1,0,1],[0,1,0],[1,0,1],[1,0,1]],
  'Y': [[1,0,1],[1,0,1],[0,1,0],[0,1,0],[0,1,0]],
  'Z': [[1,1,1],[0,0,1],[0,1,0],[1,0,0],[1,1,1]]
};

function getTileModel() {
  const hashQ = location.hash.includes('?') ? location.hash.split('?')[1] : '';
  const p = new URLSearchParams(location.search + '&' + hashQ);
  const m = p.get('m');
  if (m === '1') return 1;
  if (m === '2') return 2;
  if (m === '3') return 3;
  return 3;
}

function setTileModel(model) {
  const baseHash = location.hash.split('?')[0];
  history.replaceState(null, '', location.pathname + location.search + baseHash + '?m=' + model);
}

function createTileGrid(char, cols = 5, rows = 7) {
  const pattern = TILE_FONT[char] || TILE_FONT[' '];
  const grid = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = cols - 1; c >= 0; c--) {
      row.push((pattern[r] >> c) & 1);
    }
    grid.push(row);
  }
  return grid;
}

function renderTileChar(char, container, prevState, animDur, differential) {
  const grid = createTileGrid(char);
  const cols = 5, rows = 7;
  if (!container.children.length) {
    container.innerHTML = '';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tile = document.createElement('i');
        container.appendChild(tile);
      }
    }
  }
  const tiles = container.children;
  const newState = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const on = grid[r][c];
      newState.push(on);
      const tile = tiles[idx];
      const wasOn = prevState ? prevState[idx] : -1;
      if (differential && wasOn === on) continue;
      tile.className = on ? 'on' : '';
      if (on && animDur) {
        tile.style.animation = 'none';
        tile.offsetHeight;
        tile.style.animation = `tile-pop ${animDur}ms cubic-bezier(.2,.7,.2,1) forwards`;
      } else if (!on) {
        tile.style.animation = '';
      }
    }
  }
  return newState;
}

function renderTileString(str, container, prevStates, animDur, differential) {
  const chars = str.split('');
  if (container.children.length !== chars.length) {
    container.innerHTML = chars.map(() => '<span class="ti-char"></span>').join('');
  }
  const newStates = [];
  for (let i = 0; i < chars.length; i++) {
    const charEl = container.children[i];
    const prev = prevStates ? prevStates[i] : null;
    newStates.push(renderTileChar(chars[i], charEl, prev, animDur, differential));
  }
  return newStates;
}

const tiles = {
  id: 'tiles', series: 6, title: 'Tile expansion', desc: 'M1: all tiles animate. M2: differential. M3: uniform 3×5 with full day.',
  preview(d) { return `${p2(d.getHours())}:${p2(d.getMinutes())}\n■ ■ ■`; },
  mount(root) {
    this.model = getTileModel();
    root.className = 'clk til til-m' + this.model;
    root.dataset.model = this.model;
    this.root = root;
    this.prevHM = null; this.prevSS = null; this.prevMS = null;
    this.prevDay = null; this.prevDateMonth = null; this.prevYear = null;
    this.m3State = {};
    if (this.model === 1) this.mountM1(root);
    else if (this.model === 2) this.mountM2(root);
    else this.mountM3(root);
  },
  mountM1(root) {
    root.className = 'clk til til-m1';
    root.innerHTML = `<div class="ti-m1">
      <div class="ti-grid"></div>
      <div class="ti-time"></div>
    </div>
    <div class="ti-foot">
      <div class="ti-switcher"><button class="ti-btn active" data-m="1">M1</button><button class="ti-btn" data-m="2">M2</button><button class="ti-btn" data-m="3">M3</button></div>
      <p class="caption"><b>Tile expansion · M1.</b> Every tile re-expands each second. The grid builds the digits.</p>
    </div>`;
    this.grid = $('.ti-grid', root); this.timeEl = $('.ti-time', root);
    this.bindSwitcher(root);
    this.lastT = '';
  },
  mountM2(root) {
    root.className = 'clk til til-m2';
    root.innerHTML = `<div class="ti-m2">
      <div class="ti-time">
        <div class="ti-row ti-hm"></div>
        <div class="ti-row ti-ssms"></div>
      </div>
      <div class="ti-mosaic">
        <div class="ti-row ti-day"></div>
        <div class="ti-row ti-dm"></div>
        <div class="ti-row ti-yr"></div>
      </div>
    </div>
    <div class="ti-foot">
      <div class="ti-switcher"><button class="ti-btn" data-m="1">M1</button><button class="ti-btn active" data-m="2">M2</button><button class="ti-btn" data-m="3">M3</button></div>
      <p class="caption"><b>Tile expansion · M2.</b> Differential updates: only tiles that change state animate.</p>
    </div>`;
    this.hmEl = $('.ti-hm', root);
    this.ssmsEl = $('.ti-ssms', root);
    this.dayEl = $('.ti-day', root);
    this.dmEl = $('.ti-dm', root);
    this.yrEl = $('.ti-yr', root);
    this.bindSwitcher(root);
  },
  mountM3(root) {
    root.className = 'clk til til-m3';
    root.innerHTML = `<div class="ti-m3">
      <div class="ti-m3-row ti-row-hhmm"><div class="ti-m3-pair ti-hh"></div><div class="ti-m3-pair ti-mm"></div></div>
      <div class="ti-m3-row ti-row-ssms"><div class="ti-m3-pair ti-ss"></div><div class="ti-m3-pair ti-ms"></div></div>
      <div class="ti-m3-row ti-row-day"><div class="ti-day-band"></div></div>
      <div class="ti-m3-row ti-row-ddmm"><div class="ti-m3-pair ti-dd"></div><div class="ti-m3-pair ti-mo"></div></div>
      <div class="ti-m3-row ti-row-yyyy"><div class="ti-m3-quad ti-yy"></div></div>
    </div>
    <div class="ti-foot">
      <div class="ti-switcher"><button class="ti-btn" data-m="1">M1</button><button class="ti-btn" data-m="2">M2</button><button class="ti-btn active" data-m="3">M3</button></div>
      <p class="caption"><b>Tile expansion · M3.</b> Uniform 3×5 tiles for all digits. Full day spelling as mosaic. 2-digit month.</p>
    </div>`;
    this.m3hh = $('.ti-hh', root); this.m3mm = $('.ti-mm', root);
    this.m3ss = $('.ti-ss', root); this.m3ms = $('.ti-ms', root);
    this.m3day = $('.ti-day-band', root);
    this.m3dd = $('.ti-dd', root); this.m3mo = $('.ti-mo', root);
    this.m3yy = $('.ti-yy', root);
    this.m3State = {};
    this.bindSwitcher(root);
  },
  bindSwitcher(root) {
    const btns = root.querySelectorAll('.ti-btn');
    btns.forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const m = parseInt(btn.dataset.m, 10);
        if (m !== this.model) {
          this.model = m;
          setTileModel(m);
          this.prevHM = null; this.prevSS = null; this.prevMS = null;
          this.prevDay = null; this.prevDateMonth = null; this.prevYear = null;
          this.lastT = ''; this.m3State = {};
          root.dataset.model = m;
          if (m === 1) this.mountM1(root);
          else if (m === 2) this.mountM2(root);
          else this.mountM3(root);
        }
      });
    });
    this._keyHandler = e => {
      if (curIdx < 0 || CLOCKS[curIdx] !== tiles) return;
      if (e.key === '1' || e.key === '[') {
        if (this.model !== 1) { this.model = 1; setTileModel(1); root.dataset.model = 1; this.mountM1(root); }
      } else if (e.key === '2') {
        if (this.model !== 2) { this.model = 2; setTileModel(2); root.dataset.model = 2; this.mountM2(root); }
      } else if (e.key === '3' || e.key === ']') {
        if (this.model !== 3) { this.model = 3; setTileModel(3); root.dataset.model = 3; this.mountM3(root); }
      }
    };
    window.addEventListener('keydown', this._keyHandler);
  },
  unmount() {
    if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
  },
  frame(d) {
    if (this.model === 1) this.frameM1(d);
    else if (this.model === 2) this.frameM2(d);
    else this.frameM3(d);
  },
  frameM1(d) {
    const t = hms(d);
    if (this.lastT === t) return;
    this.lastT = t;
    this.timeEl.textContent = t;
    const chars = t.split('');
    let html = '';
    chars.forEach((ch, ci) => {
      const pat = DIGIT_PATTERNS_M1[ch] || DIGIT_PATTERNS_M1['0'];
      const cols = pat[0].length;
      html += `<div class="ti-char ti-c${cols}">`;
      pat.forEach((row, ri) => {
        row.forEach((on, ci2) => {
          const delay = (ri * 0.05 + ci2 * 0.03 + ci * 0.02).toFixed(2);
          html += `<i class="${on ? 'on' : ''}" style="animation-delay:${delay}s"></i>`;
        });
      });
      html += '</div>';
    });
    this.grid.innerHTML = html;
  },
  frameM2(d) {
    const hm = `${p2(d.getHours())} ${p2(d.getMinutes())}`;
    const ms = Math.floor(d.getMilliseconds() / 10);
    const ssms = `${p2(d.getSeconds())} ${p2(ms)}`;
    const day = DAYS_SHORT[d.getDay()];
    const dm = `${p2(d.getDate())} ${MONTHS_SHORT_T[d.getMonth()]}`;
    const yr = `${d.getFullYear()}`;

    if (this.lastHM !== hm) {
      this.lastHM = hm;
      this.prevHM = renderTileString(hm, this.hmEl, this.prevHM, 200, true);
    }
    this.prevSS = renderTileString(ssms, this.ssmsEl, this.prevSS, 70, true);
    if (this.lastDay !== day) {
      this.lastDay = day;
      this.prevDay = renderTileString(day, this.dayEl, this.prevDay, 180, true);
    }
    if (this.lastDM !== dm) {
      this.lastDM = dm;
      this.prevDateMonth = renderTileString(dm, this.dmEl, this.prevDateMonth, 180, true);
    }
    if (this.lastYr !== yr) {
      this.lastYr = yr;
      this.prevYear = renderTileString(yr, this.yrEl, this.prevYear, 180, true);
    }
  },
  frameM3(d) {
    const hh = p2(d.getHours()), mm = p2(d.getMinutes()), ss = p2(d.getSeconds());
    const ms = p2(Math.floor(d.getMilliseconds() / 10));
    const dayName = DAY_NAMES_FULL[d.getDay()];
    const dd = p2(d.getDate()), mo = p2(d.getMonth() + 1), yy = String(d.getFullYear());
    this.renderM3Pair(this.m3hh, 'hh', hh);
    this.renderM3Pair(this.m3mm, 'mm', mm);
    this.renderM3Pair(this.m3ss, 'ss', ss);
    this.renderM3Pair(this.m3ms, 'ms', ms);
    this.renderM3Day(this.m3day, dayName);
    this.renderM3Pair(this.m3dd, 'dd', dd);
    this.renderM3Pair(this.m3mo, 'mo', mo);
    this.renderM3Quad(this.m3yy, 'yy', yy);
  },
  renderM3Pair(container, key, val) {
    const prev = this.m3State[key] || '';
    if (prev === val && container.children.length) return;
    this.m3State[key] = val;
    const prevChars = prev.split('');
    const chars = val.split('');
    let html = '';
    chars.forEach((ch, ci) => {
      const pat = DIGIT_PATTERNS_M1[ch] || DIGIT_PATTERNS_M1['0'];
      const prevPat = DIGIT_PATTERNS_M1[prevChars[ci]] || null;
      html += '<div class="ti-m3-digit">';
      pat.forEach((row, ri) => {
        row.forEach((on, ti) => {
          const prevOn = prevPat ? prevPat[ri][ti] : null;
          const changed = prevOn !== on;
          const anim = changed ? ' ti-flip' : '';
          html += `<i class="${on ? 'on' : ''}${anim}"></i>`;
        });
      });
      html += '</div>';
    });
    container.innerHTML = html;
  },
  renderM3Quad(container, key, val) {
    const prev = this.m3State[key] || '';
    if (prev === val && container.children.length) return;
    this.m3State[key] = val;
    const prevChars = prev.split('');
    const chars = val.split('');
    let html = '';
    chars.forEach((ch, ci) => {
      const pat = DIGIT_PATTERNS_M1[ch] || DIGIT_PATTERNS_M1['0'];
      const prevPat = DIGIT_PATTERNS_M1[prevChars[ci]] || null;
      html += '<div class="ti-m3-digit">';
      pat.forEach((row, ri) => {
        row.forEach((on, ti) => {
          const prevOn = prevPat ? prevPat[ri][ti] : null;
          const changed = prevOn !== on;
          const anim = changed ? ' ti-flip' : '';
          html += `<i class="${on ? 'on' : ''}${anim}"></i>`;
        });
      });
      html += '</div>';
    });
    container.innerHTML = html;
  },
  renderM3Day(container, dayName) {
    const prevDay = this.m3State.day || '';
    if (prevDay === dayName && container.children.length) return;
    this.m3State.day = dayName;
    const prevLetters = prevDay.split('');
    const letters = dayName.split('');
    let html = '';
    letters.forEach((ch, ci) => {
      const pat = LETTER_PATTERNS_M3[ch] || LETTER_PATTERNS_M3['A'];
      const prevPat = LETTER_PATTERNS_M3[prevLetters[ci]] || null;
      html += '<div class="ti-m3-letter">';
      pat.forEach((row, ri) => {
        row.forEach((on, ti) => {
          const prevOn = prevPat ? prevPat[ri][ti] : null;
          const changed = prevOn !== on;
          const anim = changed ? ' ti-flip' : '';
          html += `<i class="${on ? 'on' : ''}${anim}"></i>`;
        });
      });
      html += '</div>';
    });
    container.innerHTML = html;
  }
};

/* ======================================================================
   SERIES 07
   ====================================================================== */

/* ======================================================================
   31  TIME IS.
   Minimal declarative sentence: "Time is." followed by the current time
   as the predicate, deadpan.
   ====================================================================== */
const timeis = {
  id: 'is', series: 7, title: 'Time is.', desc: 'A minimal declarative sentence.',
  preview(d) { return `Time is.\n${hms(d)}`; },
  mount(root) {
    root.className = 'clk tis';
    root.innerHTML = `<div class="ti-stmt">
      <div class="ti-sent">
        <span class="ti-subj">Time</span>
      </div>
      <div class="ti-sent">
        <span class="ti-verb">is</span>
      </div>
      <div class="ti-sent">
        <span class="ti-pred"></span><span class="ti-period">.</span>
      </div>
    </div>
    <p class="caption"><b>Time is.</b> The simplest statement about time. The subject, the verb, the predicate. The predicate is the time.</p>`;
    this.pred = $('.ti-pred', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    this.pred.textContent = hms(d);
  }
};

/* ======================================================================
   32  TIME IS YOURS
   The day as a personal gift: shows time as handed to you, with
   remaining-today vs. used, exact time prominent.
   ====================================================================== */
const yours = {
  id: 'yours', series: 7, title: 'Time is yours', desc: 'The day as a gift. Used and remaining.',
  preview(d) {
    const total = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
    const left = 86400 - total;
    const lh = Math.floor(left / 3600);
    return `${hms(d)}\n${lh}h LEFT`;
  },
  mount(root) {
    root.className = 'clk yrs';
    root.innerHTML = `<div class="yr-head"><span>YOUR TIME</span><span class="yr-date"></span></div>
      <div class="yr-main">
        <div class="yr-gift">
          <div class="yr-gk">THIS MOMENT IS YOURS</div>
          <div class="yr-time"></div>
        </div>
        <div class="yr-meters">
          <div class="yr-meter">
            <div class="yr-mk">USED TODAY</div>
            <div class="yr-mv yr-used"></div>
          </div>
          <div class="yr-meter">
            <div class="yr-mk">REMAINING</div>
            <div class="yr-mv yr-left"></div>
          </div>
        </div>
        <div class="yr-bar"><i></i></div>
        <div class="yr-pct"></div>
      </div>
      <p class="caption"><b>Time is yours.</b> Every moment is a gift. This one is yours to keep. Here's how much you've used, how much remains, and the exact time now.</p>`;
    this.date = $('.yr-date', root); this.time = $('.yr-time', root);
    this.used = $('.yr-used', root); this.left = $('.yr-left', root);
    this.bar = $('.yr-bar i', root); this.pct = $('.yr-pct', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const H = d.getHours(), M = d.getMinutes();
    const ds = `${DAYS[d.getDay()].toUpperCase().slice(0,3)} ${p2(d.getDate())}.${p2(d.getMonth() + 1)}`;
    if (this.lastD !== ds) { this.date.textContent = this.lastD = ds; }
    this.time.textContent = hms(d);
    const total = H * 3600 + M * 60 + sec;
    const leftSec = 86400 - total;
    const uh = Math.floor(total / 3600), um = Math.floor((total % 3600) / 60);
    const lh = Math.floor(leftSec / 3600), lm = Math.floor((leftSec % 3600) / 60);
    this.used.textContent = `${uh}h ${p2(um)}m`;
    this.left.textContent = `${lh}h ${p2(lm)}m`;
    const pct = (total / 86400 * 100);
    this.bar.style.width = pct.toFixed(2) + '%';
    this.pct.textContent = pct.toFixed(1) + '% of your day';
  }
};

/* ======================================================================
   33  GIVE BACK TIME
   A return/refund counter: seconds being returned/rewinding visual,
   but still showing exact real time.
   ====================================================================== */
const giveback = {
  id: 'giveback', series: 7, title: 'Give back time', desc: 'A refund counter. Seconds returned.',
  preview(d) {
    const total = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
    return `${hms(d)}\n↩ ${total.toLocaleString()}`;
  },
  mount(root) {
    root.className = 'clk gvb';
    root.innerHTML = `<div class="gb-box">
      <div class="gb-head"><span class="gb-title">TIME REFUND DESK</span><span class="gb-ref">REF #<span class="gb-refnum"></span></span></div>
      <div class="gb-display">
        <div class="gb-time"></div>
        <div class="gb-label">CURRENT TIME</div>
      </div>
      <div class="gb-counter">
        <div class="gb-rewind"><span class="gb-arrow">↩</span></div>
        <div>
          <div class="gb-ck">SECONDS RETURNED TODAY</div>
          <div class="gb-cv"></div>
        </div>
      </div>
      <div class="gb-status">
        <span><span class="gb-led"></span>PROCESSING</span>
        <span class="gb-rate">1 SEC/SEC</span>
      </div>
    </div>
    <p class="caption"><b>Give back time.</b> Every second that passes is a second returned. The refund counter runs all day. At midnight, the balance resets.</p>`;
    this.refnum = $('.gb-refnum', root); this.time = $('.gb-time', root);
    this.cv = $('.gb-cv', root); this.led = $('.gb-led', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const ref = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
    if (this.lastRef !== ref) { this.refnum.textContent = this.lastRef = ref; }
    this.time.textContent = hms(d);
    const total = d.getHours() * 3600 + d.getMinutes() * 60 + sec;
    this.cv.textContent = total.toLocaleString();
    const pulse = 0.4 + 0.6 * Math.abs(Math.sin(sec * Math.PI));
    this.led.style.opacity = pulse.toFixed(2);
  }
};

/* ======================================================================
   34  IT'S TIME
   An announcement that only declares "It's time." with the exact time
   and a rotating live context (time for coffee/lunch/bed etc. by hour).
   ====================================================================== */
const CONTEXTS = [
  'TIME FOR REST', 'TIME FOR DREAMS', 'TIME FOR PEACE', 'TIME FOR DAWN',
  'TIME FOR WAKING', 'TIME FOR RISING', 'TIME FOR COFFEE', 'TIME FOR BREAKFAST',
  'TIME FOR WORK', 'TIME FOR FOCUS', 'TIME FOR PROGRESS', 'TIME FOR PUSH',
  'TIME FOR LUNCH', 'TIME FOR A BREAK', 'TIME FOR RENEWAL', 'TIME FOR AFTERNOON',
  'TIME FOR TEA', 'TIME FOR WINDING DOWN', 'TIME FOR DINNER', 'TIME FOR EVENING',
  'TIME FOR RELAXING', 'TIME FOR REFLECTION', 'TIME FOR QUIETING', 'TIME FOR BED'
];
const itstime = {
  id: 'its', series: 7, title: "It's time", desc: "An announcement. It's time.",
  preview(d) { return `It's time.\n${hm(d)}`; },
  mount(root) {
    root.className = 'clk its';
    root.innerHTML = `<div class="it-stage">
      <div class="it-announce">It's time.</div>
      <div class="it-time"></div>
      <div class="it-context">
        <span class="it-cv"></span>
      </div>
      <div class="it-foot"></div>
    </div>
    <p class="caption"><b>It's time.</b> An announcement for every hour. It's always time for something. The something changes. The time is always now.</p>`;
    this.time = $('.it-time', root); this.cv = $('.it-cv', root);
    this.foot = $('.it-foot', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const H = d.getHours();
    this.time.textContent = hms(d);
    this.cv.textContent = CONTEXTS[H];
    const ds = `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    if (this.lastDs !== ds) { this.foot.textContent = this.lastDs = ds; }
  }
};

/* ======================================================================
   35  TIMED
   A stopwatch/exam-timer aesthetic: a timed test with the day as the
   exam, elapsed since midnight, exact time prominent.
   ====================================================================== */
const timed = {
  id: 'timed', series: 7, title: 'Timed', desc: 'A timed test. The day is the exam.',
  preview(d) {
    const total = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
    const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
    return `${p2(h)}:${p2(m)}:${p2(s)}\nELAPSED`;
  },
  mount(root) {
    root.className = 'clk tmd';
    root.innerHTML = `<div class="tm-head"><span>TIMED EXAMINATION</span><span class="tm-date"></span></div>
      <div class="tm-main">
        <div class="tm-elapsed">
          <div class="tm-ek">ELAPSED</div>
          <div class="tm-ev"></div>
        </div>
        <div class="tm-side">
          <div class="tm-progress">
            <div class="tm-pk">DAY PROGRESS</div>
            <div class="tm-pbar"><i></i></div>
            <div class="tm-pct"></div>
          </div>
          <div class="tm-stats">
            <div class="tm-stat">
              <div class="tm-sk">REMAINING</div>
              <div class="tm-sv tm-rem"></div>
            </div>
            <div class="tm-stat">
              <div class="tm-sk">SECONDS</div>
              <div class="tm-sv tm-secs"></div>
            </div>
          </div>
          <div class="tm-status">
            <span class="tm-led"></span>
            <span>IN PROGRESS</span>
          </div>
        </div>
      </div>
      <p class="caption"><b>Timed.</b> The day is a timed examination. Every second is a question answered. The timer started at midnight. It ends at midnight.</p>`;
    this.date = $('.tm-date', root); this.ev = $('.tm-ev', root);
    this.bar = $('.tm-pbar i', root); this.pct = $('.tm-pct', root);
    this.rem = $('.tm-rem', root); this.secs = $('.tm-secs', root);
    this.lastS = -1;
  },
  frame(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const H = d.getHours(), M = d.getMinutes();
    const ds = `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`;
    if (this.lastDs !== ds) { this.date.textContent = this.lastDs = ds; }
    const total = H * 3600 + M * 60 + sec;
    const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
    this.ev.textContent = `${p2(h)}:${p2(m)}:${p2(s)}`;
    const leftSec = 86400 - total;
    const lh = Math.floor(leftSec / 3600), lm = Math.floor((leftSec % 3600) / 60);
    this.rem.textContent = `${lh}:${p2(lm)}`;
    this.secs.textContent = total.toLocaleString();
    const pct = (total / 86400 * 100);
    this.bar.style.width = pct.toFixed(2) + '%';
    this.pct.textContent = pct.toFixed(1) + '% COMPLETE';
  }
};

/* ======================================================================
   SERIES 08 — multi-model helpers (Tile expansion pattern)
   Each clock mounts Model 1 today; a later Model 2 can sit beside it via
   ?m= / the switcher without replacing Model 1.
   ====================================================================== */
function getClockModel(maxModel = 1, defaultModel = 1) {
  const hashQ = location.hash.includes('?') ? location.hash.split('?')[1] : '';
  const p = new URLSearchParams(location.search + '&' + hashQ);
  const m = parseInt(p.get('m'), 10);
  if (m >= 1 && m <= maxModel) return m;
  return defaultModel;
}
function setClockModel(model) {
  const baseHash = location.hash.split('?')[0];
  history.replaceState(null, '', location.pathname + location.search + baseHash + '?m=' + model);
}
function modelSwitcherHtml(active, maxModel) {
  let html = '<div class="ti-switcher">';
  for (let i = 1; i <= maxModel; i++) {
    html += `<button type="button" class="ti-btn${i === active ? ' active' : ''}" data-m="${i}">M${i}</button>`;
  }
  html += '</div>';
  return html;
}
function bindClockModels(clock, root, maxModel) {
  const btns = root.querySelectorAll('.ti-btn');
  btns.forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const m = parseInt(btn.dataset.m, 10);
      if (m !== clock.model && m >= 1 && m <= maxModel) {
        clock.model = m;
        setClockModel(m);
        root.dataset.model = m;
        clock.mountModel(root);
      }
    });
  });
  clock._keyHandler = e => {
    if (curIdx < 0 || CLOCKS[curIdx] !== clock) return;
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= maxModel && n !== clock.model) {
      clock.model = n;
      setClockModel(n);
      root.dataset.model = n;
      clock.mountModel(root);
    }
  };
  window.addEventListener('keydown', clock._keyHandler);
}

/* ======================================================================
   36  TIME IN YOUR HANDS
   The time held in an open palm — not finger-counted (#23 /hands).
   ====================================================================== */
const inyourhands = {
  id: 'inyourhands', series: 8, title: 'Time in your hands', desc: 'The time, held in an open palm.',
  maxModel: 1,
  preview(d) { return `PALM\n${hms(d)}`; },
  mount(root) {
    this.model = getClockModel(this.maxModel, 1);
    this.root = root;
    root.dataset.model = this.model;
    this.mountModel(root);
  },
  mountModel(root) {
    if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
    if (this.model === 1) this.mountM1(root);
  },
  mountM1(root) {
    root.className = 'clk iyh';
    root.innerHTML = `<div class="iy-stage">
      <div class="iy-label">IN YOUR HANDS</div>
      <div class="iy-palm" aria-hidden="true">
        <div class="iy-fingers">
          <i class="iy-f iy-f1"></i><i class="iy-f iy-f2"></i><i class="iy-f iy-f3"></i><i class="iy-f iy-f4"></i>
        </div>
        <div class="iy-thumb"></div>
        <div class="iy-pad">
          <div class="iy-time"></div>
          <div class="iy-hold">HELD</div>
        </div>
      </div>
    </div>
    <div class="iy-foot">
      ${modelSwitcherHtml(1, this.maxModel)}
      <p class="caption"><b>Time in your hands.</b> Not counted on fingers — held. An open palm carries the exact local time. Model 1.</p>
    </div>`;
    this.time = $('.iy-time', root);
    this.lastS = -1;
    bindClockModels(this, root, this.maxModel);
  },
  unmount() {
    if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
  },
  frame(d) {
    if (this.model === 1) this.frameM1(d);
  },
  frameM1(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    this.time.textContent = hms(d);
  }
};

/* ======================================================================
   37  TIME TO STOP
   A stop-signal moment that still shows live local time — unlike #04 /stop,
   which freezes and catches up.
   ====================================================================== */
const tostop = {
  id: 'tostop', series: 8, title: 'Time to stop', desc: 'A stop signal. Time keeps running.',
  maxModel: 1,
  preview(d) { return `STOP\n${hm(d)}`; },
  mount(root) {
    this.model = getClockModel(this.maxModel, 1);
    this.root = root;
    root.dataset.model = this.model;
    this.mountModel(root);
  },
  mountModel(root) {
    if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
    if (this.model === 1) this.mountM1(root);
  },
  mountM1(root) {
    root.className = 'clk tsp';
    root.innerHTML = `<div class="ts-stage">
      <div class="ts-sign" role="img" aria-label="Stop signal">
        <div class="ts-oct">
          <div class="ts-word">STOP</div>
          <div class="ts-time"></div>
        </div>
      </div>
      <div class="ts-meta">
        <div class="ts-k">SIGNAL</div>
        <div class="ts-v ts-signal">TIME TO STOP</div>
        <div class="ts-live"><span class="ts-led"></span>LIVE · NOT FROZEN</div>
      </div>
    </div>
    <div class="ts-foot">
      ${modelSwitcherHtml(1, this.maxModel)}
      <p class="caption"><b>Time to stop.</b> A stop signal for the moment — the clock itself does not stop. Exact local time, still live. Model 1.</p>
    </div>`;
    this.time = $('.ts-time', root);
    this.led = $('.ts-led', root);
    this.lastS = -1;
    bindClockModels(this, root, this.maxModel);
  },
  unmount() {
    if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
  },
  frame(d) {
    if (this.model === 1) this.frameM1(d);
  },
  frameM1(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    this.time.textContent = hms(d);
    this.led.style.opacity = (0.35 + 0.65 * (sec % 2)).toFixed(2);
  }
};

/* ======================================================================
   38  TIMER
   Kitchen / lab timer driven by real local time — not exam elapsed (#35 /timed).
   ====================================================================== */
const timer = {
  id: 'timer', series: 8, title: 'Timer', desc: 'A kitchen timer set to local time.',
  maxModel: 1,
  preview(d) {
    const left = 60 - d.getSeconds();
    return `${hms(d)}\n${p2(left)}s`;
  },
  mount(root) {
    this.model = getClockModel(this.maxModel, 1);
    this.root = root;
    root.dataset.model = this.model;
    this.mountModel(root);
  },
  mountModel(root) {
    if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
    if (this.model === 1) this.mountM1(root);
  },
  mountM1(root) {
    root.className = 'clk tmr';
    let ticks = '';
    for (let i = 0; i < 60; i++) {
      const big = i % 5 === 0;
      ticks += `<span class="tr-tick${big ? ' big' : ''}" style="--i:${i}"></span>`;
    }
    root.innerHTML = `<div class="tr-head"><span>LAB / KITCHEN TIMER</span><span class="tr-date"></span></div>
      <div class="tr-main">
        <div class="tr-dial" aria-hidden="true">
          <div class="tr-ring">${ticks}</div>
          <div class="tr-face">
            <div class="tr-setk">SET</div>
            <div class="tr-set"></div>
            <div class="tr-needle"></div>
          </div>
        </div>
        <div class="tr-side">
          <div class="tr-block">
            <div class="tr-k">LOCAL TIME</div>
            <div class="tr-time"></div>
          </div>
          <div class="tr-block">
            <div class="tr-k">UNTIL DING</div>
            <div class="tr-left"></div>
          </div>
          <div class="tr-status"><span class="tr-led"></span>COUNTING</div>
        </div>
      </div>
      <div class="tr-foot">
        ${modelSwitcherHtml(1, this.maxModel)}
        <p class="caption"><b>Timer.</b> A kitchen timer driven by the wall clock. Set to the exact local time; the dial tracks the second; ding at the next minute. Model 1.</p>
      </div>`;
    this.date = $('.tr-date', root);
    this.set = $('.tr-set', root);
    this.needle = $('.tr-needle', root);
    this.time = $('.tr-time', root);
    this.left = $('.tr-left', root);
    this.lastS = -1;
    bindClockModels(this, root, this.maxModel);
  },
  unmount() {
    if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
  },
  frame(d) {
    if (this.model === 1) this.frameM1(d);
  },
  frameM1(d) {
    const sec = d.getSeconds();
    const ms = d.getMilliseconds();
    const angle = (sec + ms / 1000) * 6;
    this.needle.style.transform = `rotate(${angle}deg)`;
    if (this.lastS === sec) return;
    this.lastS = sec;
    const ds = `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`;
    if (this.lastDs !== ds) this.date.textContent = this.lastDs = ds;
    const t = hms(d);
    this.set.textContent = t;
    this.time.textContent = t;
    const left = 60 - sec;
    this.left.textContent = left === 60 ? '00s' : p2(left) + 's';
  }
};

/* ======================================================================
   39  TIME CLOCK
   Factory punch clock stamping the live time onto a time card.
   ====================================================================== */
const timeclock = {
  id: 'timeclock', series: 8, title: 'Time clock', desc: 'A punch clock. Live stamp on the card.',
  maxModel: 1,
  preview(d) { return `PUNCH\n${hm(d)}`; },
  mount(root) {
    this.model = getClockModel(this.maxModel, 1);
    this.root = root;
    root.dataset.model = this.model;
    this.mountModel(root);
  },
  mountModel(root) {
    if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
    if (this.model === 1) this.mountM1(root);
  },
  mountM1(root) {
    root.className = 'clk pkc';
    root.innerHTML = `<div class="pk-head"><span>FACTORY TIME CLOCK</span><span class="pk-unit">UNIT 08</span></div>
      <div class="pk-body">
        <div class="pk-machine">
          <div class="pk-display">
            <div class="pk-dk">CURRENT STAMP</div>
            <div class="pk-stamp"></div>
          </div>
          <div class="pk-slot"><span></span></div>
          <div class="pk-status"><span class="pk-led"></span>READY TO PUNCH</div>
        </div>
        <div class="pk-card">
          <div class="pk-card-h">TIME CARD</div>
          <div class="pk-row"><span>EMPLOYEE</span><b>LOCAL</b></div>
          <div class="pk-row"><span>DATE</span><b class="pk-date"></b></div>
          <div class="pk-row"><span>IN</span><b class="pk-in"></b></div>
          <div class="pk-row highlight"><span>NOW</span><b class="pk-now"></b></div>
          <div class="pk-row"><span>SHIFT</span><b class="pk-shift"></b></div>
        </div>
      </div>
      <div class="pk-foot">
        ${modelSwitcherHtml(1, this.maxModel)}
        <p class="caption"><b>Time clock.</b> A factory punch clock. Every second stamps the live local time onto the card. Model 1.</p>
      </div>`;
    this.stamp = $('.pk-stamp', root);
    this.date = $('.pk-date', root);
    this.inEl = $('.pk-in', root);
    this.now = $('.pk-now', root);
    this.shift = $('.pk-shift', root);
    this.led = $('.pk-led', root);
    this.lastS = -1;
    this.punchedIn = null;
    bindClockModels(this, root, this.maxModel);
  },
  unmount() {
    if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
  },
  frame(d) {
    if (this.model === 1) this.frameM1(d);
  },
  frameM1(d) {
    const sec = d.getSeconds();
    if (this.lastS === sec) return;
    this.lastS = sec;
    const t = hms(d);
    this.stamp.textContent = t;
    this.now.textContent = t;
    const ds = `${DAYS[d.getDay()].slice(0, 3).toUpperCase()} ${p2(d.getDate())}/${p2(d.getMonth() + 1)}`;
    if (this.lastDs !== ds) this.date.textContent = this.lastDs = ds;
    if (!this.punchedIn) this.punchedIn = `${p2(d.getHours())}:${p2(d.getMinutes())}`;
    if (this.lastIn !== this.punchedIn) this.inEl.textContent = this.lastIn = this.punchedIn;
    const H = d.getHours();
    const shift = H < 6 ? 'NIGHT' : H < 14 ? 'DAY' : H < 22 ? 'SWING' : 'NIGHT';
    if (this.lastShift !== shift) this.shift.textContent = this.lastShift = shift;
    this.led.style.opacity = (0.4 + 0.6 * Math.abs(Math.sin(sec * Math.PI))).toFixed(2);
  }
};

/* ======================================================================
   40  TIME ADJUSTMENTS
   A calibration panel that settles on the exact local time.
   ====================================================================== */
const adjust = {
  id: 'adjust', series: 8, title: 'Time adjustments', desc: 'Calibration. Settles on exact local time.',
  maxModel: 1,
  preview(d) { return `CAL\n${hms(d)}`; },
  mount(root) {
    this.model = getClockModel(this.maxModel, 1);
    this.root = root;
    root.dataset.model = this.model;
    this.mountModel(root);
  },
  mountModel(root) {
    if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
    if (this.model === 1) this.mountM1(root);
  },
  mountM1(root) {
    root.className = 'clk adj';
    root.innerHTML = `<div class="ad-head"><span>TIME ADJUSTMENTS</span><span class="ad-ref">REF · LOCAL</span></div>
      <div class="ad-main">
        <div class="ad-panel">
          <div class="ad-row">
            <div class="ad-k">OFFSET H</div>
            <div class="ad-bar"><i class="ad-oh"></i></div>
            <div class="ad-v ad-vh">+0.000</div>
          </div>
          <div class="ad-row">
            <div class="ad-k">OFFSET M</div>
            <div class="ad-bar"><i class="ad-om"></i></div>
            <div class="ad-v ad-vm">+0.000</div>
          </div>
          <div class="ad-row">
            <div class="ad-k">OFFSET S</div>
            <div class="ad-bar"><i class="ad-os"></i></div>
            <div class="ad-v ad-vs">+0.000</div>
          </div>
          <div class="ad-row">
            <div class="ad-k">LOCK</div>
            <div class="ad-lock"><span class="ad-led"></span><span class="ad-lockt">SETTLING</span></div>
          </div>
        </div>
        <div class="ad-readout">
          <div class="ad-rk">CALIBRATED TIME</div>
          <div class="ad-time"></div>
          <div class="ad-note">ZERO DRIFT · REFERENCE LOCKED</div>
        </div>
      </div>
      <div class="ad-foot">
        ${modelSwitcherHtml(1, this.maxModel)}
        <p class="caption"><b>Time adjustments.</b> A calibration panel. Offsets settle toward zero; the readout is the exact local time. Model 1.</p>
      </div>`;
    this.oh = $('.ad-oh', root); this.om = $('.ad-om', root); this.os = $('.ad-os', root);
    this.vh = $('.ad-vh', root); this.vm = $('.ad-vm', root); this.vs = $('.ad-vs', root);
    this.lockt = $('.ad-lockt', root); this.led = $('.ad-led', root);
    this.time = $('.ad-time', root);
    this.lastS = -1;
    bindClockModels(this, root, this.maxModel);
  },
  unmount() {
    if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
  },
  frame(d) {
    if (this.model === 1) this.frameM1(d);
  },
  frameM1(d) {
    const sec = d.getSeconds();
    const ms = d.getMilliseconds();
    // Visual "settling" wobble that damps within each second toward exact time
    const phase = ms / 1000;
    const damp = Math.exp(-phase * 6);
    const wobH = Math.sin(phase * TAU * 2 + sec) * 0.012 * damp;
    const wobM = Math.sin(phase * TAU * 3 + sec * 1.7) * 0.028 * damp;
    const wobS = Math.sin(phase * TAU * 5 + sec * 2.3) * 0.08 * damp;
    this.vh.textContent = (wobH >= 0 ? '+' : '−') + Math.abs(wobH).toFixed(3);
    this.vm.textContent = (wobM >= 0 ? '+' : '−') + Math.abs(wobM).toFixed(3);
    this.vs.textContent = (wobS >= 0 ? '+' : '−') + Math.abs(wobS).toFixed(3);
    this.oh.style.width = (50 + wobH * 400).toFixed(1) + '%';
    this.om.style.width = (50 + wobM * 200).toFixed(1) + '%';
    this.os.style.width = (50 + wobS * 80).toFixed(1) + '%';
    const locked = damp < 0.08;
    this.lockt.textContent = locked ? 'LOCKED' : 'SETTLING';
    this.led.style.opacity = locked ? '1' : (0.3 + 0.7 * (1 - damp)).toFixed(2);
    if (this.lastS === sec && this._painted) return;
    this.lastS = sec;
    this._painted = true;
    this.time.textContent = hms(d);
  }
};

/* ======================================================================
   SHELL
   ====================================================================== */
const ALL = [dilation, timecode, html, stop, words, livedie, here, isit, left, wait, money, doyou, machine, inbox, ontime, orama, half, baked, surprise, spent, toupee, precious, hands, crisis, togo, everything, timex, soldier, destiny, tiles, timeis, yours, giveback, itstime, timed, inyourhands, tostop, timer, timeclock, adjust];
ALL.forEach((c, i) => { c.n = i + 1; c.series = c.series || 1; });
const only = parseInt(params.get('series'), 10);
const CLOCKS = only ? ALL.filter(c => c.series === only) : ALL;
const ixView = $('#index'), ckView = $('#clock'), stage = $('#stage'), grid = $('#grid');
let cur = null, curIdx = -1, enteredFromIndex = false;

const mkTile = c => {
  const a = h('a', 'tile');
  a.href = '#/' + c.id;
  a.innerHTML = `<div class="t-n"><span>${p2(c.n)}</span></div><div class="t-prev"></div><div><div class="t-title">${c.title}</div><div class="t-desc">${c.desc}</div></div>`;
  a.addEventListener('click', () => { enteredFromIndex = true; });
  c.tile = $('.t-prev', a);
  return a;
};
const wallTile = (first, label, from, to, qs, desc) => {
  const a = h('a', 'tile wall');
  a.href = `?kiosk=1&cycle=60${qs}#/${first.id}`;
  a.innerHTML = `<div class="t-n"><span>↻</span></div><div class="t-prev">${p2(from)} → ${p2(to)}\nevery 60 s</div><div><div class="t-title">${label}</div><div class="t-desc">${desc}</div></div>`;
  return a;
};
const serHead = (n, name) => { const e = h('div', 'ser'); e.innerHTML = `<b>Series ${p2(n)}</b><span>${name}</span>`; return e; };
const sg = () => { const e = h('div', 'sg'); grid.appendChild(e); return e; };
if (only) {
  const g = sg(); CLOCKS.forEach(c => g.appendChild(mkTile(c)));
} else {
  const s1 = ALL.filter(c => c.series === 1), s2 = ALL.filter(c => c.series === 2), s3 = ALL.filter(c => c.series === 3), s4 = ALL.filter(c => c.series === 4), s5 = ALL.filter(c => c.series === 5), s6 = ALL.filter(c => c.series === 6), s7 = ALL.filter(c => c.series === 7), s8 = ALL.filter(c => c.series === 8);
  grid.appendChild(serHead(1, 'Uneven, framed, coded, frozen, spoken'));
  let g = sg(); s1.forEach(c => g.appendChild(mkTile(c)));
  g.appendChild(wallTile(s1[0], 'Wall mode · 01', 1, 5, '&series=1', 'Series 01 in turn, no controls. For the Raspberry Pi.'));
  grid.appendChild(serHead(2, 'Dial, map, answer, countdown, queue'));
  g = sg(); s2.forEach(c => g.appendChild(mkTile(c)));
  g.appendChild(wallTile(s2[0], 'Wall mode · 02', 6, 10, '&series=2', 'Series 02 in turn, no controls. For the Raspberry Pi.'));
  grid.appendChild(serHead(3, 'Meter, question, control, package, schedule'));
  g = sg(); s3.forEach(c => g.appendChild(mkTile(c)));
  g.appendChild(wallTile(s3[0], 'Wall mode · 03', 11, 15, '&series=3', 'Series 03 in turn, no controls. For the Raspberry Pi.'));
  grid.appendChild(serHead(4, 'Widescreen, halves, oven, surprise, ledger'));
  g = sg(); s4.forEach(c => g.appendChild(mkTile(c)));
  g.appendChild(wallTile(s4[0], 'Wall mode · 04', 16, 20, '&series=4', 'Series 04 in turn, no controls. For the Raspberry Pi.'));
  grid.appendChild(serHead(5, 'Hairpiece, jewel, gesture, alert, departure'));
  g = sg(); s5.forEach(c => g.appendChild(mkTile(c)));
  g.appendChild(wallTile(s5[0], 'Wall mode · 05', 21, 25, '&series=5', 'Series 05 in turn, no controls. For the Raspberry Pi.'));
  grid.appendChild(serHead(6, 'Index, parody, drill, quest, tiles'));
  g = sg(); s6.forEach(c => g.appendChild(mkTile(c)));
  g.appendChild(wallTile(s6[0], 'Wall mode · 06', 26, 30, '&series=6', 'Series 06 in turn, no controls. For the Raspberry Pi.'));
  grid.appendChild(serHead(7, 'Sentence, gift, refund, announcement, exam'));
  g = sg(); s7.forEach(c => g.appendChild(mkTile(c)));
  g.appendChild(wallTile(s7[0], 'Wall mode · 07', 31, 35, '&series=7', 'Series 07 in turn, no controls. For the Raspberry Pi.'));
  grid.appendChild(serHead(8, 'Palm, signal, timer, punch, calibration'));
  g = sg(); s8.forEach(c => g.appendChild(mkTile(c)));
  g.appendChild(wallTile(s8[0], 'Wall mode · 08', 36, 40, '&series=8', 'Series 08 in turn, no controls. For the Raspberry Pi.'));
  g = sg(); g.classList.add('one');
  const all = wallTile(ALL[0], 'Wall mode · all forty', 1, 40, '', 'All series in turn, every 60 seconds.');
  all.classList.add('wide'); g.appendChild(all);
}

function show(idx, dir = 0) {
  if (cur && cur.unmount) cur.unmount();
  cur = CLOCKS[idx]; curIdx = idx;
  const root = h('div'); stage.replaceChildren(root);
  cur.mount(root);
  $('#c-title').innerHTML = `<span>${p2(cur.n)}</span>${cur.title}`;
  $('#c-count').textContent = `${idx + 1}/${CLOCKS.length}`;
  document.title = cur.title + ' · Time.';
  root.animate && root.animate([{ opacity: 0, transform: `translateX(${dir * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.7,.2,1)' });
  requestAnimationFrame(() => { cur.resize && cur.resize(); });
}

function route() {
  const id = location.hash.replace(/^#\/?/, '').split('?')[0];
  const idx = CLOCKS.findIndex(c => c.id === id);
  if (idx < 0) {
    if (cur && cur.unmount) cur.unmount();
    cur = null; curIdx = -1; stage.replaceChildren();
    ckView.hidden = true; ixView.hidden = false; document.title = 'Time. Screen clocks';
    releaseWake();
  } else {
    const dir = curIdx < 0 ? 0 : (idx > curIdx ? 1 : -1);
    ixView.hidden = true; ckView.hidden = false;
    if (idx !== curIdx) show(idx, dir);
    requestWake(); poke();
  }
}
function go(delta) {
  if (curIdx < 0) return;
  const n = (curIdx + delta + CLOCKS.length) % CLOCKS.length;
  location.replace('#/' + CLOCKS[n].id);
}
function toIndex() { if (enteredFromIndex && history.length > 1) history.back(); else location.replace('#/'); }
$('#back').addEventListener('click', e => { e.preventDefault(); toIndex(); });
window.addEventListener('hashchange', route);

/* fullscreen */
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
function toggleFS() {
  const de = document.documentElement;
  if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else { const r = de.requestFullscreen || de.webkitRequestFullscreen; if (r) { const p = r.call(de, { navigationUI: 'hide' }); p && p.catch && p.catch(() => {}); } }
}
$('#fs').addEventListener('click', e => { e.stopPropagation(); toggleFS(); });
['pointerdown', 'pointerup'].forEach(t => $('#chrome').addEventListener(t, e => e.stopPropagation()));

/* chrome auto-hide */
let idleT;
function poke() { ckView.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => ckView.classList.add('idle'), 2600); }
ckView.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') poke(); });

/* gestures: swipe to switch, tap for fullscreen */
let g0 = null;
ckView.addEventListener('pointerdown', e => { g0 = { x: e.clientX, y: e.clientY, t: performance.now() }; poke(); });
ckView.addEventListener('pointerup', e => {
  if (!g0) return;
  const dx = e.clientX - g0.x, dy = e.clientY - g0.y, dt = performance.now() - g0.t; g0 = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) { go(dx < 0 ? 1 : -1); return; }
  if (Math.hypot(dx, dy) < 10 && dt < 350 && cur && !cur.holdToStop) toggleFS();
});
ckView.addEventListener('pointercancel', () => { g0 = null; });

/* keys */
window.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (curIdx < 0) {
    if (e.key === 'ArrowRight' || e.key === 'Enter') location.hash = '#/' + CLOCKS[0].id;
    return;
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') { go(1); poke(); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') { go(-1); poke(); }
  else if (e.key === 'f' || e.key === 'F') toggleFS();
  else if (e.key === 'Escape' && !fsEl()) toIndex();
  else if (e.key === 'Backspace') toIndex();
});

/* wake lock */
let wake = null;
async function requestWake() {
  try { if ('wakeLock' in navigator && !wake && document.visibilityState === 'visible') { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (_) { wake = null; }
}
function releaseWake() { if (wake) { wake.release().catch(() => {}); wake = null; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && curIdx >= 0) requestWake(); });

/* resize */
let rzT;
window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => cur && cur.resize && cur.resize(), 60); });

/* kiosk / cycle for a wall display: ?kiosk=1&cycle=60 */
if (params.get('kiosk')) document.body.classList.add('kiosk');
const cycle = parseFloat(params.get('cycle'));
if (cycle > 0) {
  if (curIdx < 0 && !location.hash.replace(/^#\/?/, '')) location.replace('#/' + CLOCKS[0].id);
  setInterval(() => go(1), Math.max(5, cycle) * 1000);
}

/* one loop for everything */
let lastPrev = 0;
function loop() {
  const d = new Date();
  if (cur) { try { cur.frame(d); } catch (err) { console.error(err); } }
  else if (!ixView.hidden && d - lastPrev > 40) {
    lastPrev = +d;
    for (const c of CLOCKS) { const t = c.preview(d); if (c.tile.textContent !== t) c.tile.textContent = t; }
  }
  requestAnimationFrame(loop);
}
route();
requestAnimationFrame(loop);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  let swUpdateThrottle = 0;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const checkUpdate = () => {
      const now = Date.now();
      if (now - swUpdateThrottle > 60000) { swUpdateThrottle = now; reg.update().catch(() => {}); }
    };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });
    window.addEventListener('hashchange', checkUpdate);
  }).catch(() => {});
  let swReloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!swReloaded) { swReloaded = true; location.reload(); }
  });
}
})();
