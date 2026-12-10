// Sky & Sri Lankan Regional Landscape Engine (driven by server Colombo clock)
const SKY_L = [
  [0, '#b8c3e6', '#dce1f5'], [4.5, '#b8c3e6', '#dce1f5'],
  [5.5, '#f6b89e', '#fde1b8'], [6.5, '#8ecae6', '#ffe8b5'],
  [8, '#5ea8e6', '#bce0fd'], [12, '#4a98e0', '#b5dcfa'],
  [16, '#64aae6', '#ffe9c2'], [17.5, '#f59e6c', '#ffd4a3'],
  [18.25, '#d96b66', '#f7b288'], [19, '#5c4b8a', '#b37599'],
  [19.75, '#252d52', '#475280'], [24, '#b8c3e6', '#dce1f5']
];
const SKY_D = [
  [0, '#070b17', '#131b33'], [4.5, '#070b17', '#131b33'],
  [5.5, '#1b2242', '#6e3f35'], [6.5, '#263561', '#a86228'],
  [8, '#14334d', '#22526b'], [12, '#153954', '#265c78'],
  [16, '#14334d', '#22526b'], [17.5, '#2e2952', '#9e5c2b'],
  [18.25, '#2a1f45', '#964022'], [19, '#171436', '#4c2252'],
  [19.75, '#090e1f', '#151e3d'], [24, '#070b17', '#131b33']
];

const skyMix = (a, b, t) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

