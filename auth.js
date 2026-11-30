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
   this.S=s;this.secret=s.apps_script_secret;this.pass=pw;await this.home()}
  catch(e){$('#err').textContent=e.message;$('#go').disabled=false}},
 async home(){Lang.redraw=null;this.date=today();this.cats=await DB.categories();
  this.day=await DB.rpc('get_entry',{p_branch:this.S.branch_code,p_pass:this.pass,p_date:this.date});const d=this.day;
  view(`<div class="top"><div><h1 style="margin:0">${this.S.branch_name}</h1><small>${this.date}</small></div><span class="pill">${t('bf')} ${fmt(d.bf_amount)}</span></div>
  <div class="grid" style="margin-top:20px"><button class="tile" onclick="Expenses.screen()">${t('exp')}<small>${t('today')}: ${fmt(d.total_expenses)}</small></button>
  <button class="tile" onclick="Sales.screen()">${t('sales')}<small>${t('cf')}: ${fmt(d.cf_amount)}</small></button>
  <button class="tile" onclick="Admin.screen()">${t('set')}<small>${t('setSub')}</small></button></div>
  <div class="foot"><span>${d.synced_to_sheet?t('synced'):t('pending')}</span><button onclick="Auth.logout()">${t('logout')}</button></div>`)},
 logout(){this.S=this.pass=this.secret=null;Admin.ok=false;Admin.apass=null;this.show()}
};
