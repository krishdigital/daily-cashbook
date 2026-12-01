const Sales={n:null,
 screen(){const d=Auth.day,L=d.is_locked;this.L=L;this.c=Number(d.pos_cash_sale||0);this.k=Number(d.card_sale||0);this.n=d.cash_counted==null?null:Number(d.cash_counted);
  view(`<div class="top"><h1>${t('sales')}</h1><button class="btn" style="width:auto" onclick="Auth.home()">${t('back')}</button></div>
  ${L?`<p class="err" style="font-weight:600">🔒 ${t('locked')}</p>`:''}
  <div class="row"><span>${t('bfLocked')}</span><b>${fmt(d.bf_amount)}</b></div>
  <div class="row"><span>${t('cash')}</span><button class="amt" id="c" ${L?'disabled':''} onclick="Sales.edit('c')"></button></div>
  <div class="row"><span>${t('card')}</span><button class="amt" id="k" ${L?'disabled':''} onclick="Sales.edit('k')"></button></div>
  <div class="sum" id="sum"></div>
  <div class="row"><span>${t('counted')}</span><button class="amt" id="n" ${L?'disabled':''} onclick="Sales.edit('n')"></button></div>
  <div class="foot" style="margin:6px 0 14px"><span id="var"></span>${L?'':`<button onclick="Sales.n=null;Sales.draw()">${t('clear')}</button>`}</div>
  <label>${t('note')}</label><textarea id="sn" style="${TA}" ${L?'disabled':''}>${esc(d.sales_note)}</textarea>
  <p class="err" id="err"></p>${L?'':`<button class="btn pri" id="sv" onclick="Sales.save()">${t('saveSync')}</button>`}`);this.draw()},
 cf(){return Number(Auth.day.bf_amount)+this.c-Number(Auth.day.total_expenses)},
 draw(){const x=Number(Auth.day.total_expenses),cf=this.cf();$('#c').textContent=fmt(this.c);$('#k').textContent=fmt(this.k);
  $('#n').textContent=this.n==null?t('tapEnter'):fmt(this.n);
  $('#sum').innerHTML=`<div class="row"><span>${t('totExp')}</span><span>${fmt(x)}</span></div><div class="row"><span>${t('net')}</span><span>${fmt(this.c-x)}</span></div>
  <div class="row"><span>${t('tns')}</span><span>${fmt(this.c+this.k-x)}</span></div><div class="row"><span>${t('close')}</span><span>${fmt(cf)}</span></div>`;
  const v=$('#var');if(this.n==null)v.textContent='';else{const df=this.n-cf;v.textContent=df==0?t('match'):(df<0?t('short')+': '+fmt(-df):t('excess')+': '+fmt(df));v.style.color=df==0?'var(--good)':'#c0392b'}},
 edit(k){Keypad.open(k=='n'?t('counted'):t(k=='c'?'cash':'card'),this[k],v=>{this[k]=v;this.draw()})},
 async sync(rows,sheetId,branch,pass){const cats=[...new Set([...Auth.cats.map(c=>c.name),...rows.flatMap(r=>Object.keys(r.expenses_json||{}))])];
  const b=branch||Auth.S.branch_code,p=pass||Auth.pass;
  const ok=await Sheets.send(sheetId||Auth.S.google_sheet_id,rows,cats);
  if(ok)await DB.rpc('mark_synced',{p_branch:b,p_pass:p,p_dates:rows.map(r=>r.entry_date)});return ok},
 async save(){const d=Auth.day,cf=this.cf();
  if(cf<0&&!confirm(t('negWarn').replace('{x}',fmt(cf))))return;
  $('#sv').disabled=true;$('#sv').textContent=t('saving');
  try{const rows=await DB.rpc('save_entry',{p_branch:Auth.S.branch_code,p_pass:Auth.pass,p_date:Auth.date,p_bf:d.bf_amount,p_cash:this.c,p_card:this.k,p_exp:d.expenses_json||{},
    p_lock:true,p_counted:this.n,p_exp_note:d.exp_note??null,p_sales_note:$('#sn').value});
   const ok=await this.sync(rows);if(!ok)alert(t('pendMsg'));await Auth.home()}
  catch(e){$('#err').textContent=t('notSaved')+e.message;$('#sv').disabled=false;$('#sv').textContent=t('saveSync')}}
};