const Sky = {
  off: 0, pv: null, el: null, pd: null,
  fx() {
    const f = Settings.s.fx || 'soft';
    return f == 'show' && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'soft' : f;
  },
  dark() {
    const m = Settings.s.mode;
    return m == 'dark' || (m == 'system' && !!window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  },
  now() { return new Date(Date.now() + this.off); },
  hour() {
    if (this.pv != null) return this.pv;
    const p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(this.now()).forEach(x => p[x.type] = x.value);
    return +p.hour + +p.minute / 60;
  },
  phase(h) { return h >= 5 && h < 7.5 ? 'Sunrise' : h >= 7.5 && h < 16.5 ? 'Daylight' : h >= 16.5 && h < 19.25 ? 'Sunset' : 'Night'; },
  greet() {
    const sn = typeof Season !== 'undefined' ? Season.cur() : null;
    if (sn && sn.greeting) return esc(sn.greeting);
    const h = this.hour();
    return h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : h >= 17 && h < 21 ? 'Good evening' : 'Good night';
  },
  grad(pal, h) {
    let i = 0;
    while (i < pal.length - 2 && h >= pal[i + 1][0]) i++;
    const a = pal[i], b = pal[i + 1], t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
    return [skyMix(a[1], b[1], t), skyMix(a[2], b[2], t)];
  },
  moonPhase(d) {
    const S = 29.530588853, days = (d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5;
    return (((days % S) + S) % S) / S;
  },
  moonSvg(p, gold, dark) {
    const th = 2 * Math.PI * (p < .5 ? p : 1 - p), c = Math.cos(th), rx = (50 * Math.abs(c)).toFixed(1), fill = gold ? '#ffe08a' : '#f6f1d8';
    return `<svg viewBox="0 0 100 100" style="${p >= .5 ? 'transform:scaleX(-1)' : ''}"><circle cx="50" cy="50" r="49" fill="rgba(255,255,255,${dark ? .12 : .35})" stroke="rgba(120,120,170,.35)" stroke-width="2"/><path d="M50 0A50 50 0 0 1 50 100A${rx} 50 0 0 ${c > 0 ? 0 : 1} 50 0Z" fill="${fill}"/></svg>`;
  },
  mobile() { return window.innerWidth < 1024; },
  // Desktop keeps its original arc. On phones the sky fills the whole screen: the sun climbs to the
  // middle and the moon to the top, and both sink BEHIND the hills at the bottom when they rise/set.
  arc(t, top) {
    const s = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
    if (!this.mobile()) return { x: Math.max(-6, Math.min(106, t * 100)), y: 74 - 46 * s };
    return { x: Math.max(2, Math.min(98, 6 + t * 88)), y: 90 - (90 - top) * s };
  },
  fade(t) { return Math.max(0, Math.min(1, (t + .08) / .08, (1.08 - t) / .08)); },
  night(h) { return h >= 19.3 || h <= 4.9 ? 1 : h <= 5.8 ? (5.8 - h) / .9 : h >= 18.4 ? (h - 18.4) / .9 : 0; },
  regionType() {
    const reg = (typeof Auth !== 'undefined' && Auth.S && Auth.S.region ? Auth.S.region : (Auth.b && Auth.b.region ? Auth.b.region : 'Kandy')).toLowerCase();
    if (reg.includes('anuradhapura') || reg.includes('north')) return 'anuradhapura';
    if (reg.includes('badulla') || reg.includes('uva') || reg.includes('nuwara')) return 'badulla';
    if (reg.includes('matale')) return 'matale';
    return 'kandy';
  },
  landscapeSvg(dark, n) {
    const type = this.regionType();
    const cFar = dark ? '#1a2744' : (n > 0.4 ? '#3c4a75' : '#6c96c4');
    const cMid = dark ? '#131d36' : (n > 0.4 ? '#2b3659' : '#4a77a8');
    const cNear = dark ? '#0b1121' : (n > 0.4 ? '#1b233d' : '#2d5582');
    const cWater = dark ? '#0e182e' : (n > 0.4 ? '#253257' : '#5893c9');
    const palm = (x, y, s, rot = 0) => `<g transform="translate(${x},${y}) scale(${s}) rotate(${rot})" fill="${cNear}">
      <path d="M-2,0 Q-5,-26 0,-52 L3,-52 Q-1,-26 2,0 Z"/>
      <path d="M1,-52 C-14,-62 -28,-54 -34,-42 C-22,-48 -10,-48 1,-49 Z"/>
      <path d="M1,-52 C16,-62 30,-54 36,-42 C24,-48 12,-48 1,-49 Z"/>
      <path d="M1,-52 C-18,-52 -32,-38 -36,-24 C-24,-34 -12,-40 1,-48 Z"/>
      <path d="M1,-52 C20,-52 34,-38 38,-24 C26,-34 14,-40 1,-48 Z"/>
      <path d="M1,-52 C-6,-68 8,-68 1,-52 Z"/>
    </g>`;

    let landmark = '';
    if (type === 'anuradhapura') {
      // Iconic white Ruwanwelisaya Dagoba dome & spire
      const stupaFill = dark ? '#2a3759' : '#f4f6fa';
      const stupaShade = dark ? '#1e2842' : '#dce3f0';
      landmark = `<g transform="translate(560,152)">
        <rect x="-56" y="24" width="112" height="10" rx="2" fill="${stupaShade}"/>
        <rect x="-48" y="16" width="96" height="8" rx="2" fill="${stupaFill}"/>
        <path d="M-42,16 A42,40 0 0,1 42,16 Z" fill="${stupaFill}"/>
        <path d="M0,-24 A42,40 0 0,1 42,16 L0,16 Z" fill="${stupaShade}" opacity="0.45"/>
        <rect x="-8" y="-31" width="16" height="8" fill="${stupaFill}"/>
        <polygon points="-5,-31 5,-31 0,-54" fill="#f5b841"/>
      </g>`;
    } else if (type === 'badulla') {
      // Layered tea plantation terraces
      landmark = `<path d="M0,168 Q180,145 380,166 T800,158 L800,220 L0,220 Z" fill="${cMid}"/>
        <path d="M30,178 Q210,162 420,180" fill="none" stroke="${dark ? '#23355c' : '#6999c9'}" stroke-width="2" opacity="0.5"/>
        <path d="M120,188 Q340,170 590,186" fill="none" stroke="${dark ? '#23355c' : '#6999c9'}" stroke-width="2" opacity="0.45"/>`;
    } else if (type === 'matale') {
      // Knuckles mountain range sharp ridges
      landmark = `<polygon points="180,175 290,98 395,168 490,108 610,175" fill="${cFar}"/>`;
    } else {
      // Kandy Hills + Kandyan lakeside pavilion silhouette
      landmark = `<g transform="translate(585,164)">
        <rect x="-24" y="6" width="48" height="14" fill="${cNear}"/>
        <polygon points="-32,6 0,-8 32,6" fill="${cNear}"/>
        <polygon points="-20,-4 0,-15 20,-4" fill="${cNear}"/>
      </g>`;
    }

    return `<svg class="landscape-svg" viewBox="0 0 800 220" preserveAspectRatio="none">
      <path d="M0,155 Q140,105 310,145 T640,125 T800,148 L800,220 L0,220 Z" fill="${cFar}"/>
      ${landmark}
      <path d="M0,172 Q220,138 440,168 T800,155 L800,220 L0,220 Z" fill="${cMid}"/>
      <path d="M0,186 Q320,176 800,188 L800,220 L0,220 Z" fill="${cWater}"/>
      <path d="M0,192 Q180,175 370,196 L370,220 L0,220 Z" fill="${cNear}"/>
      <path d="M470,202 Q640,176 800,192 L800,220 L470,220 Z" fill="${cNear}"/>
      ${palm(72, 195, 0.85, -5)}
      ${palm(118, 198, 0.65, 7)}
      ${palm(715, 196, 0.9, 4)}
      ${palm(755, 200, 0.6, -8)}
      <g class="birds" opacity="${n > 0.5 ? 0 : 0.72}" stroke="${cNear}" stroke-width="2" fill="none" stroke-linecap="round">
        <path d="M220,76 Q226,70 232,76 Q238,70 244,76"/>
        <path d="M254,64 Q259,59 264,64 Q269,59 274,64"/>
        <path d="M238,88 Q242,84 246,88 Q250,84 254,88"/>
      </g>
    </svg>`;
  },
  toggleHtml() {
    const isDark = this.dark();
    return `<button id="skyModeBtn" class="sky-toggle ${isDark ? 'is-dark' : ''}" onclick="Settings.toggleMode()" title="Switch Light / Dark theme" aria-label="Toggle Light or Dark mode">
      <span class="st-icon">${isDark ? ICO.moon() : ICO.sun()}</span>
      <span class="st-lbl">${isDark ? 'Night' : 'Day'}<span class="st-more"> Mode</span></span>
    </button>`;
  },
  calc() {
    const h = this.hour(), dark = this.dark(), [a, b] = this.grad(dark ? SKY_D : SKY_L, h);
    const sT = (h - 6.17) / 12, mT = ((h - 18.17 + 24) % 24) / 12, n = this.night(h);
    const alt = Math.sin(Math.PI * Math.min(1, Math.max(0, sT)));
    const sc = alt < .5 ? skyMix('#ff8a3d', '#ffc94d', alt / .5) : skyMix('#ffc94d', '#fff3b0', (alt - .5) / .5);
    const sea = typeof Season !== 'undefined' ? Season.cur() : null, poya = !!(sea && sea.effect == 'poya');
    const mp = poya ? .5 : this.moonPhase(this.now());
    return {
      h, dark, a, b, n,
      sun: { ...this.arc(sT, 40), o: this.fade(sT) * (dark ? .9 : 1), c: sc },
      moon: { ...this.arc(mT, 11), o: mT >= 0 && mT <= 1 ? this.fade(mT) * .95 : 0, svg: this.moonSvg(mp, poya, dark), poya },
      stars: n * (dark ? 1 : .25),
      clouds: (1 - n) * (dark ? .25 : .8)
    };
  },
  render() {
    if (!this.el) return;
    if (typeof Winter !== 'undefined') Winter.update();
    const f = this.fx();
    this.el.className = (f == 'off' ? 'off' : '') + (f == 'show' ? ' show' : '') + (this.isHero ? ' hero' : ' compact') + (this.el.className.includes('live') ? ' live' : '');
    if (f == 'off') return;
    const s = this.calc();
    this.el.style.cssText = `--sa:${s.a};--sb:${s.b}`;
    // light mode + dark sky (evening): text that sits directly on the sky turns white
    const lum = h => { const p = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) / 255; };
    const root = document.documentElement.style;
    if (!s.dark && (lum(s.a) + lum(s.b)) / 2 < .45) root.setProperty('--sky-ink', '#ffffff'); else root.removeProperty('--sky-ink');
    const q = x => this.el.querySelector(x);
    const sun = q('.sun'), moon = q('.moon');
    sun.style.cssText = `left:${s.sun.x}%;top:${s.sun.y}%;opacity:${s.sun.o};--c:${s.sun.c};--g:${s.sun.c}73`;
    moon.style.cssText = `left:${s.moon.x}%;top:${s.moon.y}%;opacity:${s.moon.o};width:${s.moon.poya ? 58 : 44}px;height:${s.moon.poya ? 58 : 44}px`;
    moon.innerHTML = s.moon.svg;
    const lscape = q('.landscape-wrap');
    if (lscape) lscape.innerHTML = this.landscapeSvg(s.dark, s.n);
    if (typeof Season !== 'undefined') Season.draw(this.el);
    q('.stars').style.opacity = s.stars;
    this.el.querySelectorAll('.cloud').forEach(c => c.style.opacity = f == 'show' ? s.clouds : 0);
    const l = document.getElementById('pvl');
    if (l) l.textContent = `Preview time ${String(Math.floor(s.h)).padStart(2, '0')}:${String(Math.round((s.h % 1) * 60) % 60).padStart(2, '0')} - ${this.phase(s.h)} - ${s.dark ? 'Dark' : 'Light'} mode`;
    const sv = document.getElementById('pvs');
    if (sv) sv.textContent = 'Season: ' + ((Season.cur() || {}).name || 'none');
  },
  dateStr() {
    if (this.pd) return this.pd;
    const p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(this.now()).forEach(x => p[x.type] = x.value);
    return `${p.year}-${p.month}-${p.day}`;
  },
  async sync() {
    try {
      const x = await DB.rpc('server_now', {}), ms = Date.parse(x);
      if (!isNaN(ms)) this.off = ms - Date.now();
    } catch (e) {}
  },
  pulse() {
    if (this.fx() != 'show' || !this.el) return;
    this.el.classList.add('live');
    clearTimeout(this.lt);
    this.lt = setTimeout(() => this.el.classList.remove('live'), 9000);
  },
  sweep() {
    if (!this.el || this.fx() == 'off') return;
    const s = document.createElement('div');
    s.className = 'sweep';
    const n = this.night(this.hour());
    s.style.cssText = '--sw:' + (n > .5 ? 'rgba(170,190,255,.35)' : this.phase(this.hour()) == 'Sunset' ? 'rgba(255,170,110,.5)' : 'rgba(255,255,255,.6)');
    this.el.appendChild(s);
    setTimeout(() => s.remove && s.remove(), 1700);
  },
  screen() {
    const app = document.querySelector('#app');
    this.isHero = !!(app && app.querySelector('.hero-screen'));
    this.render();
    if (this.isHero) this.pulse();
  },
  preview(h) { this.pv = h; this.render(); },
  setMode(m) {
    Settings.s.mode = m;
    localStorage.setItem('cb_set', JSON.stringify(Settings.s));
    Settings.apply();
    if (typeof Admin !== 'undefined' && Admin.preview) Admin.preview();
  },
  start() {
    if (this.el) return;
    const el = document.getElementById('sky') || document.createElement('div');
    el.id = 'sky';
    el.innerHTML = '<div class="stars">' + [...Array(30)].map((_, i) => {
      const r = k => ((i * k * 9301 + 49297) % 233280) / 233280;
      return `<i style="left:${(r(3) * 100).toFixed(1)}%;top:${(r(7) * 52).toFixed(1)}%;width:${(1 + (i % 3) * .7).toFixed(1)}px;height:${(1 + (i % 3) * .7).toFixed(1)}px;animation-delay:${(i % 7) * .45}s"></i>`;
    }).join('') + '<span class="shooting-star"></span></div><b class="cloud c1"></b><b class="cloud c2"></b><div class="season"></div><div class="sun"></div><div class="moon"></div><div class="landscape-wrap"></div>';
    if (!el.parentNode) document.body.prepend(el);
    this.el = el;
    this.render();
    this.sync().then(() => this.render());
    if (typeof Season !== 'undefined') Season.load().then(() => this.render());
    setInterval(() => this.render(), 60000);
    let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => this.render(), 150); });
    setInterval(() => { this.sync(); if (typeof Season !== 'undefined') Season.load(); }, 600000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.sync().then(() => this.render()); });
    if (window.matchMedia) try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.render()); } catch (e) {}
    const appEl = document.querySelector('#app');
    if (window.MutationObserver && appEl) new MutationObserver(() => this.screen()).observe(appEl, { childList: true });
  }
};

