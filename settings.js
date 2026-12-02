const Settings={
 load(){this.s={accent:'navy',mode:'system',size:'normal',sound:'on',...JSON.parse(localStorage.getItem('cb_set')||'{}')};this.apply()},
 apply(){const r=document.documentElement;r.dataset.accent=this.s.accent;r.dataset.mode=this.s.mode;r.dataset.size=this.s.size},
 set(k,v){this.s[k]=v;localStorage.setItem('cb_set',JSON.stringify(this.s));this.apply();if(k=='sound'&&v=='on')Sound.tick();Admin.screen()},
 seg(k,opts){return `<div class="seg">${opts.map(([v,l])=>`<button class="${this.s[k]==v?'on':''}" onclick="Settings.set('${k}','${v}')">${l}</button>`).join('')}</div>`}
};Settings.load();
