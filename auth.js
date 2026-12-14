const Haptic = {
  el: null,
  tick(ms = 8) {
    if (Settings.s.haptic === 'off') return;
    try {
      if (navigator.vibrate) { navigator.vibrate(ms); return; }
      // iPhone Safari (iOS 17.4+): toggling a hidden switch gives a light tap (best effort)
      if (!this.el) {
        const l = document.createElement('label');
        l.setAttribute('aria-hidden', 'true');
        l.style.cssText = 'position:fixed;left:-99px;top:-99px;opacity:0;pointer-events:none';
        l.innerHTML = '<input type="checkbox" switch>';
        document.body.appendChild(l);
        this.el = l;
      }
      this.el.click();
    } catch (e) {}
  }
};

// Horizontally scrollable date strip: 1st of the month -> today, with scroll tick sound + vibration
const DateStrip = {
  keep: null, idx: -1, last: 0,
  month: d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
  near(el, items) {
    const c = el.scrollLeft + el.clientWidth / 2;
    let best = 0, bd = 1e9;
    items.forEach((b, i) => { const d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - c); if (d < bd) { bd = d; best = i; } });
    return best;
  },
  init() {
    const el = document.getElementById('dstrip');
    if (!el) return;
    const items = [...el.querySelectorAll('.dbtn')];
    const sel = el.querySelector('.dbtn.on') || items[items.length - 1];
    if (this.keep != null) el.scrollLeft = this.keep;
    else if (sel) el.scrollLeft = sel.offsetLeft - (el.clientWidth - sel.offsetWidth) / 2;
    this.keep = null;
    this.idx = this.near(el, items);
    let raf = 0;
    el.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; this.onScroll(el, items); });
    }, { passive: true });
    el.addEventListener('wheel', e => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = el.scrollWidth - el.clientWidth;
      if ((e.deltaY > 0 && el.scrollLeft < max) || (e.deltaY < 0 && el.scrollLeft > 0)) {
        el.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }, { passive: false });
  },
  onScroll(el, items) {
    const i = this.near(el, items);
    if (i === this.idx) return;
    this.idx = i;
    const m = document.getElementById('stripMonth');
    if (m && items[i]) m.textContent = this.month(items[i].dataset.d);
    this.feel();
  },
  feel() {
    const n = Date.now();
    if (n - this.last < 35) return;
    this.last = n;
    Haptic.tick(6);
    if (typeof Sound !== 'undefined' && Sound.on() && Sound.ctx) Sound.tone(1500, .02, .035);
  },
  pick(x, center) {
    const el = document.getElementById('dstrip');
    this.keep = center || !el ? null : el.scrollLeft;
    Haptic.tick(12);
    if (typeof Sound !== 'undefined') Sound.tick();
    Auth.home(x);
  },
  today() {
    const el = document.getElementById('dstrip');
    if (!el) return;
    const b = el.querySelector('[data-d="' + Auth.today + '"]');
    if (b && !b.disabled && Auth.date !== Auth.today) return this.pick(Auth.today, true);
    el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
  }
};

