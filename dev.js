// Admin > Developer edits: seasonal festivals, passcodes, theme looks and the festival / winter switches.
Object.assign(Admin, {
  up() { this.inDev ? this.dev() : this.screen(); },
  lock() {
    this.ok = false; this.apass = null; this.inDev = false;
    Sky.pv = null; Sky.pd = null; Sky.render();
    FX.toast('Admin locked 🔒');
    this.screen();
  },
  dseg(k, opts) {
    const cur = Settings.s[k] ?? opts[0][0];
    return `<div class="seg">${opts.map(([v, l]) => `<button class="${cur == v ? 'on' : ''}" onclick="Settings.set('${k}','${v}',false);Admin.dev()">${l}</button>`).join('')}</div>`;
  },
  dev() {
    if (!this.ok) return this.screen();
    this.inDev = true;
    Lang.redraw = null;
    Auth.renderNav('set');
    const sea = typeof Season !== 'undefined' ? Season.cur() : null;
    view(`<div class="settings-view dev-view">
      <div class="top"><h1>Developer edits</h1><button class="btn" style="width:auto" onclick="Admin.screen()">${t('back')}</button></div>
      <div class="card-solid" style="margin-bottom:14px">
        <h2 style="margin-top:0">Seasonal festivals</h2>
        <p style="color:var(--mute);margin:0 0 8px">Festival effects &amp; greetings on this device. Now showing: <b>${sea ? esc(sea.name) : 'none'}</b></p>
        ${this.dseg('festivals', [['on', 'On'], ['off', 'Off']])}
        <div class="grid" style="margin-top:10px"><button class="btn" onclick="Admin.seasons()">Add / edit seasons &amp; festivals</button></div>
      </div>
      <div class="card-solid" style="margin-bottom:14px">
        <h2 style="margin-top:0">Christmas winter scene</h2>
        <p style="color:var(--mute);margin:0 0 8px">Tree with fairy lights and falling snow. Auto = only during the Christmas season.</p>
        ${this.dseg('xmas', [['auto', 'Auto'], ['on', 'Always on'], ['off', 'Off']])}
        <h2>Snow on the menus</h2>
        ${this.dseg('snowcaps', [['on', 'On'], ['off', 'Off']])}
      </div>
      <div class="card-solid" style="margin-bottom:14px">
        <h2 style="margin-top:0">Theme looks</h2>
        ${this.dseg('fx', [['off', 'Off'], ['soft', 'Soft'], ['show', 'Show']])}
        <div class="grid" style="margin-top:10px"><button class="btn" onclick="Admin.preview()">Preview looks (time, date &amp; season)</button></div>
      </div>
      <div class="card-solid">
        <h2 style="margin-top:0">Passcodes</h2>
        <div class="grid"><button class="btn" onclick="Admin.passUi()">Change passcode</button></div>
      </div>
    </div>`);
  }
});
