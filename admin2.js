Object.assign(Admin,{
 bar(title){return `<div class="top"><h1>${title}</h1><button class="btn" style="width:auto" onclick="Admin.screen()">${t('back')}</button></div>`},
 async dash(date=Auth.date){Lang.redraw=()=>Admin.dash(date);
  const rows=await DB.rpc('admin_dashboard',{p_pass:this.apass,p_date:date}),S=(a,k)=>a.reduce((s,r)=>s+Number(r[k]),0),pend=rows.filter(r=>!r.locked);
  const regs=[...new Set(rows.map(r=>r.region))];
  view(this.bar(t('dash'))+`<input type="date" value="${date}" onchange="Admin.dash(this.value)">
  <div class="sum"><div class="row"><span>${t('submitted')}</span><span>${rows.length-pend.length} / ${rows.length}</span></div>
  <div class="row"><span>${t('allSales')}</span><span>${fmt(S(rows,'cash')+S(rows,'card')+S(rows,'pickme'))}</span></div><div class="row"><span>${t('totExp')}</span><span>${fmt(S(rows,'exp'))}</span></div></div>
  ${pend.length?`<h2>${t('notSub')} (${pend.length})</h2>${pend.map(r=>`<div class="row"><span>${esc(r.name)}</span><span style="color:var(--mute)">${tr(r.region)}</span></div>`).join('')}`:''}
  ${regs.map(g=>{const a=rows.filter(r=>r.region==g);return `<h2>${tr(g)}: ${fmt(S(a,'cash')+S(a,'card')+S(a,'pickme'))}</h2>${a.map(r=>`<div class="row"><span>${r.locked?'✓':'…'} ${esc(r.name)}</span><span>${fmt(Number(r.cash)+Number(r.card)+Number(r.pickme))}</span></div>`).join('')}`}).join('')}`,true)},
 async audit(){Lang.redraw=()=>Admin.audit();const rows=await DB.rpc('admin_audit',{p_pass:this.apass,p_limit:60});
  const F={bf_amount:'B/F',pos_cash_sale:'Cash',card_sale:'Card',pickme_sale:'PickMe/Uber',total_expenses:'Expenses',cash_out:'Excess/Short',cf_amount:'C/F',is_locked:'Locked'};
  const diff=r=>!r.old_row?'New entry':Object.keys(F).filter(k=>String(r.old_row[k])!=String(r.new_row[k])).map(k=>`${F[k]}: ${r.old_row[k]} → ${r.new_row[k]}`).join('; ')||'Re-saved, no change';
  view(this.bar(t('audit'))+(rows.length?rows.map(r=>`<div class="row" style="align-items:flex-start"><span><b>${esc(r.branch_code)}</b> ${r.entry_date} · ${r.actor}<br><small style="color:var(--mute)">${esc(diff(r))}</small></span><small>${colTime(r.at)}</small></div>`).join(''):`<p>${t('noHist')}</p>`),true)},
 exportUi(){const d=Auth.date;view(this.bar(t('exportCsv'))+`<label>${t('from')}</label><input type="date" id="xf" value="${d.slice(0,8)}01"><label>${t('to')}</label><input type="date" id="xt" value="${d}">
  <p class="err" id="err"></p><button class="btn pri" onclick="Admin.doExport()">${t('download')}</button>`)},
 async doExport(){try{const f=$('#xf').value,to=$('#xt').value,rows=await DB.rpc('admin_export',{p_pass:this.apass,p_from:f,p_to:to});
  const pc=[...new Set(rows.flatMap(r=>Object.keys(r.pos_breakdown||{})))],cats=[...new Set(rows.flatMap(r=>Object.keys(r.expenses_json||{})))],q=v=>`"${String(v??'').replace(/"/g,'""')}"`;
  const head=['Date','Region','Branch','B/F','POS Cash Sale','Card Sale','PickMe/Uber Sale','Total Sale Today',...cats,'Total Expenses','Net Sales','Excess / Short','Daily Net Cash','C/F','Locked','Expense Note','Sales Note',...pc];
  const lines=rows.map(r=>[r.entry_date,r.region,r.branch_name,r.bf_amount,r.pos_cash_sale,r.card_sale,r.pickme_sale,r.total_sale,...cats.map(c=>(r.expenses_json||{})[c]??0),r.total_expenses,r.net_sales,r.cash_out??'',r.daily_net_cash,r.cf_amount,r.is_locked?'Yes':'No',r.exp_note,r.sales_note,...pc.map(c=>(r.pos_breakdown||{})[c]??'')].map(q).join(','));
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+[head.map(q).join(','),...lines].join('\n')],{type:'text/csv'}));a.download=`cashbook_${f}_to_${to}.csv`;a.click()}catch(e){$('#err').textContent=e.message}},
 passUi(){view(this.bar(t('passcodes'))+`<label>${t('branch')}</label><select id="pb"><option value="ADMIN">${t('adminPin')}</option>${Auth.all.map(b=>`<option value="${b.branch_code}">${esc(b.branch_name)}</option>`).join('')}</select>
  <label>${t('newPass')}</label><input id="pn" type="text" autocomplete="off"><p class="err" id="err"></p><button class="btn pri" onclick="Admin.doPass()">${t('save')}</button>`)},
 async doPass(){try{const b=$('#pb').value,n=$('#pn').value;await DB.rpc('admin_set_passcode',{p_pass:this.apass,p_branch:b,p_new:n});if(b=='ADMIN')this.apass=n;$('#pn').value='';$('#err').style.color='var(--good)';$('#err').textContent=t('done')}catch(e){$('#err').style.color='';$('#err').textContent=e.message}}
});

Object.assign(Admin,{async usage(){try{const u=await DB.rpc('admin_db_usage',{p_pass:this.apass}),lim=500*1048576,used=Number(u.bytes),left=Math.max(0,100-used/lim*100),
 c=left>40?'var(--good)':left>15?'#b36b00':'#c0392b',mb=n=>(n/1048576).toFixed(1);
 $('#usage').innerHTML=`<div class="top"><b>🔋 ${t('storage')}</b><span>${left.toFixed(1)}% left</span></div>
 <div style="display:flex;align-items:center;margin:6px 0"><div style="flex:1;height:18px;border:2px solid var(--line);border-radius:6px;overflow:hidden"><div style="width:${left}%;height:100%;background:${c};transition:width .6s"></div></div><div style="width:5px;height:10px;background:var(--line);border-radius:0 3px 3px 0"></div></div>
 <small style="color:var(--mute)">${mb(used)} MB of 500 MB used · ${u.entries} day entries · ${u.audit} audit rows</small>`}catch(e){const d=$('#usage');d&&(d.innerHTML='')}}});
