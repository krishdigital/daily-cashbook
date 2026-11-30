const Expenses={sel:null,
 screen(){this.e={...(Auth.day.expenses_json||{})};
  view(`<div class="top"><h1>${t('exp')}</h1><button class="btn" style="width:auto" onclick="Auth.home()">${t('back')}</button></div><div id="list"></div>
  <div class="bar"><div><b id="tot"></b><button class="btn pri" id="sv" onclick="Expenses.save()">${t('saveExp')}</button></div></div>`);this.draw()},
 total:()=>Object.values(Expenses.e).reduce((a,b)=>a+Number(b||0),0),
 draw(){$('#list').innerHTML=Auth.cats.map((c,i)=>`<div class="row ${this.sel==c.name?'sel':''}"><span>${i+1}. ${tc(c.name)}</span>
  <button class="amt" onclick="Expenses.edit(${JSON.stringify(c.name).replace(/"/g,'&quot;')})">${fmt(this.e[c.name])}</button></div>`).join('');$('#tot').textContent=t('total')+' '+fmt(this.total())},
 edit(n){this.sel=n;this.draw();Keypad.open(tc(n),this.e[n],(v,done)=>{this.e[n]=v;if(done)this.sel=null;this.draw()})},
 async save(){$('#sv').disabled=true;$('#sv').textContent=t('saving');const d=Auth.day;
  try{const rows=await DB.rpc('save_entry',{p_branch:Auth.S.branch_code,p_pass:Auth.pass,p_date:Auth.date,p_bf:d.bf_amount,p_cash:d.pos_cash_sale,p_card:d.card_sale,p_exp:this.e});
   const ok=await Sales.sync(rows);if(!ok)alert(t('pendMsg'));await Auth.home()}
  catch(e){alert(t('notSaved')+e.message);$('#sv').disabled=false;$('#sv').textContent=t('saveExp')}}
};
