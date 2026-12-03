const Expenses={sel:null,
 screen(){this.e={...(Auth.day.expenses_json||{})};const L=Auth.day.is_locked;this.L=L;
  view(`<div class="top"><h1>${t('exp')}</h1><button class="btn" style="width:auto" onclick="Auth.home()">${t('back')}</button></div>
  ${L?`<p class="err" style="font-weight:600">🔒 ${t('locked')}</p>`:''}<div id="list"></div>
  <label>${t('note')}</label><textarea id="xn" style="${TA}" ${L?'disabled':''}>${esc(Auth.day.exp_note)}</textarea>
  ${L?'':`<div class="bar"><div><b id="tot"></b><button class="btn pri" id="sv" onclick="Expenses.save()">${t('saveExp')}</button></div></div>`}`);this.draw()},
 total:()=>Object.values(Expenses.e).reduce((a,b)=>a+Number(b||0),0),
 draw(){$('#list').innerHTML=Auth.cats.map((c,i)=>`<div class="row ${this.sel==c.name?'sel':''}"><span>${i+1}. ${tc(c.name)}</span>
  <button class="amt" ${this.L?'disabled':''} onclick="Expenses.edit(${esc(JSON.stringify(c.name))})">${fmt(this.e[c.name])}</button></div>`).join('');
  const x=$('#tot');x&&(x.textContent=t('total')+' '+fmt(this.total()))},
 edit(n){this.sel=n;this.draw();Keypad.open(tc(n),this.e[n],(v,done)=>{this.e[n]=v;if(done)this.sel=null;this.draw()})},
 async save(){const btn=$('#sv');btn.disabled=true;btn.innerHTML=Anim.spin(t('saving'));const d=Auth.day;
  Overlay.syncing('Saving expenses…');
  try{const rows=await DB.rpc('save_entry',{p_branch:Auth.S.branch_code,p_pass:Auth.pass,p_date:Auth.date,p_bf:d.bf_amount,p_cash:d.pos_cash_sale||0,p_breakdown:d.pos_breakdown||{},p_card:d.card_sale||0,p_exp:this.e,
    p_lock:false,p_cash_out:d.cash_out??null,p_pickme:d.pickme_sale||0,p_exp_note:$('#xn').value,p_sales_note:d.sales_note??null});
   Overlay.updateSync('Syncing to Google Sheet…');
   const ok=await Sales.sync(rows);
   await Overlay.hideSync();
   if(!ok)alert(t('pendMsg')+(Sheets.lastError?'\n\nReason: '+Sheets.lastError:''));
   Sound.syncDone();Overlay.toast(ok?'Expenses saved & synced ✓':'Expenses saved (sync pending)');
   await Auth.home()}
  catch(e){await Overlay.hideSync();Sound.error();alert(t('notSaved')+e.message);btn.disabled=false;btn.textContent=t('saveExp')}}
};
