const Settings={
 load(){this.s={accent:'navy',mode:'system',size:'normal',sound:'on',fx:'soft',...JSON.parse(localStorage.getItem('cb_set')||'{}')};this.apply()},
 apply(){if(typeof Sky!=='undefined'&&Sky.el)Sky.render();const r=document.documentElement;r.dataset.accent=this.s.accent;r.dataset.mode=this.s.mode;r.dataset.size=this.s.size},
 set(k,v){this.s[k]=v;localStorage.setItem('cb_set',JSON.stringify(this.s));this.apply();if(k=='sound'&&v=='on')Sound.tick();Admin.screen()},
 seg(k,opts){return `<div class="seg">${opts.map(([v,l])=>`<button class="${this.s[k]==v?'on':''}" onclick="Settings.set('${k}','${v}')">${l}</button>`).join('')}</div>`}
};Settings.load();
