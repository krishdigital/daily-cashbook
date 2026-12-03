const Admin={ok:false,apass:null,
 screen(){Lang.redraw=()=>Admin.screen();const col={navy:'#1f3a68',emerald:'#0d7a55',amber:'#b36b00',burgundy:'#7d1f3a',slate:'#4a5568'};
  view(`<div class="top"><h1>${t('set')}</h1><button class="btn" style="width:auto" onclick="Auth.home()">${t('back')}</button></div>
  <h2>${t('theme')}</h2>${Object.keys(col).map(s=>`<span class="sw" title="${s}" style="background:${col[s]}" onclick="Settings.set('accent','${s}')"></span>`).join('')}
  <h2>${t('look')}</h2>${Settings.seg('mode',[['light',t('light')],['dark',t('dark')],['system',t('system')]])}
  <h2>${t('size')}</h2>${Settings.seg('size',[['normal',t('normal')],['large',t('large')],['xl',t('xl')]])}
  <h2>${t('sound')}</h2>${Settings.seg('sound',[['on','On'],['off','Off']])}
  <h2>Support</h2>${Support.btn()}
  <h2>${t('admin')}</h2>${this.ok?'<div id="usage" style="margin-bottom:12px"></div>':''}${this.ok?`<div class="grid admin-tools"><button class="btn" onclick="Admin.dash()">${t('dash')}</button><button class="btn" onclick="Admin.editor()">${t('editEntries')}</button>
  <button class="btn" onclick="Admin.cats()">${t('manageCats')}</button><button class="btn" onclick="Admin.scats()">Manage sales categories</button><button class="btn" onclick="Admin.audit()">${t('audit')}</button>
  <button class="btn" onclick="Admin.exportUi()">${t('exportCsv')}</button><button class="btn" onclick="Admin.passUi()">${t('passcodes')}</button></div>`
  :`<div id="apbox" style="display:flex;gap:8px"><input id="ap" type="password" placeholder="${t('adminPass')}"><button class="btn" style="width:110px;text-align:center" onclick="const p=$('#ap');p.type=p.type=='password'?'text':'password'">${t('show')}</button></div><p class="err" id="err"></p><button class="btn pri" id="ago" onclick="Admin.login()">${t('adminLogin')}</button>`}`);
  if(this.ok)this.usage();else{$('#ap').addEventListener('keydown',e=>e.key=='Enter'&&Admin.login())}},
 async login(){const btn=$('#ago'),pw=$('#ap').value;btn.disabled=true;btn.innerHTML=Anim.spin(t('loading'));$('#err').textContent='';
  try{const v=await DB.rpc('verify_admin_login',{p_passcode:pw});
   if(!v){Sound.error();$('#err').textContent=t('adminWrong');btn.disabled=false;btn.textContent=t('adminLogin');Anim.shake('#apbox','#ap','#err');return}
   this.ok=true;this.apass=pw;await Overlay.adminWelcome();this.screen()}
  catch(e){Sound.error();$('#err').textContent=e.message;btn.disabled=false;btn.textContent=t('adminLogin');Anim.shake('#apbox','#ap','#err')}},
 async editor(b=Auth.S.branch_code,date=Auth.date){Lang.redraw=()=>Admin.editor(b,date);
  const e=await DB.rpc('get_entry',{p_branch:b,p_pass:this.apass,p_date:date});this.cur=e;this.eb=b;this.bf=Number(e.bf_amount);const x=e.expenses_json||{};
  const sc=await DB.salesCats(),bt=(Auth.all.find(r=>r.branch_code==b)||{}).sale_type||'restaurant',kinds=bt=='both'?['restaurant','bakery']:[bt],pb=e.pos_breakdown||{},prow=[];
  kinds.forEach(k=>sc.filter(c=>c.kind==k).forEach(c=>prow.push(KINDS[k]+': '+c.name)));Object.keys(pb).forEach(k=>{if(!prow.includes(k))prow.push(k)});
  const inp=(id,l,v)=>`<label>${l}</label><input id="f_${id}" type="number" step="0.01" value="${v??''}" oninput="Admin.recalcCF()">`;
  view(`<div class="top"><h1>${t('editTitle')}</h1><button class="btn" style="width:auto" onclick="Admin.screen()">${t('back')}</button></div>
  <div class="admin-grid"><div><label>${t('branch')}</label><select onchange="Admin.editor(this.value,'${date}')">${Auth.all.map(r=>`<option value="${r.branch_code}" ${r.branch_code==b?'selected':''}>${r.branch_name}</option>`).join('')}</select>
  <label>${t('date')}</label><input type="date" value="${date}" onchange="Admin.editor('${b}',this.value)">
  ${e.id?(e.is_locked?'<p class="err" style="font-weight:600">🔒 This day is locked</p>':'<p style="color:var(--good);font-weight:600">🔓 This day is unlocked (the manager can enter data)</p>'):''}
  <label>B/F (tap to change)</label><button class="amt" id="bfb" style="width:100%;text-align:left" onclick="Admin.bfAsk()">${fmt(e.bf_amount)} ✎</button>
  ${inp('cash',t('cash'),e.pos_cash_sale)}${inp('card',t('card'),e.card_sale)}${inp('pm',t('pickme'),e.pickme_sale)}${inp('n',t('cashOut'),e.cash_out)}
  <label>C/F</label><input id="f_cf" type="number" step="0.01" oninput="Admin.cfEdit()">
  <label><input type="checkbox" id="lk" style="width:auto;min-height:0" ${e.is_locked?'checked':''}> ${t('lockDay')}</label>
  <label><input type="checkbox" id="rc" style="width:auto;min-height:0" checked> ${t('recalc')}</label></div>
  <div><label>${t('exp')}</label>${Auth.cats.map(c=>`<div class="row"><span>${esc(c.name)}</span><input style="width:150px" type="number" step="0.01" data-c="${esc(c.name)}" value="${x[c.name]||0}" oninput="Admin.recalcCF()"></div>`).join('')}<label>POS Sales by category</label>${prow.map(k=>`<div class="row"><span>${esc(k)}</span><input style="width:150px" type="number" step="0.01" data-b="${esc(k)}" value="${pb[k]||0}" oninput="Admin.catSum()"></div>`).join('')}</div></div>
  <p class="err" id="err"></p><button class="btn pri" onclick="Admin.save('${date}')">${t('saveChanges')}</button>
  ${e.id?`<div class="grid" style="margin-top:10px">${e.is_locked?`<button class="btn" onclick="Admin.unlockDay('${date}')">🔓 Unlock this day</button>`:''}<button class="btn" style="color:#c0392b" onclick="Admin.clearDay('${date}')">🗑 Clear the data (keeps B/F)</button></div>`:''}`,true);this.recalcCF()},
 catSum(){let s=0,any=false;document.querySelectorAll('[data-b]').forEach(i=>{const v=Number(i.value||0);if(v){any=true;s+=v}});if(any)$('#f_cash').value=Math.round(s*100)/100;this.recalcCF()},
 sums(){let s=0;document.querySelectorAll('[data-c]').forEach(i=>s+=Number(i.value||0));return{ex:s,cash:Number($('#f_cash').value||0),card:Number($('#f_card').value||0),pm:Number($('#f_pm').value||0),o:Number($('#f_n').value||0)}},
 recalcCF(){const m=this.sums();$('#f_cf').value=Math.round((this.bf+m.cash-m.card-m.pm-m.ex+m.o)*100)/100},
 cfEdit(){const m=this.sums(),o=Number($('#f_cf').value||0)-this.bf-(m.cash-m.card-m.pm-m.ex);$('#f_n').value=Math.abs(o)<.005?'':Math.round(o*100)/100},
 bfAsk(){const pd=this.cur.prev_date,o=document.createElement('div');o.id='ov2';o.style.cssText='position:fixed;inset:0;background:rgba(10,18,32,.78);z-index:50;display:flex;align-items:center;justify-content:center;padding:16px';
  o.innerHTML=`<div class="ovcard"><h2>Change B/F?</h2><p>B/F is the previous day's C/F, so it cannot be edited on this day.</p>
  <p>${pd?`To change it, go to the previous day (<b>${dlabel(pd)}</b>) and change its <b>C/F amount</b>.`:'There is no earlier day for this branch, so you can set the opening B/F here.'}</p>
  <div class="grid"><button class="btn pri" onclick="Admin.bfGo()">Proceed</button><button class="btn" style="text-align:center" onclick="Admin.bfBack()">Back</button></div></div>`;document.body.appendChild(o)},
 bfBack(){const o=document.getElementById('ov2');o&&o.remove()},
 bfGo(){this.bfBack();const pd=this.cur.prev_date;if(pd)return this.editor(this.eb,pd);
  const v=prompt('Opening B/F amount',this.bf);if(v!==null&&v.trim()!==''&&!isNaN(Number(v))){this.bf=Number(v);$('#bfb').textContent=fmt(this.bf)+' ✎';this.recalcCF()}},
 async clearDay(date){Sound.warning();if(!confirm('Clear ALL data for '+dlabel(date)+'? B/F stays the same. Expenses, sales and notes become empty.'))return;
  Sound.clear();try{const rows=await DB.rpc('admin_clear_day',{p_pass:this.apass,p_branch:this.eb,p_date:date});
   const sid=await DB.rpc('admin_branch_sheet',{p_branch:this.eb,p_pass:this.apass});const ok=await Sales.sync(rows,sid,this.eb,this.apass);
   if(ok)Sound.syncDone();alert(ok?'Day cleared. B/F is unchanged.':'Day cleared. Sheet sync is pending.');this.editor(this.eb,date)}catch(e){$('#err').textContent=e.message}},
 async unlockDay(date){try{await DB.rpc('admin_unlock_day',{p_pass:this.apass,p_branch:this.eb,p_date:date});
   Sound.lock();alert('Unlocked. The manager can now enter data and tap Save & sync day to lock it again.');this.editor(this.eb,date)}catch(e){$('#err').textContent=e.message}},
 async save(date){if(this.cur.id){Sound.warning();if(!confirm(t('confirmUpd')))return}const exp={};document.querySelectorAll('[data-c]').forEach(i=>exp[i.dataset.c]=Number(i.value||0));
  const bd={};document.querySelectorAll('[data-b]').forEach(i=>{const v=Number(i.value||0);if(v>0)bd[i.dataset.b]=v});const cash=Number($('#f_cash').value||0),bdUse=Object.keys(bd).length&&Math.abs(Object.values(bd).reduce((a,b)=>a+b,0)-cash)<.005?bd:{};
  try{const n=$('#f_n').value;const rows=await DB.rpc('save_entry',{p_branch:this.eb,p_pass:this.apass,p_date:date,p_bf:this.bf,p_cash:cash,p_breakdown:bdUse,p_card:Number($('#f_card').value||0),p_pickme:Number($('#f_pm').value||0),p_exp:exp,p_recalc:$('#rc').checked,
    p_lock:$('#lk').checked,p_cash_out:n===''?null:Number(n),p_exp_note:this.cur.exp_note??null,p_sales_note:this.cur.sales_note??null});
   const sid=await DB.rpc('admin_branch_sheet',{p_branch:this.eb,p_pass:this.apass});
   const ok=await Sales.sync(rows,sid,this.eb,this.apass);
   if(ok)Sound.syncDone();alert(ok?t('savedSynced'):t('savedPending'));this.editor(this.eb,date)}catch(e){$('#err').textContent=e.message}},
 async cats(){Lang.redraw=()=>Admin.cats();const all=await DB.categories(true);
  view(`<div class="top"><h1>${t('categories')}</h1><button class="btn" style="width:auto" onclick="Admin.screen()">${t('back')}</button></div>
  ${all.map(c=>`<div class="row"><input id="n${c.id}" value="${esc(c.name)}"><button class="btn" style="width:120px;text-align:center" onclick="Admin.catSave(${c.id},${!c.is_active})">${c.is_active?t('hide'):t('showC')}</button>
  <button class="btn pri" style="width:100px" onclick="Admin.catSave(${c.id},${c.is_active})">${t('save')}</button></div>`).join('')}
  <h2>${t('addCat')}</h2><input id="nn" placeholder="${t('addCatPh')}"><button class="btn pri" onclick="Admin.catAdd()">${t('addCat')}</button>`)},
 async catSave(id,act){await DB.rpc('admin_category',{p_pass:this.apass,p_id:id,p_name:$('#n'+id).value,p_active:act});Auth.cats=await DB.categories();this.cats()},
 async catAdd(){const n=$('#nn').value.trim();if(!n)return;await DB.rpc('admin_category',{p_pass:this.apass,p_id:null,p_name:n,p_active:true});Auth.cats=await DB.categories();this.cats()}
};
