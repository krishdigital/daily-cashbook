const Admin={ok:false,apass:null,
 screen(){const col={navy:'#1f3a68',emerald:'#0d7a55',amber:'#b36b00',burgundy:'#7d1f3a',slate:'#4a5568'};
  view(`<div class="top"><h1>Settings</h1><button class="btn" style="width:auto" onclick="Auth.home()">Back</button></div>
  <h2>Theme color</h2>${Object.keys(col).map(s=>`<span class="sw" title="${s}" style="background:${col[s]}" onclick="Settings.set('accent','${s}')"></span>`).join('')}
  <h2>Appearance</h2>${Settings.seg('mode',[['light','Light'],['dark','Night'],['system','System']])}
  <h2>Text size</h2>${Settings.seg('size',[['normal','Normal'],['large','Large'],['xl','Extra large']])}
  <h2>Admin</h2>${this.ok?`<div class="grid"><button class="btn" onclick="Admin.editor()">Edit daily entries and B/F, C/F</button><button class="btn" onclick="Admin.cats()">Manage expense categories</button></div>`
  :`<input id="ap" type="password" placeholder="Admin passcode"><p class="err" id="err"></p><button class="btn pri" onclick="Admin.login()">Admin login</button>`}`)},
 async login(){try{const v=await DB.rpc('verify_admin_login',{p_passcode:$('#ap').value});if(!v){$('#err').textContent='Wrong admin passcode.';return}this.ok=true;this.apass=$('#ap').value;this.screen()}catch(e){$('#err').textContent=e.message}},
 async editor(b=Auth.S.branch_code,date=today()){
  const e=await DB.rpc('get_entry',{p_branch:b,p_pass:this.apass,p_date:date});this.eb=b;const x=e.expenses_json||{};
  view(`<div class="top"><h1>Edit entry</h1><button class="btn" style="width:auto" onclick="Admin.screen()">Back</button></div>
  <div class="admin-grid"><div><label>Branch</label><select onchange="Admin.editor(this.value,'${date}')">${Auth.all.map(r=>`<option value="${r.branch_code}" ${r.branch_code==b?'selected':''}>${r.branch_name}</option>`).join('')}</select>
  <label>Date</label><input type="date" value="${date}" onchange="Admin.editor('${b}',this.value)">
  ${[['bf','B/F',e.bf_amount],['cash','POS (Cash) Sale',e.pos_cash_sale],['card','Card Sale',e.card_sale]].map(f=>`<label>${f[1]}</label><input id="f_${f[0]}" type="number" value="${f[2]}">`).join('')}
  <label><input type="checkbox" id="rc" style="width:auto;min-height:0" checked> Recalculate &amp; update next day's B/F</label></div>
  <div><label>Expenses</label>${Auth.cats.map(c=>`<div class="row"><span>${c.name}</span><input style="width:150px" type="number" data-c="${c.name}" value="${x[c.name]||0}"></div>`).join('')}</div></div>
  <p class="err" id="err"></p><button class="btn pri" onclick="Admin.save('${date}')">Save changes</button>`,true)},
 async save(date){const exp={};document.querySelectorAll('[data-c]').forEach(i=>exp[i.dataset.c]=Number(i.value||0));
  try{const rows=await DB.rpc('save_entry',{p_branch:this.eb,p_pass:this.apass,p_date:date,p_bf:Number($('#f_bf').value),p_cash:Number($('#f_cash').value),p_card:Number($('#f_card').value),p_exp:exp,p_recalc:$('#rc').checked});
   const sid=await DB.rpc('admin_branch_sheet',{p_branch:this.eb,p_pass:this.apass});
   const ok=await Sales.sync(rows,sid,this.eb,this.apass);
   alert(ok?'Saved and synced.':'Saved. Sheet sync is pending.');this.editor(this.eb,date)}catch(e){$('#err').textContent=e.message}},
 async cats(){const all=await DB.categories(true);
  view(`<div class="top"><h1>Categories</h1><button class="btn" style="width:auto" onclick="Admin.screen()">Back</button></div>
  ${all.map(c=>`<div class="row"><input id="n${c.id}" value="${c.name}"><button class="btn" style="width:110px;text-align:center" onclick="Admin.catSave(${c.id},${!c.is_active})">${c.is_active?'Hide':'Show'}</button>
  <button class="btn pri" style="width:90px" onclick="Admin.catSave(${c.id},${c.is_active})">Save</button></div>`).join('')}
  <h2>Add category</h2><input id="nn" placeholder="e.g. Electricity"><button class="btn pri" onclick="Admin.catAdd()">Add category</button>`)},
 async catSave(id,act){await DB.rpc('admin_category',{p_pass:this.apass,p_id:id,p_name:$('#n'+id).value,p_active:act});Auth.cats=await DB.categories();this.cats()},
 async catAdd(){const n=$('#nn').value.trim();if(!n)return;await DB.rpc('admin_category',{p_pass:this.apass,p_id:null,p_name:n,p_active:true});Auth.cats=await DB.categories();this.cats()}
};
