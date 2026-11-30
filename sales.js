const Sales={
 screen(){const d=Auth.day;this.c=Number(d.pos_cash_sale);this.k=Number(d.card_sale);
  view(`<div class="top"><h1>${t('sales')}</h1><button class="btn" style="width:auto" onclick="Auth.home()">${t('back')}</button></div>
  <div class="row"><span>${t('bfLocked')}</span><b>${fmt(d.bf_amount)}</b></div>
  <div class="row"><span>${t('cash')}</span><button class="amt" id="c" onclick="Sales.edit('c')"></button></div>
  <div class="row"><span>${t('card')}</span><button class="amt" id="k" onclick="Sales.edit('k')"></button></div>
  <div class="sum" id="sum"></div><p class="err" id="err"></p><button class="btn pri" id="sv" onclick="Sales.save()">${t('saveSync')}</button>`);this.draw()},
 draw(){const x=Number(Auth.day.total_expenses),bf=Number(Auth.day.bf_amount);$('#c').textContent=fmt(this.c);$('#k').textContent=fmt(this.k);
  $('#sum').innerHTML=`<div class="row"><span>${t('totExp')}</span><span>${fmt(x)}</span></div><div class="row"><span>${t('net')}</span><span>${fmt(this.c-x)}</span></div>
  <div class="row"><span>${t('tns')}</span><span>${fmt(this.c+this.k-x)}</span></div><div class="row"><span>${t('close')}</span><span>${fmt(bf+this.c-x)}</span></div>`},
 edit(k){Keypad.open(t(k=='c'?'cash':'card'),this[k],v=>{this[k]=v;this.draw()})},
 async sync(rows,sheetId,branch,pass){const cats=[...new Set([...Auth.cats.map(c=>c.name),...rows.flatMap(r=>Object.keys(r.expenses_json||{}))])];
  const b=branch||Auth.S.branch_code,p=pass||Auth.pass;
  const ok=await Sheets.send(sheetId||Auth.S.google_sheet_id,rows,cats);
  if(ok)await DB.rpc('mark_synced',{p_branch:b,p_pass:p,p_dates:rows.map(r=>r.entry_date)});return ok},
 async save(){$('#sv').disabled=true;$('#sv').textContent=t('saving');const d=Auth.day;
  try{const rows=await DB.rpc('save_entry',{p_branch:Auth.S.branch_code,p_pass:Auth.pass,p_date:Auth.date,p_bf:d.bf_amount,p_cash:this.c,p_card:this.k,p_exp:d.expenses_json||{}});
   const ok=await this.sync(rows);if(!ok)alert(t('pendMsg'));await Auth.home()}
  catch(e){$('#err').textContent=t('notSaved')+e.message;$('#sv').disabled=false;$('#sv').textContent=t('saveSync')}}
};
