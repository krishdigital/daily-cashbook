// Winter scene: small Christmas tree with softly blinking fairy lights, gentle snowfall and snow caps on the menus.
// Shows automatically while the "Christmas lights" (xmas) season is active. Admin > Developer edits can force it On/Off.
const Winter = {
  on() {
    if ((Settings.s.festivals || 'on') === 'off') return false;
    const m = Settings.s.xmas || 'auto';
    if (m === 'off') return false;
    if (m === 'on') return true;
    const c = typeof Season !== 'undefined' ? Season.cur() : null;
    return !!(c && c.effect === 'xmas');
  },
  tree() {
    const col = ['#ff4d4d', '#ffd24d', '#5cb8ff', '#ff8ad8', '#7dffb0'];
    const pts = [[50, 24], [42, 43], [58, 45], [30, 66], [44, 70], [58, 68], [70, 72], [22, 98], [36, 93], [50, 100], [64, 93], [78, 98], [44, 84], [60, 84]];
    const lights = pts.map((p, i) => `<circle class="fl" cx="${p[0]}" cy="${p[1]}" r="2.3" style="color:${col[i % 5]};fill:currentColor;animation-delay:${((i * 0.37) % 2.6).toFixed(2)}s"/>`).join('');
    return `<svg viewBox="0 0 100 132" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="50" cy="126" rx="54" ry="6" fill="#fff" opacity=".95"/>
      <rect x="43" y="108" width="14" height="16" rx="2" fill="#6b4226"/>
      <polygon points="50,58 8,112 92,112" fill="#1c7350"/>
      <polygon points="50,34 18,82 82,82" fill="#23885a"/>
      <polygon points="50,14 27,52 73,52" fill="#2a9d62"/>
      <path d="M50 14L41 30Q46 27 50 31Q54 27 59 30Z" fill="#fff" opacity=".95"/>
      <path d="M50 34L38 54Q44 51 50 56Q56 51 62 54Z" fill="#fff" opacity=".95"/>
      <path d="M50 58L33 84Q41 79 50 86Q59 79 67 84Z" fill="#fff" opacity=".95"/>
      ${lights}
      <polygon class="fl" style="animation-duration:3.4s" points="50,2 53,9 61,9 55,14 57,22 50,17 43,22 45,14 39,9 47,9" fill="#ffd24d"/>
      <rect x="10" y="114" width="15" height="12" rx="2" fill="#e5484d"/><rect x="16" y="114" width="3" height="12" fill="#ffe08a"/>
      <rect x="74" y="117" width="16" height="9" rx="2" fill="#3b82f6"/><rect x="80.5" y="117" width="3" height="9" fill="#ffe08a"/>
    </svg>`;
  },
  flakes() {
    const R = (i, k) => ((i * k * 9301 + 49297) % 233280) / 233280;
    return [...Array(36)].map((_, i) => {
      const sz = (2 + R(i, 7) * 3.2).toFixed(1), dur = (10 + R(i, 5) * 10).toFixed(1), del = (-R(i, 9) * 20).toFixed(1), dx = (R(i, 3) * 60 - 30).toFixed(0);
      return `<i style="left:${(R(i, 3) * 100).toFixed(1)}%;width:${sz}px;height:${sz}px;opacity:${(.55 + R(i, 11) * .4).toFixed(2)};animation-duration:${dur}s;animation-delay:${del}s;--dx:${dx}px"></i>`;
    }).join('');
  },
  update() {
    const on = this.on();
    document.documentElement.classList.toggle('winter', on && (Settings.s.snowcaps || 'on') !== 'off');
    let back = document.getElementById('xmas-back'), snow = document.getElementById('xmas-snow');
    if (!on) { back && back.remove(); snow && snow.remove(); return; }
    if (!back) { back = document.createElement('div'); back.id = 'xmas-back'; back.innerHTML = this.tree(); document.body.appendChild(back); }
    if (!snow) { snow = document.createElement('div'); snow.id = 'xmas-snow'; snow.innerHTML = this.flakes(); document.body.appendChild(snow); }
    snow.style.display = (Settings.s.fx === 'off') ? 'none' : '';
  }
};
(() => {
  const cap = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 14'%3E%3Cpath d='M0 14V9Q4 5 9 7Q14 1 22 5Q28 0 36 5Q42 2 48 7Q56 1 64 5Q72 0 80 5Q86 2 94 6Q100 0 108 5Q114 3 120 8V14Z' fill='white'/%3E%3C/svg%3E\")";
  const sel = ['.glass-card', '.card-solid', '.float-card', '.sum', '.nav', '.bar > div'];
  const s = document.createElement('style');
  s.textContent = `
#xmas-back{position:fixed;right:5%;bottom:calc(78px + env(safe-area-inset-bottom,0px));width:84px;z-index:0;pointer-events:none}
#xmas-back svg{width:100%;height:auto;display:block;overflow:visible}
#xmas-back .fl{animation:flb 2.8s ease-in-out infinite alternate;filter:drop-shadow(0 0 3px currentColor)}
@keyframes flb{from{opacity:.3}to{opacity:1}}
#xmas-snow{position:fixed;inset:0;z-index:6;pointer-events:none;overflow:hidden}
#xmas-snow i{position:absolute;top:-10px;border-radius:50%;background:#fff;box-shadow:0 0 4px rgba(120,150,200,.8);animation:wsnow linear infinite}
@keyframes wsnow{to{transform:translate3d(var(--dx,0),105vh,0)}}
@media(min-width:1024px){#xmas-back{width:124px;right:5%;bottom:5vh}}
html.winter ${sel.join(',html.winter ')}{position:relative}
html.winter .nav,html.winter .bar{position:fixed}
html.winter ${sel.map(x => x + '::before').join(',html.winter ')}{content:'';position:absolute;left:18px;right:18px;top:-9px;height:14px;background:${cap} repeat-x left top/120px 14px;pointer-events:none;z-index:3;filter:drop-shadow(0 1px 1px rgba(40,60,100,.3))}
html.winter .nav::before{left:30px;right:30px}
html.winter .glass-card:nth-child(2n)::before{background-position:50px 0}
html.winter .card-solid:nth-child(2n)::before{background-position:30px 0}
@media(prefers-reduced-motion:reduce){#xmas-snow{display:none}#xmas-back .fl{animation:none;opacity:.9}}`;
  document.head.appendChild(s);
})();
