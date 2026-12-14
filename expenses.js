const Expenses = {
  sel: null,
  screen() {
    Auth.renderNav('exp');
    this.e = { ...(Auth.day.expenses_json || {}) };
    const L = Auth.day.is_locked;
    this.L = L;
    view(`<div class="money-screen">
      <div class="top">
        <div>
          <h1 style="margin:0">${t('exp')}</h1>
          <small style="color:var(--mute)">${dlabel(Auth.date)}</small>
        </div>
        <button class="btn" style="width:auto" onclick="Auth.home()">${t('back')}</button>
      </div>
      ${L ? `<div class="lock-banner">${ICO.lock()} <span>${t('locked')}</span></div>` : ''}
      <div class="card-solid" id="list"></div>
      <div class="card-solid" style="margin-top:14px">
        <label style="font-weight:600">${t('note')}</label>
        <textarea id="xn" style="${TA}" ${L ? 'disabled' : ''}>${esc(Auth.day.exp_note)}</textarea>
      </div>
      ${L ? '' : `<div class="bar"><div><b id="tot"></b><button class="btn pri" id="sv" onclick="Expenses.save()">${t('saveExp')}</button></div></div>`}
    </div>`);
    this.draw();
  },
  total: () => Object.values(Expenses.e).reduce((a, b) => a + Number(b || 0), 0),
  draw() {
    const cats = [...Auth.cats, ...Object.keys(this.e).filter(k => Number(this.e[k]) && !Auth.cats.some(c => c.name == k)).map(k => ({ name: k }))];
    $('#list').innerHTML = cats.map((c, i) => `<div class="row ${this.sel == c.name ? 'sel' : ''}">
      <span><b>${i + 1}.</b> ${tc(c.name)}</span>
      <button class="amt" ${this.L ? 'disabled' : ''} onclick="Expenses.edit(${esc(JSON.stringify(c.name))})">${fmt(this.e[c.name])}</button>
    </div>`).join('');
    const x = $('#tot');
    if (x) x.textContent = t('total') + ' ' + fmt(this.total());
  },
  edit(n) {
    this.sel = n;
    this.draw();
    Keypad.open(tc(n), this.e[n], (v, done) => {
      this.e[n] = v;
      if (done) this.sel = null;
      this.draw();
    });
  },
  async save() {
    $('#sv').disabled = true;
    $('#sv').classList.add('busy');
    $('#sv').textContent = t('saving');
    const d = Auth.day;
    try {
      const rows = await DB.rpc('save_entry', {
        p_branch: Auth.S.branch_code, p_pass: Auth.pass, p_date: Auth.date,
        p_bf: d.bf_amount, p_cash: d.pos_cash_sale || 0, p_breakdown: d.pos_breakdown || {},
        p_card: d.card_sale || 0, p_exp: this.e, p_lock: false,
        p_cash_out: d.cash_out ?? null, p_pickme: d.pickme_sale || 0,
        p_exp_note: $('#xn').value, p_sales_note: d.sales_note ?? null
      });
      let ok = await Sales.sync(rows);
      if (ok) ok = await Auth.resyncAfter(Auth.date);
      if (!ok) alert(t('pendMsg') + (Sheets.lastError ? '\n\nReason: ' + Sheets.lastError : ''));
      Sound.success();
      FX.toast('Expenses saved ✓');
      await Auth.home();
    } catch (e) {
      alert(t('notSaved') + e.message);
      $('#sv').disabled = false;
      $('#sv').classList.remove('busy');
      $('#sv').textContent = t('saveExp');
    }
  }
};
