const Sales = {
  o: null,
  screen() {
    Auth.renderNav('sales');
    const d = Auth.day, L = d.is_locked;
    this.c = Number(d.pos_cash_sale || 0);
    this.pos = { ...(d.pos_breakdown || {}) };
    if (!Object.keys(this.pos).length && this.c > 0) this.pos = { 'Earlier total': this.c };
    this.k = Number(d.card_sale || 0);
    this.p = Number(d.pickme_sale || 0);
    this.o = d.cash_out == null ? null : Number(d.cash_out);
    const dis = L ? 'disabled' : '';

    view(`<div class="money-screen">
      <div class="top">
        <div>
          <h1 style="margin:0">${t('sales')}</h1>
          <small style="color:var(--mute)">${dlabel(Auth.date)}</small>
        </div>
        <button class="btn" style="width:auto" onclick="Auth.home()">${t('back')}</button>
      </div>
      ${L ? `<div class="lock-banner">${ICO.lock()} <span>${t('locked')}</span></div>` : ''}
      <div class="card-solid">
        <div class="row"><span>${t('bfLocked')}</span><b>${fmt(d.bf_amount)}</b></div>
        <div class="row"><span>${t('cash')}</span><button class="amt" id="c" onclick="Pos.open()"></button></div>
        <div class="row"><span>${t('card')}</span><button class="amt" id="k" ${dis} onclick="Sales.edit('k')"></button></div>
        <div class="row"><span>${t('pickme')}</span><button class="amt" id="p" ${dis} onclick="Sales.edit('p')"></button></div>
        <div class="row"><span>${t('cashOut')}</span><button class="amt" id="o" ${dis} onclick="Sales.edit('o')"></button></div>
        ${L ? '' : `<div class="foot" style="margin:8px 0 0"><span></span><button onclick="Sales.o=null;Sales.draw()">${t('clear')} ${t('excessShort')}</button></div>`}
      </div>
      <div class="sum" id="sum"></div>
      <div class="card-solid" style="margin-bottom:14px">
        <label style="font-weight:600">${t('note')}</label>
        <textarea id="sn" style="${TA}" ${dis}>${esc(d.sales_note)}</textarea>
      </div>
      <p class="err" id="err"></p>
      ${L ? '' : `<button class="btn pri" id="sv" onclick="Sales.save()">${t('saveSync')}</button>`}
    </div>`);
    this.draw();
  },
  calc() {
    const x = Number(Auth.day.total_expenses), net = this.c - this.k - this.p, dnc = net - x + (this.o || 0);
    return { x, net, dnc, cf: Number(Auth.day.bf_amount) + dnc };
  },
  draw() {
    const m = this.calc();
    $('#c').textContent = Object.keys(this.pos).length ? fmt(this.c) : t('tapEnter');
    $('#k').textContent = fmt(this.k);
    $('#p').textContent = fmt(this.p);
    const o = $('#o');
    o.textContent = this.o == null ? t('tapEnter') : signed(this.o);
    o.className = 'amt ' + (this.o > 0 ? 'pos' : this.o < 0 ? 'neg' : '');
    const es = this.o == null ? '' : `<div class="row"><span>${t('excessShort')}</span><span class="${this.o > 0 ? 'pos' : this.o < 0 ? 'neg' : ''}">${signed(this.o)}</span></div>`;
    $('#sum').innerHTML = `
      <div class="row" style="font-weight:700"><span>${t('netCash')}</span><span>${fmt(m.net)}</span></div>
      <div class="row"><span>${t('totExp')}</span><span>${fmt(m.x)}</span></div>
      ${es}
      <div class="row"><span>${t('dnc')}</span><span>${fmt(m.dnc)}</span></div>
      <div class="row"><span>${t('close')}</span><span>${fmt(m.cf)}</span></div>`;
  },
  edit(k) {
    Keypad.open({ c: t('cash'), k: t('card'), p: t('pickme'), o: t('cashOut') }[k], this[k], v => {
      this[k] = v;
      this.draw();
    }, k == 'o');
  },
  async sync(rows, sheetId, branch, pass) {
    const cats = [...new Set([...Auth.cats.map(c => c.name), ...rows.flatMap(r => Object.keys(r.expenses_json || {}))])];
    const b = branch || Auth.S.branch_code, p = pass || Auth.pass;
    const ok = await Sheets.send(sheetId || Auth.S.google_sheet_id, rows, cats);
    if (ok) await DB.rpc('mark_synced', { p_branch: b, p_pass: p, p_dates: rows.map(r => r.entry_date) });
    return ok;
  },
  async save() {
    const d = Auth.day, m = this.calc();
    if (m.net < 0 && !confirm('Card + PickMe/Uber is higher than POS Sales. Please check the figures. Save anyway?')) return;
    if (m.cf < 0 && !confirm(t('negWarn').replace('{x}', fmt(m.cf)))) return;
    $('#sv').disabled = true;
    $('#sv').classList.add('busy');
    $('#sv').textContent = t('saving');
    try {
      const rows = await DB.rpc('save_entry', {
        p_branch: Auth.S.branch_code, p_pass: Auth.pass, p_date: Auth.date,
        p_bf: d.bf_amount, p_cash: this.c, p_breakdown: this.pos,
        p_card: this.k, p_pickme: this.p, p_exp: d.expenses_json || {},
        p_lock: true, p_cash_out: this.o, p_exp_note: d.exp_note ?? null,
        p_sales_note: $('#sn').value
      });
      const ok = await this.sync(rows); // rows already include every later day whose B/F changed (save_entry returns them)
      if (!ok) alert(t('pendMsg') + (Sheets.lastError ? '\n\nReason: ' + Sheets.lastError : ''));
      Overlay.done(rows[0]);
    } catch (e) {
      $('#err').textContent = t('notSaved') + e.message;
      $('#sv').disabled = false;
      $('#sv').classList.remove('busy');
      $('#sv').textContent = t('saveSync');
    }
  }
};
