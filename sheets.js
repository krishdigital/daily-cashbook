const Sheets={
 payload(rows,cats){return rows.map(r=>({date:r.entry_date,bf:r.bf_amount,cash:r.pos_cash_sale,card:r.card_sale,total:r.total_expenses,cf:r.cf_amount,
  pickme:r.pickme_sale||0,netCash:r.net_cash_sale||0,cashOut:r.cash_out,dnc:r.daily_net_cash,pos:r.pos_breakdown||{},saved:r.last_saved||null,exp:Object.fromEntries(cats.map(c=>[c,(r.expenses_json||{})[c]??0]))}))},
 async send(sheetId,rows,cats,tries=3){
  for(let i=0;i<tries;i++){try{
   const r=await fetch(CFG.SCRIPT_URL,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({secret:Auth.secret,sheet_id:sheetId,rows:this.payload(rows,cats)})});
   const j=await r.json();if(j.ok){Sheets.lastError='';return true}throw new Error(j.error||'Unexpected reply')}catch(e){const m=e.message||String(e);Sheets.lastError=(e instanceof TypeError||/load failed|failed to fetch|networkerror/i.test(m))?'Cannot reach the Google Apps Script web app ('+m+'). Check it is deployed with access "Anyone" and that SCRIPT_URL in config.js is the current /exec URL.':m;if(i==tries-1)return false;await new Promise(r=>setTimeout(r,1500*(i+1)))}}}
};