const Auth = {
  S: null, secret: null, pass: null, date: null, tab: 'home',
  renderNav(active) {
    this.tab = active || this.tab;
    const nav = document.getElementById('nav');
    if (!nav) return;
    if (!this.S) { nav.innerHTML = ''; nav.style.display = 'none'; return; }
    nav.style.display = '';
    const nm = this.S.branch_name || '';
    const brand = (nm.match(/\d{2,}/) || [nm.split(/\s+/).map(w => w[0]).join('').slice(0, 3).toUpperCase() || 'Rs'])[0];
    const items = [
      { id: 'home', label: 'Home', ico: ICO.home(), fn: 'Auth.home()' },
      { id: 'exp', label: t('exp'), ico: ICO.exp(), fn: 'Expenses.screen()' },
      { id: 'sales', label: t('sales'), ico: ICO.sales(), fn: 'Sales.screen()' },
      { id: 'set', label: t('set'), ico: ICO.set(), fn: 'Admin.screen()' }
    ];
    nav.innerHTML = `
      <div class="nav-brand" title="${esc(this.S.branch_name)}">${esc(brand)}</div>
      <div class="nav-items">
        ${items.map(it => `<button class="nav-btn ${this.tab === it.id ? 'active' : ''}" onclick="${it.fn}">
          <span class="nav-ico">${it.ico}</span>
          <span class="nav-lbl">${it.label}</span>
          <span class="nav-dot"></span>
        </button>`).join('')}
      </div>
      <button class="nav-btn nav-out" onclick="Auth.logout()" title="${t('logout')}">
        <span class="nav-ico">${ICO.logout()}</span>
        <span class="nav-lbl">${t('logout')}</span>
      </button>`;
  },
  heroHeader(greet, title, sub) {
    return `<div class="hero-head">
      <div class="hero-text">
        <span class="hero-greet">${greet}</span>
        <h1 class="hero-title">${esc(title)}</h1>
        ${sub ? `<span class="hero-sub">${sub}</span>` : ''}
      </div>
      ${Sky.toggleHtml()}
    </div>`;
  },
  async show() {
    Lang.redraw = null;
    this.renderNav(null);
    view(`<div class="hero-screen">${this.heroHeader(Sky.greet(), t('title'), 'Select your region to sign in')}
      <div class="float-card"><p>${t('loading')}</p></div></div>`);
    try { this.all = await DB.branches(); }
    catch (e) {
      return view(`<div class="hero-screen">${this.heroHeader(Sky.greet(), t('title'), '')}
        <div class="float-card"><p class="err">${e.message}. ${t('loadFail')}</p></div></div>`);
    }
    const regions = [...new Set(this.all.map(b => b.region))];
    view(`<div class="hero-screen">
      ${this.heroHeader(Sky.greet(), t('title'), t('region'))}
      <div class="float-card">
        <div class="grid">${regions.map(r => `<button class="btn" onclick="Auth.pickRegion('${r}')">
          <span style="display:flex;align-items:center;justify-content:space-between">
            <span style="display:flex;align-items:center;gap:10px">${ICO.pin()} <b>${r}</b></span>
            ${ICO.chev()}
          </span>
        </button>`).join('')}</div>
      </div>
    </div>`);
  },
  pickRegion(r) {
    this.b = { region: r };
    Sky.render();
    view(`<div class="hero-screen">
      ${this.heroHeader(Sky.greet(), r, t('branchIn', r))}
      <div class="float-card">
        <div class="grid">${this.all.filter(b => b.region == r).map(b => `<button class="btn" onclick="Auth.pickBranch('${b.branch_code}')">
          <span style="display:flex;align-items:center;justify-content:space-between">
            <b>${b.branch_name}</b>
            ${ICO.chev()}
          </span>
        </button>`).join('')}</div>
        <p style="margin-bottom:0"><button class="btn" style="text-align:center" onclick="Auth.show()">${t('back')}</button></p>
      </div>
    </div>`);
  },
  pickBranch(code) {
    this.b = this.all.find(x => x.branch_code == code);
    Sky.render();
    view(`<div class="hero-screen">
      ${this.heroHeader(Sky.greet(), this.b.branch_name, this.b.region)}
      <div class="float-card">
        <label>${t('pass')}</label>
        <div style="display:flex;gap:8px">
          <input id="pw" type="password" autocomplete="off" placeholder="••••••">
          <button class="btn" style="width:96px;text-align:center" onclick="const p=$('#pw');p.type=p.type=='password'?'text':'password'">${t('show')}</button>
        </div>
        <p class="err" id="err"></p>
        <button class="btn pri" id="go" onclick="Auth.login()">${t('login')}</button>
        <p style="margin-bottom:0"><button class="btn" style="text-align:center" onclick="Auth.pickRegion('${this.b.region}')">${t('back')}</button></p>
      </div>
    </div>`);
    $('#pw').addEventListener('keydown', e => e.key == 'Enter' && Auth.login());
  },
  async login() {
    const pw = $('#pw').value;
    $('#go').disabled = true;
    try {
      const s = await DB.rpc('verify_branch_login', { p_branch_code: this.b.branch_code, p_passcode: pw });
      if (!s) {
        Sound.error();
        FX.shake($('#pw'));
        $('#err').textContent = t('wrong');
        $('#go').disabled = false;
        return;
      }
      this.S = s;
      this.secret = s.apps_script_secret;
      this.pass = pw;
      this.date = null;
      this.persist();
      Idle.reset();
      FX.welcome(s.branch_name);
      Sky.sweep();
      await this.home();
    } catch (e) {
      $('#err').textContent = e.message;
      $('#go').disabled = false;
    }
  },
  async home(pick) {
    Lang.redraw = null;
    this.renderNav('home');
    const td = await DB.rpc('server_today', {});
    this.today = td;
    this.cats = await DB.categories();
    const B = this.S.branch_code;
    // Date strip runs from the 1st of this month (or the last 7 days, whichever reaches further back) up to today
    const first = td.slice(0, 8) + '01', s7 = addDays(td, -6), start = first < s7 ? first : s7;
    const days = [];
    for (let x = start; x <= td; x = addDays(x, 1)) days.push(x);
    const hist = await DB.rpc('get_history', { p_branch: B, p_pass: this.pass, p_days: days.length });
    const locked = new Set(hist.filter(r => r.is_locked).map(r => r.entry_date));
    const saved = new Set(hist.map(r => r.entry_date));
    if (pick) this.date = pick;
    if (!this.date || !days.includes(this.date)) this.date = [...days].reverse().find(d => !locked.has(d)) || td;
    this.day = await DB.rpc('get_entry', { p_branch: B, p_pass: this.pass, p_date: this.date });
    this.persist();
    this.contacts = (await DB.rpc('get_contacts', { p_branch: B, p_pass: this.pass }).catch(() => [])) || [];

    const d = this.day, pend = d.id && !d.synced_to_sheet;
    const wd = s => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });
    const dn = s => Number(s.slice(8));
    const hasExp = Number(d.total_expenses || 0) > 0;
    const hasSales = Boolean(d.is_locked || Number(d.pos_cash_sale || 0) > 0);
    const isSynced = Boolean(d.id && d.synced_to_sheet);
    const savedTime = d.last_saved ? colTime(d.last_saved, { hour: 'numeric', minute: '2-digit' }) : 'Not saved yet';

    const long = s => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    const nEnt = Object.values(d.expenses_json || {}).filter(v => Number(v) > 0).length;
    const isToday = this.date == td;

    const todayCard = `<div class="float-card today-card">
      <div class="tc-top">
        <div>
          <span class="tc-kicker">ACTIVE CASHBOOK DATE</span>
          <div class="tc-date">${long(this.date)}${isToday ? '' : ' <small>(Past date)</small>'}</div>
        </div>
        <span class="shift-pill ${d.is_locked ? 'closed' : ''}"><i></i>${d.is_locked ? 'Shift Closed' : 'Open Shift'}</span>
      </div>
      <div class="tc-badges">
        <span class="badge ${hasExp ? 'ok' : ''}">${hasExp ? ICO.check() : ''}Expenses ${hasExp ? fmt(d.total_expenses) : 'pending'}</span>
        <span class="badge ${d.is_locked ? 'ok' : 'warn'}">${d.is_locked ? ICO.check() : '<i class="bdot"></i>'}Sales ${d.is_locked ? 'Closed' : (hasSales ? 'In progress' : 'Pending')}</span>
        <span class="badge">${t('bf')} ${fmt(d.bf_amount)}</span>
        <span class="badge">${t('cf')}: ${fmt(d.cf_amount)}</span>
      </div>
      <div class="tc-foot">
        <span>${t('lastSaved')}: <b>${savedTime}</b></span>
        <span class="tc-sync ${isSynced ? 'ok' : ''}">${isSynced ? 'Sheet Synced' : 'Sync pending'}</span>
      </div>
    </div>`;

    const checklistCard = `<div class="card-solid checklist-card">
      <h2 style="margin:0 0 12px">Today's checklist</h2>
      <div class="timeline">
        <div class="tl-item ${hasExp ? 'done' : 'active'}" onclick="Expenses.screen()">
          <div class="tl-badge">${hasExp ? ICO.check() : ICO.exp()}</div>
          <div class="tl-body">
            <b>1. Enter Expenses</b>
            <small>${hasExp ? fmt(d.total_expenses) + ' recorded' : 'Tap to log daily bills & payouts'}</small>
          </div>
          <span class="tl-tag">${hasExp ? 'Done' : 'To do'}</span>
        </div>
        <div class="tl-item ${d.is_locked ? 'done' : (hasExp ? 'active' : '')}" onclick="Sales.screen()">
          <div class="tl-badge">${d.is_locked ? ICO.check() : ICO.sales()}</div>
          <div class="tl-body">
            <b>2. Close Daily Sales</b>
            <small>${d.is_locked ? 'Locked · C/F ' + fmt(d.cf_amount) : 'POS, Card, PickMe/Uber & Cash Out'}</small>
          </div>
          <span class="tl-tag">${d.is_locked ? 'Done' : (hasSales ? 'In progress' : 'To do')}</span>
        </div>
        <div class="tl-item ${isSynced ? 'done' : ''}" onclick="${pend ? 'Auth.syncNow()' : ''}">
          <div class="tl-badge">${isSynced ? ICO.check() : ICO.sync()}</div>
          <div class="tl-body">
            <b>3. Google Sheet Sync</b>
            <small>${isSynced ? 'Updated automatically' : (pend ? 'Tap to sync pending entry' : 'Syncs when sales are saved')}</small>
          </div>
          <span class="tl-tag">${isSynced ? 'Done' : (pend ? 'Pending' : 'Waiting')}</span>
        </div>
      </div>
    </div>`;

    view(`<div class="hero-screen home-layout">
      <div class="home-main">
        <div class="hero-head home-hero">
          <div class="hero-text">
            <span class="loc-pill">${ICO.pin()} ${esc(this.S.region)} Branch</span>
            <h1 class="hero-title">${Sky.greet()}, ${esc(this.S.branch_name)}</h1>
            <span class="hero-sub">${long(this.date)} · Daily Cashbook</span>
          </div>
          ${Sky.toggleHtml()}
        </div>

        <div class="sec-head"><h2>What do you need today?</h2><span>Live totals</span></div>
        <div class="action-grid">
          <button class="glass-card" onclick="Expenses.screen()">
            <div class="gc-top"><div class="gc-ico">${ICO.exp()}</div><span class="gc-tag">${d.is_locked ? 'View' : (hasExp ? 'Add more' : 'Tap to add')}</span></div>
            <div class="gc-info"><small>${t('exp')}</small><b class="gc-big">${fmt(d.total_expenses)}</b><small>${nEnt} ${nEnt == 1 ? 'entry' : 'entries'} ${isToday ? 'today' : 'that day'}</small></div>
          </button>
          <button class="glass-card" onclick="Sales.screen()">
            <div class="gc-top"><div class="gc-ico">${ICO.sales()}</div><span class="gc-tag">${d.is_locked ? 'Closed' : (hasSales ? 'Continue' : 'Due')}</span></div>
            <div class="gc-info"><small>${t('sales')}</small><b class="gc-big">${fmt(d.pos_cash_sale)}</b><small>${d.is_locked ? 'Closed · C/F ' + fmt(d.cf_amount) : (hasSales ? 'In progress' : 'Pending close')}</small></div>
          </button>
          <button class="glass-card" onclick="History.screen()">
            <div class="gc-top"><div class="gc-ico">${ICO.hist()}</div><span class="gc-tag">View</span></div>
            <div class="gc-info"><small>History</small><b class="gc-big gc-sm">Last 30 days</b><small>Audit &amp; daily timeline</small></div>
          </button>
          <button class="glass-card" onclick="Admin.screen()">
            <div class="gc-top"><div class="gc-ico">${ICO.set()}</div><span class="gc-tag">Configure</span></div>
            <div class="gc-info"><small>${t('set')}</small><b class="gc-big gc-sm">${esc(this.S.region)} Branch</b><small>Theme, sync &amp; admin</small></div>
          </button>
        </div>

        ${todayCard}

        ${d.is_locked ? `<div class="lock-banner">${ICO.lock()} <span>${t('locked')}</span></div>` : ''}

        <div class="strip-head">
          <span class="strip-month" id="stripMonth">${DateStrip.month(this.date)}</span>
          <button class="strip-today" onclick="DateStrip.today()">Today</button>
        </div>
        <div class="date-strip" id="dstrip">
          ${days.map(x => {
            const L = locked.has(x);
            return `<button class="dbtn${x == this.date ? ' on' : ''}${x == td ? ' is-today' : ''}${saved.has(x) && !L ? ' saved' : ''}" data-d="${x}" ${L ? 'disabled' : ''} onclick="DateStrip.pick('${x}')">
              <small>${wd(x)}</small><b>${dn(x)}</b><span>${L ? '🔒' : '•'}</span>
            </button>`;
          }).join('')}
        </div>

        ${d.is_locked ? Notify.box() : ''}

        <div class="foot">
          <span id="syncst">${pend ? t('pending') : t('synced')}</span>
          ${pend ? `<button id="syncbtn" onclick="Auth.syncNow()">${t('syncNow')}</button>` : ''}
          <button onclick="Auth.logout()">${t('logout')}</button>
        </div>
      </div>

      <aside class="home-aside">
        ${checklistCard}
      </aside>
    </div>`);

    DateStrip.init();
    if (pend) this.syncPending();
  },
  async syncPending() {
    if (!this.S) return false;
    try {
      const h = await DB.rpc('get_history', { p_branch: this.S.branch_code, p_pass: this.pass, p_days: 31 });
      const p = h.filter(r => !r.synced_to_sheet);
      if (!p.length) return true;
      const ok = await Sales.sync(p.reverse());
      if (ok) {
        const s = $('#syncst');
        if (s) s.textContent = t('synced');
        const b = $('#syncbtn');
        if (b) b.remove();
      }
      return ok;
    } catch (e) { return false; }
  },
  // Saving a past date changes the B/F and C/F of every later day, so push those days to the sheet again.
  async resyncAfter(date, branch, pass, sheetId) {
    try {
      const b = branch || this.S.branch_code, p = pass || this.pass, td = this.today || today();
      if (!date || date >= td) return true;
      const n = Math.round((Date.parse(td) - Date.parse(date)) / 864e5) + 1;
      const h = await DB.rpc('get_history', { p_branch: b, p_pass: p, p_days: Math.max(31, n) });
      const later = (h || []).filter(r => r.entry_date > date).reverse();
      return later.length ? await Sales.sync(later, sheetId, branch, pass) : true;
    } catch (e) { return false; }
  },
  async syncNow() {
    const b = $('#syncbtn');
    if (b) { b.disabled = true; b.textContent = t('syncing'); }
    const ok = await this.syncPending();
    if (ok) FX.toast('Synced to Google Sheet ✓');
    if (!ok && b) {
      b.disabled = false;
      b.textContent = t('syncNow');
      alert('Google Sheet not updated.' + (Sheets.lastError ? '\n\nReason: ' + Sheets.lastError : ''));
    }
  },
  persist() {
    try { sessionStorage.setItem('cb_sess', JSON.stringify({ S: this.S, pass: this.pass, date: this.date, t: Date.now() })); } catch (e) {}
  },
  touch() {
    try {
      const s = sessionStorage.getItem('cb_sess');
      if (s && this.S) {
        const o = JSON.parse(s);
        o.t = Date.now();
        sessionStorage.setItem('cb_sess', JSON.stringify(o));
      }
    } catch (e) {}
  },
  async start() {
    try {
      const s = JSON.parse(sessionStorage.getItem('cb_sess') || 'null');
      if (s && Date.now() - s.t < Idle.ms) {
        this.all = await DB.branches();
        this.S = s.S;
        this.secret = s.S.apps_script_secret;
        this.pass = s.pass;
        this.date = s.date;
        Idle.reset();
        return await this.home();
      }
    } catch (e) { this.S = this.pass = this.secret = null; }
    sessionStorage.removeItem('cb_sess');
    this.show();
  },
  logout() {
    sessionStorage.removeItem('cb_sess');
    this.S = this.pass = this.secret = this.date = null;
    Admin.ok = false;
    Admin.apass = null;
    clearTimeout(Idle.t);
    $('#pad').classList.remove('open');
    this.show();
  }
};
