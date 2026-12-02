const Admin={ok:false,apass:null,
 screen(){Lang.redraw=()=>Admin.screen();const col={navy:'#1f3a68',emerald:'#0d7a55',amber:'#b36b00',burgundy:'#7d1f3a',slate:'#4a5568'};
  view(`<div class="top"><h1>${t('set')}</h1><button class="btn" style="width:auto" onclick="Auth.home()">${t('back')}</button></div>
  <h2>${t('theme')}</h2>${Object.keys(col).map(s=>`<span class="sw" title="${s}" style="background:${col[s]}" onclick="Settings.set('accent','${s}')"></span>`).join('')}
  <h2>${t('look')}</h2>${Settings.seg('mode',[['light',t('light')],['dark',t('dark')],['system',t('system')]])}
  <h2>${t('size')}</h2>${Settings.seg('size',[['normal',t('normal')],['large',t('large')],['xl',t('xl')]])}
  <h2>${t('sound')}</h2>${Settings.seg('sound',[['on','On'],['off','Off']])}
  <h2>${t('admin')}</h2>${this.ok?'<div id="usage" style="margin-bottom:12px"></div>':''}${this.ok?`<div class="grid"><button class="btn" onclick="Admin.dash()">${t('dash')}</button><button class="btn" onclick="Admin.editor()">${t('editEntries')}</button>
  <button class="btn" onclick="Admin.cats()">${t('manageCats')}</button><button class="btn" onclick="Admin.audit()">${t('audit')}</button>
  <button class="btn" onclick="Admin.exportUi()">${t('exportCsv')}</button><button class="btn" onclick="Admin.passUi()">${t('passcodes')}</button></div>`
  :`<input id="ap" type="password" placeholder="${t('adminPass')}"><p class="err" id="err"></p><button class="btn pri" onclick="Admin.login()">${t('adminLogin')}</button>`}`);if(this.ok)this.usage()},
 async login(){try{const v=await DB.rpc('verify_admin_login',{p_passcode:$('#ap').value});if(!v){Sound.error();$('#err').textContent=t('adminWrong');return}this.ok=true;this.apass=$('#ap').value;this.screen()}catch(e){$('#err').textContent=e.message}},
 async editor(b=Auth.S.branch_code,date=Auth.date){Lang.redraw=()=>Admin.editor(b,date);
  const e=await DB.rpc('get_entry',{p_branch:b,p_pass:this.apass,p_date:date});this.cur=e;this.eb=b;const x=e.expenses_json||{};
  view(`<div class="top"><h1>${t('editTitle')}</h1><button class="btn" style="width:auto" onclick="Admin.screen()">${t('back')}</button></div>
  <div class="admin-grid"><div><label>${t('branch')}</label><select onchange="Admin.editor(this.value,'${date}')">${Auth.all.map(r=>`<option value="${r.branch_code}" ${r.branch_code==b?'selected':''}>${r.branch_name}</option>`).join('')}</select>
  <label>${t('date')}</label><input type="date" value="${date}" onchange="Admin.editor('${b}',this.value)">
  ${[['bf','B/F',e.bf_amount],['cash',t('cash'),e.pos_cash_sale],['card',t('card'),e.card_sale],['pm',t('pickme'),e.pickme_sale],['n',t('cashOut'),e.cash_out]].map(f=>`<label>${f[1]}</label><input id="f_${f[0]}" type="number" step="0.01" value="${f[2]??''}">`).join('')}
  <label><input type="checkbox" id="lk" style="width:auto;min-height:0" ${e.is_locked?'checked':''}> ${t('lockDay')}</label>
  <label><input type="checkbox" id="rc" style="width:auto;min-height:0" checked> ${t('recalc')}</label></div>
  <div><label>${t('exp')}</label>${Auth.cats.map(c=>`<div class="row"><span>${tc(c.name)}</span><input style="width:150px" type="number" step="0.01" data-c="${esc(c.name)}" value="${x[c.name]||0}"></div>`).join('')}</div></div>
  <p class="err" id="err"></p><button class="btn pri" onclick="Admin.save('${date}')">${t('saveChanges')}</button>`,true)},
 async save(date){if(this.cur.id&&!confirm(t('confirmUpd')))return;const exp={};document.querySelectorAll('[data-c]').forEach(i=>exp[i.dataset.c]=Number(i.value||0));
  try{const n=$('#f_n').value;const rows=await DB.rpc('save_entry',{p_branch:this.eb,p_pass:this.apass,p_date:date,p_bf:Number($('#f_bf').value),p_cash:Number($('#f_cash').value),p_card:Number($('#f_card').value),p_exp:exp,p_recalc:$('#rc').checked,
    p_lock:$('#lk').checked,p_cash_out:n===''?null:Number(n),p_pickme:Number($('#f_pm').value||0),p_exp_note:this.cur.exp_note??null,p_sales_note:this.cur.sales_note??null});
   const sid=await DB.rpc('admin_branch_sheet',{p_branch:this.eb,p_pass:this.apass});
   const ok=await Sales.sync(rows,sid,this.eb,this.apass);
   alert(ok?t('savedSynced'):t('savedPending'));this.editor(this.eb,date)}catch(e){$('#err').textContent=e.message}},
 async cats(){Lang.redraw=()=>Admin.cats();const all=await DB.categories(true);
  view(`<div class="top"><h1>${t('categories')}</h1><button class="btn" style="width:auto" onclick="Admin.screen()">${t('back')}</button></div>
  ${all.map(c=>`<div class="row"><input id="n${c.id}" value="${esc(c.name)}"><button class="btn" style="width:120px;text-align:center" onclick="Admin.catSave(${c.id},${!c.is_active})">${c.is_active?t('hide'):t('showC')}</button>
  <button class="btn pri" style="width:100px" onclick="Admin.catSave(${c.id},${c.is_active})">${t('save')}</button></div>`).join('')}
  <h2>${t('addCat')}</h2><input id="nn" placeholder="${t('addCatPh')}"><button class="btn pri" onclick="Admin.catAdd()">${t('addCat')}</button>`)},
 async catSave(id,act){await DB.rpc('admin_category',{p_pass:this.apass,p_id:id,p_name:$('#n'+id).value,p_active:act});Auth.cats=await DB.categories();this.cats()},
 async catAdd(){const n=$('#nn').value.trim();if(!n)return;await DB.rpc('admin_category',{p_pass:this.apass,p_id:null,p_name:n,p_active:true});Auth.cats=await DB.categories();this.cats()}
};
