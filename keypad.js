const Keypad={v:'',cb:null,
 show(){const[i,f]=this.v.split('.');return Number(i||0).toLocaleString('en-LK')+(f!==undefined?'.'+f:'')},
 open(name,cur,cb){this.v=cur?String(cur):'';this.cb=cb;$('#padName').textContent=name;$('#padVal').textContent=this.show();$('#pad').classList.add('open')},
 press(k){if(k=='Done')return this.close();
  if(k=='C')this.v='';else if(k=='⌫')this.v=this.v.slice(0,-1);
  else if(k=='.'){if(!this.v.includes('.'))this.v=(this.v||'0')+'.'}
  else{const n=this.v+k;if(!/^\d{0,9}(\.\d{0,2})?$/.test(n))return;this.v=n.replace(/^0+(?=\d)/,'')}
  $('#padVal').textContent=this.show();this.cb&&this.cb(Number(this.v||0),false)},
 close(){$('#pad').classList.remove('open');const c=this.cb;this.cb=null;c&&c(Number(this.v||0),true)}};
(()=>{const s=document.createElement('style');s.textContent='#pad .keys .done{grid-column:span 1}';document.head.appendChild(s)})();
$('#padKeys').innerHTML=['1','2','3','4','5','6','7','8','9','.','0','⌫','C','00','Done'].map(k=>`<button class="${k=='Done'?'done':''}" data-k="${k}">${k}</button>`).join('');
$('#padKeys').onclick=e=>{const k=e.target.dataset.k;k&&Keypad.press(k)};
document.addEventListener('keydown',e=>{if(!$('#pad').classList.contains('open'))return;
 if(/^[\d.]$/.test(e.key))Keypad.press(e.key);else if(e.key=='Backspace')Keypad.press('⌫');else if(e.key=='Enter'||e.key=='Escape')Keypad.press('Done')});
