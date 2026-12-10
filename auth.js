const Auth = {
  S: null, secret: null, pass: null, date: null, tab: 'home',
  renderNav(active) {
    this.tab = active || this.tab;
    const nav = document.getElementById('nav');
    if (!nav) return;
    if (!this.S) { nav.innerHTML = ''; nav.style.display = 'none'; return; }
    nav.style.display = '';
    const items = [
      { id: 'home', label: 'Home', ico: ICO.home(), fn: 'Auth.home()' },
      { id: 'exp', label: t('exp'), ico: ICO.exp(), fn: 'Expenses.screen()' },
      { id: 'sales', label: t('sales'), ico: ICO.sales(), fn: 'Sales.screen()' },
      { id: 'set', label: t('set'), ico: ICO.set(), fn: 'Admin.screen()' }
    ];
    nav.innerHTML = `
      <div class="nav-brand" title="${esc(this.S.branch_name)}">Rs</div>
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
    const days = [...Array(7)].map((_, i) => addDays(td, i - 6)), B = this.S.branch_code;
    const hist = await DB.rpc('get_history', { p_branch: B, p_pass: this.pass, p_days: 7 });
    const locked = new Set(hist.filter(r => r.is_locked).map(r => r.entry_date));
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

    const todayCard = `<div class="float-card today-card">
      <div class="tc-top">
        <div>
          <span class="tc-kicker">TODAY'S CASHBOOK</span>\n          <div class="tc-date">${dlabel(this.date)}${this.date == td ? '' : ' <small>(Past date)</small>'}</div>\n        </div>\n        <span class="pill">${t('bf')} ${fmt(d.bf_amount)}</span>\n      </div>\n      <div class="tc-badges">\n        <span class="badge ${hasExp ? 'ok' : ''}">Expenses ${hasExp ? '✓' : '·'}</span>\n        <span class="badge ${hasSales ? 'ok' : ''}">Sales ${d.is_locked ? '✓' : (hasSales ? 'In progress' : 'Pending')}</span>\n        <span class="badge ${isSynced ? 'ok' : ''}">${isSynced ? 'Synced ✓' : 'Sync pending'}</span>\n      </div>\n      <div class="tc-foot">\n        <span>${t('lastSaved')}: <b>${savedTime}</b></span>\n        <span class="tc-cf">C/F: <b>${fmt(d.cf_amount)}</b></span>\n      </div>\n    </div>`;\n\n    const checklistCard = `<div class="card-solid checklist-card">\n      <h2 style="margin:0 0 12px">Today's checklist</h2>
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
        ${this.heroHeader(Sky.greet(), this.S.branch_name, `${this.S.region} Branch`)}
        ${todayCard}

        <div class="date-strip">
          ${days.map(x => {
            const L = locked.has(x);
            return `<button class="dbtn${x == this.date ? ' on' : ''}" ${L ? 'disabled' : ''} onclick="Auth.home('${x}')">
              <small>${wd(x)}</small><b>${dn(x)}</b><span>${L ? '🔒' : '•'}</span>
            </button>`;
          }).join('')}
        </div>

        ${d.is_locked ? `<div class="lock-banner">${ICO.lock()} <span>${t('locked')}</span></div>` : ''}

        <h2 style="margin:18px 0 10px">What do you need today?</h2>
        <div class="action-grid">
          <button class="glass-card" onclick="Expenses.screen()">
            <div class="gc-ico">${ICO.exp()}</div>
            <div class="gc-info">
              <b>${t('exp')}</b>
              <small>${t('today')}: ${fmt(d.total_expenses)}</small>
            </div>
          </button>
          <button class="glass-card" onclick="Sales.screen()">
            <div class="gc-ico">${ICO.sales()}</div>
            <div class="gc-info">
              <b>${t('sales')}</b>
              <small>${t('cf')}: ${fmt(d.cf_amount)}</small>
            </div>
          </button>
          <button class="glass-card" onclick="History.screen()">
            <div class="gc-ico">${ICO.hist()}</div>
            <div class="gc-info">
              <b>History</b>
              <small>Last 7 days</small>
            </div>
          </button>
          <button class="glass-card" onclick="Admin.screen()">
            <div class="gc-ico">${ICO.set()}</div>
            <div class="gc-info">
              <b>${t('set')}</b>
              <small>${t('setSub')}</small>
            </div>
          </button>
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

    if (pend) this.syncPending();
  },
  async syncPending() {
    if (!this.S) return false;
    try {
      const h = await DB.rpc('get_history', { p_branch: this.S.branch_code, p_pass: this.pass, p_days: 7 });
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
