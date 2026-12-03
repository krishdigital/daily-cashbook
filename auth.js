const Auth={S:null,secret:null,pass:null,date:null,
 head(title){return `<div class="top"><h1 style="margin:0">${title}</h1></div><div style="height:12px"></div>`},
 async show(){Lang.redraw=null;view(this.head(t('title'))+`<p>${t('loading')}</p>`);
  try{this.all=await DB.branches()}catch(e){return view(this.head(t('title'))+`<p class="err">${e.message}. ${t('loadFail')}</p>`)}
  const regions=[...new Set(this.all.map(b=>b.region))];
  view(this.head(t('region'))+`<div class="grid">${regions.map(r=>`<button class="btn" onclick="Auth.pickRegion('${r}')">${r}</button>`).join('')}</div>`)},
 pickRegion(r){view(this.head(t('branchIn',r))+`<div class="grid">${this.all.filter(b=>b.region==r).map(b=>`<button class="btn" onclick="Auth.pickBranch('${b.branch_code}')">${b.branch_name}</button>`).join('')}</div>
  <p><button class="btn" onclick="Auth.show()">${t('back')}</button></p>`)},
 pickBranch(code){this.b=this.all.find(x=>x.branch_code==code);
  view(this.head(this.b.branch_name)+`<label>${t('pass')}</label><div id="pwbox" style="display:flex;gap:8px"><input id="pw" type="password" autocomplete="off">
  <button class="btn" style="width:110px;text-align:center" onclick="const p=$('#pw');p.type=p.type=='password'?'text':'password'">${t('show')}</button></div>
  <p class="err" id="err"></p><button class="btn pri" id="go" onclick="Auth.login()">${t('login')}</button>
  <p><button class="btn" onclick="Auth.pickRegion('${this.b.region}')">${t('back')}</button></p>`);
  const p=$('#pw');p.addEventListener('keydown',e=>e.key=='Enter'&&Auth.login());setTimeout(()=>p.focus(),60)},
 async login(){const pw=$('#pw').value,btn=$('#go');btn.disabled=true;btn.innerHTML=Anim.spin(t('loading'));$('#err').textContent='';
  try{const s=await DB.rpc('verify_branch_login',{p_branch_code:this.b.branch_code,p_passcode:pw});
   if(!s){Sound.error();$('#err').textContent=t('wrong');btn.disabled=false;btn.textContent=t('login');Anim.shake('#pwbox','#pw','#err');return}
   this.S=s;this.secret=s.apps_script_secret;this.pass=pw;this.date=null;this.persist();Idle.reset();
   const w=Overlay.welcome(s.branch_name);
   await Promise.all([w,this.home()])}
  catch(e){Sound.error();$('#err').textContent=e.message;btn.disabled=false;btn.textContent=t('login');Anim.shake('#pwbox','#pw','#err')}},
 async home(pick){Lang.redraw=null;const td=await DB.rpc('server_today',{});this.today=td;this.cats=await DB.categories();
  const days=[...Array(7)].map((_,i)=>addDays(td,i-6)),B=this.S.branch_code;
  const hist=await DB.rpc('get_history',{p_branch:B,p_pass:this.pass,p_days:7}),locked=new Set(hist.filter(r=>r.is_locked).map(r=>r.entry_date));
  if(pick)this.date=pick;
  if(!this.date||!days.includes(this.date))this.date=[...days].reverse().find(d=>!locked.has(d))||td;
  this.day=await DB.rpc('get_entry',{p_branch:B,p_pass:this.pass,p_date:this.date});
  this.persist();
  this.contacts=(await DB.rpc('get_contacts',{p_branch:B,p_pass:this.pass}).catch(()=>[]))||[];
  const d=this.day,pend=d.id&&!d.synced_to_sheet;
  const wd=s=>new Date(s+'T00:00:00Z').toLocaleDateString('en-GB',{weekday:'short',timeZone:'UTC'}),dn=s=>Number(s.slice(8));
  view(`<div class="top"><div><h1 style="margin:0">${this.S.branch_name}</h1><small>${dlabel(this.date)}${this.date==td?'':' (not today)'}</small></div><span class="pill">${t('bf')} ${fmt(d.bf_amount)}</span></div>
  <p style="margin:14px 0 6px;color:var(--mute)">${t('pickDate')}</p>
  <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">${days.map(x=>{const L=locked.has(x);return `<button class="dbtn${x==this.date?' on':''}" ${L?'disabled':''} onclick="Auth.home('${x}')"><small>${wd(x)}</small><b>${dn(x)}</b><span>${L?'🔒':'&nbsp;'}</span></button>`}).join('')}</div>
  ${d.is_locked?`<p class="err" style="font-weight:600;margin-top:14px">🔒 ${t('locked')}</p>`:''}
  <div class="grid" style="margin-top:16px"><button class="tile" onclick="Expenses.screen()">${t('exp')}<small>${t('today')}: ${fmt(d.total_expenses)}</small></button>
  <button class="tile" onclick="Sales.screen()">${t('sales')}<small>${t('cf')}: ${fmt(d.cf_amount)}</small></button>
  <button class="tile" onclick="Admin.screen()">${t('set')}<small>${t('setSub')}</small></button>
  <button class="btn" onclick="History.screen()">${t('history')}</button></div>
  <p style="color:var(--mute)">${t('lastSaved')}: ${d.last_saved?colTime(d.last_saved,{hour:'numeric',minute:'2-digit'}):'-'}</p>
  ${d.is_locked?Notify.box():''}
  <div class="foot"><span id="syncst">${pend?t('pending'):t('synced')}</span>${pend?`<button id="syncbtn" onclick="Auth.syncNow()">${t('syncNow')}</button>`:''}<button onclick="Auth.logout()">${t('logout')}</button></div>`);
  if(pend)this.syncPending()},
 async syncPending(){if(!this.S)return false;
  try{const h=await DB.rpc('get_history',{p_branch:this.S.branch_code,p_pass:this.pass,p_days:7});const p=h.filter(r=>!r.synced_to_sheet);
   if(!p.length)return true;const ok=await Sales.sync(p.reverse());
   if(ok){const s=$('#syncst');s&&(s.textContent=t('synced'));const b=$('#syncbtn');b&&b.remove()}return ok}catch(e){return false}},
 async syncNow(){const b=$('#syncbtn');if(b){b.disabled=true;b.textContent=t('syncing')}Overlay.syncing('Syncing to Google Sheet…');
  const ok=await this.syncPending();await Overlay.hideSync();
  if(ok){Sound.syncDone();Overlay.toast('Synced to Google Sheet ✓')}
  else{Sound.error();if(b){b.disabled=false;b.textContent=t('syncNow')}alert('Google Sheet not updated.'+(Sheets.lastError?'\n\nReason: '+Sheets.lastError:''))}},
 persist(){try{sessionStorage.setItem('cb_sess',JSON.stringify({S:this.S,pass:this.pass,date:this.date,t:Date.now()}))}catch(e){}},
 touch(){try{const s=sessionStorage.getItem('cb_sess');if(s&&this.S){const o=JSON.parse(s);o.t=Date.now();sessionStorage.setItem('cb_sess',JSON.stringify(o))}}catch(e){}},
 async start(){try{const s=JSON.parse(sessionStorage.getItem('cb_sess')||'null');
   if(s&&Date.now()-s.t<Idle.ms){this.all=await DB.branches();this.S=s.S;this.secret=s.S.apps_script_secret;this.pass=s.pass;this.date=s.date;Idle.reset();return await this.home()}}
  catch(e){this.S=this.pass=this.secret=null}
  sessionStorage.removeItem('cb_sess');this.show()},
 logout(){sessionStorage.removeItem('cb_sess');this.S=this.pass=this.secret=this.date=null;Admin.ok=false;Admin.apass=null;clearTimeout(Idle.t);$('#pad').classList.remove('open');this.show()}
};
