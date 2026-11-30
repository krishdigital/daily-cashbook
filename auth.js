const Auth={S:null,secret:null,pass:null,
 async show(){view('<h1>Daily Cashbook</h1><p>Loading…</p>');
  try{this.all=await DB.branches()}catch(e){return view(`<h1>Daily Cashbook</h1><p class="err">${e.message}. Check your connection and reload.</p>`)}
  const regions=[...new Set(this.all.map(b=>b.region))];
  view(`<h1>Choose your region</h1><div class="grid">${regions.map(r=>`<button class="btn" onclick="Auth.pickRegion('${r}')">${r}</button>`).join('')}</div>`)},
 pickRegion(r){view(`<h1>${r}: choose your branch</h1><div class="grid">${this.all.filter(b=>b.region==r).map(b=>`<button class="btn" onclick="Auth.pickBranch('${b.branch_code}')">${b.branch_name}</button>`).join('')}</div>
  <p><button class="btn" onclick="Auth.show()">Back</button></p>`)},
 pickBranch(code){this.b=this.all.find(x=>x.branch_code==code);
  view(`<h1>${this.b.branch_name}</h1><label>Passcode</label><div style="display:flex;gap:8px"><input id="pw" type="password" autocomplete="off">
  <button class="btn" style="width:96px;text-align:center" onclick="const p=$('#pw');p.type=p.type=='password'?'text':'password'">Show</button></div>
  <p class="err" id="err"></p><button class="btn pri" id="go" onclick="Auth.login()">Log in</button>
  <p><button class="btn" onclick="Auth.pickRegion('${this.b.region}')">Back</button></p>`);
  $('#pw').addEventListener('keydown',e=>e.key=='Enter'&&Auth.login())},
 async login(){const pw=$('#pw').value;$('#go').disabled=true;
  try{const s=await DB.rpc('verify_branch_login',{p_branch_code:this.b.branch_code,p_passcode:pw});
   if(!s){$('#err').textContent='Wrong passcode. Try again.';$('#go').disabled=false;return}
   this.S=s;this.secret=s.apps_script_secret;this.pass=pw;await this.home()}
  catch(e){$('#err').textContent=e.message;$('#go').disabled=false}},
 async home(){this.date=today();this.cats=await DB.categories();
  this.day=await DB.rpc('get_entry',{p_branch:this.S.branch_code,p_pass:this.pass,p_date:this.date});const d=this.day;
  view(`<div class="top"><div><h1 style="margin:0">${this.S.branch_name}</h1><small>${this.date}</small></div><span class="pill">Today's B/F: ${fmt(d.bf_amount)}</span></div>
  <div class="grid" style="margin-top:20px"><button class="tile" onclick="Expenses.screen()">Expenses<small>Today: ${fmt(d.total_expenses)}</small></button>
  <button class="tile" onclick="Sales.screen()">Sales<small>C/F: ${fmt(d.cf_amount)}</small></button>
  <button class="tile" onclick="Admin.screen()">Settings<small>Appearance and admin tools</small></button></div>
  <div class="foot"><span>${d.synced_to_sheet?'Synced to Google Sheet ✓':'Pending sync'}</span><button onclick="Auth.logout()">Log out</button></div>`)},
 logout(){this.S=this.pass=this.secret=null;Admin.ok=false;Admin.apass=null;this.show()}
};