Object.assign(Admin, {
  preview() {
    Lang.redraw = null;
    const h = Sky.pv ?? Sky.hour(), d = Sky.dark();
    const b = (l, v) => `<button class="btn" style="text-align:center" onclick="Sky.preview(${v})">${l}</button>`;
    Sky.pv = h;
    view(`<div class="hero-screen"><div class="top"><h1>Preview looks</h1><button class="btn" style="width:auto" onclick="Sky.preview(null);Sky.pd=null;Admin.up()">${t('back')}</button></div>
    <div class="card-solid" style="margin-top:140px">
      <p id="pvl" style="font-weight:600;margin-top:0"></p>
      <input type="range" min="0" max="23.75" step="0.25" value="${h}" oninput="Sky.preview(+this.value)">
      <label>Preview date (seasons and festivals)</label>
      <input type="date" value="${Sky.pd || Sky.dateStr()}" onchange="Sky.pd=this.value||null;Sky.render()">
      <p id="pvs" style="font-weight:600"></p>
      <div class="grid" style="grid-template-columns:1fr 1fr">${b('Sunrise (06:15)', 6.25)}${b('Daylight (12:00)', 12)}${b('Sunset (18:15)', 18.25)}${b('Night (22:00)', 22)}</div>
      <h2>Appearance</h2>
      <div class="seg"><button class="${d ? '' : 'on'}" onclick="Sky.setMode('light')">Light</button><button class="${d ? 'on' : ''}" onclick="Sky.setMode('dark')">Dark</button></div>
    </div></div>`);
    Sky.screen();
  }
});
