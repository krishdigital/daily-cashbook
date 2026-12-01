const Auth={S:null,secret:null,pass:null,
 head(title){return `<div class="top"><h1 style="margin:0">${title}</h1>${Lang.seg('width:170px')}</div><div style="height:12px"></div>`},
 async show(){Lang.redraw=()=>Auth.show();view(this.head(t('title'))+`<p>${t('loading')}</p>`);
  try{this.all=await DB.branches()}catch(e){return view(this.head(t('title'))+`<p class="err">${e.message}. ${t('loadFail')}</p>`)}
  const regions=[...new Set(this.all.map(b=>b.region))];
  view(this.head(t('region'))+`<div class="grid">${regions.map(r=>`<button class="btn" onclick="Auth.pickRegion('${r}')">${tr(r)}</button>`).join('')}</div>`)},
 pickRegion(r){Lang.redraw=()=>Auth.pickRegion(r);
  view(this.head(t('branchIn',tr(r)))+`<div class="grid">${this.all.filter(b=>b.region==r).map(b=>`<button class="btn" onclick="Auth.pickBranch('${b.branch_code}')">${b.branch_name}</button>`).join('')}</div>
  <p><button class="btn" onclick="Auth.show()">${t('back')}</button></p>`)},
 pickBranch(code){this.b=this.all.find(x=>x.branch_code==code);Lang.redraw=()=>Auth.pickBranch(code);
  view(this.head(this.b.branch_name)+`<label>${t('pass')}</label><div style="display:flex;gap:8px"><input id="pw" type="password" autocomplete="off">
  <button class="btn" style="width:110px;text-align:center" onclick="const p=$('#pw');p.type=p.type=='password'?'text':'password'">${t('show')}</button></div>
  <p class="err" id="err"></p><button class="btn pri" id="go" onclick="Auth.login()">${t('login')}</button>
  <p><button class="btn" onclick="Auth.pickRegion('${this.b.region}')">${t('back')}</button></p>`);
  $('#pw').addEventListener('keydown',e=>e.key=='Enter'&&Auth.login())},
 async login(){const pw=$('#pw').value;$('#go').disabled=true;
  try{const s=await DB.rpc('verify_branch_login',{p_branch_code:this.b.branch_code,p_passcode:pw});
   if(!s){$('#err').textContent=t('wrong');$('#go').disabled=false;return}
   this.S=s;this.secret=s.apps_script_secret;this.pass=pw;Idle.reset();await this.home()}
  catch(e){$('#err').textContent=e.message;$('#go').disabled=false}},
 async home(){Lang.redraw=null;this.date=await DB.rpc('server_today',{});this.cats=await DB.categories();
  this.day=await DB.rpc('get_entry',{p_branch:this.S.branch_code,p_pass:this.pass,p_date:this.date});
  this.contacts=(await DB.rpc('get_contacts',{p_branch:this.S.branch_code,p_pass:this.pass}).catch(()=>[]))||[];
  const d=this.day,pend=d.id&&!d.synced_to_sheet;
  view(`<div class="top"><div><h1 style="margin:0">${this.S.branch_name}</h1><small>${this.date}</small></div><span class="pill">${t('bf')} ${fmt(d.bf_amount)}</span></div>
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
 async syncNow(){const b=$('#syncbtn');if(b){b.disabled=true;b.textContent=t('syncing')}const ok=await this.syncPending();if(!ok&&b){b.disabled=false;b.textContent=t('syncNow')}},
 logout(){this.S=this.pass=this.secret=null;Admin.ok=false;Admin.apass=null;clearTimeout(Idle.t);$('#pad').classList.remove('open');this.show()}
};
