const Settings = {
  load() {
    this.s = {
      accent: 'orange',
      mode: 'system',
      size: 'normal',
      sound: 'on',
      haptic: 'on',
      fx: 'soft',
      festivals: 'on',
      xmas: 'auto',
      snowcaps: 'on',
      ...JSON.parse(localStorage.getItem('cb_set') || '{}')
    };
    // one-time reset to the new orange look
    if (localStorage.getItem('cb_ui') !== '2') { this.s.accent = 'orange'; localStorage.setItem('cb_ui', '2'); localStorage.setItem('cb_set', JSON.stringify(this.s)); }
    this.apply();
  },
  apply() {
    const r = document.documentElement;
    r.dataset.accent = this.s.accent;
    r.dataset.mode = this.s.mode;
    r.dataset.size = this.s.size;
    if (typeof Sky !== 'undefined' && Sky.el) Sky.render();
  },
  set(k, v, redraw = true) {
    this.s[k] = v;
    localStorage.setItem('cb_set', JSON.stringify(this.s));
    this.apply();
    if (k === 'sound' && v === 'on') Sound.tick();
    if (redraw && typeof Admin !== 'undefined' && document.querySelector('.settings-view')) Admin.screen();
  },
  toggleMode() {
    const next = Sky.dark() ? 'light' : 'dark';
    this.set('mode', next, false);
    const btn = document.getElementById('skyModeBtn');
    if (btn) btn.outerHTML = Sky.toggleHtml();
  },
  seg(k, opts) {
    return `<div class="seg">${opts.map(([v, l]) => `<button class="${this.s[k] == v ? 'on' : ''}" onclick="Settings.set('${k}','${v}')">${l}</button>`).join('')}</div>`;
  }
};
Settings.load();
