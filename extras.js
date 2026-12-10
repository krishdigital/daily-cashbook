const History = {
  async screen() {
    Lang.redraw = null;
    Auth.renderNav('home');
    const top = `<div class="top"><h1>${t('history')}</h1><button class="btn" style="width:auto" onclick="Auth.home()">${t('back')}</button></div>`;
    view(top + `<div class="card-solid"><p>${t('loading')}</p></div>`);
    try {
      const rows = await DB.rpc('get_history', { p_branch: Auth.S.branch_code, p_pass: Auth.pass, p_days: 31 });
      view(top + (rows.length ? `<div class="hist-timeline">${rows.map(r => `
        <div class="ht-item">
          <div class="ht-dot ${r.is_locked ? 'locked' : ''}">${r.is_locked ? ICO.lock() : ICO.hist()}</div>
          <div class="card-solid ht-card">
            <div class="row"><b>${dlabel(r.entry_date)}</b><span class="badge ${r.is_locked ? 'ok' : ''}">${r.is_locked ? 'Locked ✓' : 'Open'}</span></div>
            <div class="row"><span>${t('netCash')}</span><span>${fmt(r.net_cash_sale)}</span></div>
            <div class="row"><span>${t('totExp')}</span><span>${fmt(r.total_expenses)}</span></div>
            ${r.cash_out == null ? '' : `<div class="row"><span>${t('excessShort')}</span><span class="${r.cash_out > 0 ? 'pos' : r.cash_out < 0 ? 'neg' : ''}">${signed(Number(r.cash_out))}</span></div>`}
            <div class="row"><span>${t('dnc')}</span><span>${fmt(r.daily_net_cash)}</span></div>
            <div class="row" style="font-weight:700;color:var(--good)"><span>${t('close')}</span><span>${fmt(r.cf_amount)}</span></div>
            ${r.sales_note || r.exp_note ? `<div class="row"><small style="color:var(--mute)">${esc([r.exp_note, r.sales_note].filter(Boolean).join(' | '))}</small></div>` : ''}
          </div>
        </div>`).join('')}</div>` : `<div class="card-solid"><p>${t('noHist')}</p></div>`));
    } catch (e) { alert(e.message); }
  }
};

const Notify = {
  ok: x => /^\d{9,15}$/.test(x.whatsapp) && !/^947000000\d\d$/.test(x.whatsapp),
  list() { return (Auth.contacts || []).filter(x => this.ok(x)); },
  money: n => 'Rs. ' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  dmy: s => s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4),
  sent(iso) {
    const p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit', hour: 'numeric', minute: '2-digit', hour12: true })
      .formatToParts(new Date(iso)).forEach(x => p[x.type] = x.value);
    return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute} ${p.dayPeriod}` };
  },
  msg(d = Auth.day, full = true) {
    const m = this.money, s = this.sent(d.last_saved || new Date().toISOString()), sd = d.entry_date || Auth.date;
    const u = x => Date.UTC(+x.slice(0, 4), +x.slice(5, 7) - 1, +x.slice(8, 10));
    const late = Math.round((u(s.date) - u(sd)) / 864e5), co = d.cash_out == null ? null : Number(d.cash_out);
    const es = co == null ? 'Excess / Short: not entered' : co < 0 ? `🔴 Short: ${m(-co)}` : co > 0 ? `🟢 Excess: ${m(co)}` : '✅ Cash matches';
    const head = [`*${Auth.S.branch_name}* Cash Report`, `Sales date: ${this.dmy(sd)}`, `Sent: ${this.dmy(s.date)} - ${s.time}`];
    if (late > 0) head.push(`⚠ Entered ${late} day${late > 1 ? 's' : ''} late`);
    const body = [`*POS Sales: ${m(d.pos_cash_sale)}*`];
    if (full) body.push(`Card: ${m(d.card_sale)}`, `PickMe/Uber: ${m(d.pickme_sale)}`, `Net Cash Sale: ${m(d.net_cash_sale)}`, `Expenses: ${m(d.total_expenses)}`, `B/F: ${m(d.bf_amount)}`);
    body.push(es, `*C/F: ${m(d.cf_amount)}*`);
    return head.join('\n') + '\n\n' + body.join('\n');
  },
  buttons(d, on) {
    const c = this.list();
    if (!c.length) return '';
    const a = (x, full, l) => `<a class="btn" style="width:auto;min-height:42px;display:flex;align-items:center;text-decoration:none;padding:8px 16px" target="_blank" rel="noopener" ${on ? `onclick="${on}"` : ''} href="https://wa.me/${x.whatsapp}?text=${encodeURIComponent(this.msg(d, full))}">${l}</a>`;
    return c.map(x => `<div class="row" style="gap:8px"><span style="display:flex;align-items:center;gap:8px">${ICO.wa()} ${esc(x.name)}</span><span style="display:flex;gap:8px">${a(x, false, 'Short')}${a(x, true, 'Full')}</span></div>`).join('');
  },
  box() { return this.list().length ? `<div class="card-solid" style="margin-top:16px"><h2 style="margin-top:0">${t('wa')}</h2>${this.buttons(Auth.day)}</div>` : ''; }
};

const Idle = {
  ms: 10 * 60e3, t: null,
  reset() {
    Auth.touch && Auth.touch();
    clearTimeout(this.t);
    if (Auth.S) this.t = setTimeout(() => Auth.logout(), this.ms);
  }
};
['click', 'touchstart', 'keydown'].forEach(e => document.addEventListener(e, () => Idle.reset(), { passive: true }));
setInterval(() => Auth.syncPending(), 120000);

const Support = {
  btn() {
    const a = (Auth.contacts || []).find(x => x.role == 'accountant' && Notify.ok(x));
    return a ? `<a class="btn" style="display:flex;align-items:center;gap:10px;text-decoration:none" href="tel:+${a.whatsapp}">${ICO.wa()} Ask Support: ${esc(a.name)}</a>`
      : `<p style="color:var(--mute);margin:0">Support number is not set up yet. Please contact the owner.</p>`;
  }
};
