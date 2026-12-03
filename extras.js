const History={async screen(){Lang.redraw=null;const top=`<div class="top"><h1>${t('history')}</h1><button class="btn" style="width:auto" onclick="Auth.home()">${t('back')}</button></div>`;view(top+`<p>${t('loading')}</p>`);
  try{const rows=await DB.rpc('get_history',{p_branch:Auth.S.branch_code,p_pass:Auth.pass,p_days:7});
   view(top+(rows.length?rows.map(r=>`<div class="sum"><div class="row"><b>${dlabel(r.entry_date)}</b><span>${r.is_locked?'🔒':''}</span></div>
   <div class="row"><span>${t('netCash')}</span><span>${fmt(r.net_cash_sale)}</span></div><div class="row"><span>${t('totExp')}</span><span>${fmt(r.total_expenses)}</span></div>${r.cash_out==null?'':`<div class="row"><span>${t('excessShort')}</span><span class="${r.cash_out>0?'pos':r.cash_out<0?'neg':''}">${signed(Number(r.cash_out))}</span></div>`}
   <div class="row"><span>${t('dnc')}</span><span>${fmt(r.daily_net_cash)}</span></div><div class="row"><span>${t('close')}</span><span>${fmt(r.cf_amount)}</span></div>${r.sales_note||r.exp_note?`<div class="row"><small>${esc([r.exp_note,r.sales_note].filter(Boolean).join(' | '))}</small></div>`:''}</div>`).join(''):`<p>${t('noHist')}</p>`))}
  catch(e){alert(e.message)}}};
const Notify={
 ok:x=>/^\d{9,15}$/.test(x.whatsapp)&&!/^947000000\d\d$/.test(x.whatsapp),
 list(){return(Auth.contacts||[]).filter(x=>this.ok(x))},
 msg(d=Auth.day){return `C/F Cash Report\n${Auth.S.branch_name} - ${d.entry_date||Auth.date}\nNet Cash Sale Today: ${fmt(d.net_cash_sale)}\nC/F: ${fmt(d.cf_amount)}${d.cash_out==null?'':`\nExcess / Short: ${signed(Number(d.cash_out))}`}\nUpdated: ${colTime(d.last_saved)}`},
 box(){const c=this.list();if(!c.length)return '';
  return `<h2>${t('wa')}</h2><div class="grid">${c.map(x=>`<a class="btn" style="display:flex;align-items:center;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${x.whatsapp}?text=${encodeURIComponent(this.msg())}">${esc(x.name)}</a>`).join('')}</div>`}};
const Idle={ms:10*60e3,t:null,reset(){Auth.touch&&Auth.touch();clearTimeout(this.t);if(Auth.S)this.t=setTimeout(()=>Auth.logout(),this.ms)}};
['click','touchstart','keydown'].forEach(e=>document.addEventListener(e,()=>Idle.reset(),{passive:true}));
setInterval(()=>Auth.syncPending(),120000);
const Support={btn(){const a=(Auth.contacts||[]).find(x=>x.role=='accountant'&&Notify.ok(x));
 return a?`<a class="btn" style="display:flex;align-items:center;text-decoration:none" href="tel:+${a.whatsapp}">📞 Ask Support: ${esc(a.name)}</a>`
 :`<p style="color:var(--mute)">Support number is not set up yet. Please contact the owner.</p>`}};
