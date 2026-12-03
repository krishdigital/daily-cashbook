const Keypad={v:'',cb:null,
 num(){const n=Number(this.v);return isNaN(n)?0:n},
 show(){if(this.v=='-')return '-';const neg=this.v.startsWith('-'),[i,f]=this.v.replace('-','').split('.');return (neg?'-':'')+Number(i||0).toLocaleString('en-LK')+(f!==undefined?'.'+f:'')},
 open(name,cur,cb,neg){this.v=cur?String(cur):'';this.cb=cb;$('#padName').textContent=name;
  const z=$('#padKeys [data-z]');z.textContent=neg?'±':'00';z.dataset.k=neg?'±':'00';$('#padVal').textContent=this.show();$('#pad').classList.add('open')},
 press(k){if(k=='Done'){Sound.tap();return this.close()}if(k=='C')Sound.clear();else Sound.tick();
  if(k=='C')this.v='';else if(k=='⌫')this.v=this.v.slice(0,-1);
  else if(k=='±')this.v=this.v.startsWith('-')?this.v.slice(1):'-'+this.v;
  else if(k=='.'){if(!this.v.includes('.'))this.v=(this.v==''||this.v=='-'?this.v+'0':this.v)+'.'}
  else{const n=this.v+k;if(!/^-?\d{0,9}(\.\d{0,2})?$/.test(n))return;this.v=n.replace(/^(-?)0+(?=\d)/,'$1')}
  $('#padVal').textContent=this.show();this.cb&&this.cb(this.num(),false)},
 close(){$('#pad').classList.remove('open');const c=this.cb;this.cb=null;c&&c(this.num(),true)}};
(()=>{const s=document.createElement('style');s.textContent='#pad .keys .done{grid-column:span 1}';document.head.appendChild(s)})();
$('#padKeys').innerHTML=['1','2','3','4','5','6','7','8','9','.','0','⌫','C','00','Done'].map(k=>`<button class="${k=='Done'?'done':''}" data-k="${k}" ${k=='00'?'data-z="1"':''}>${k}</button>`).join('');
$('#padKeys').onclick=e=>{const k=e.target.dataset.k;k&&Keypad.press(k)};
document.addEventListener('keydown',e=>{if(!$('#pad').classList.contains('open'))return;
 if(/^[\d.]$/.test(e.key))Keypad.press(e.key);else if(e.key=='-'||e.key=='+')Keypad.press('±');else if(e.key=='Backspace')Keypad.press('⌫');else if(e.key=='Enter'||e.key=='Escape')Keypad.press('Done')});
