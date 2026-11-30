const Keypad={v:'',cb:null,
 open(name,cur,cb){this.v=cur?String(cur):'';this.cb=cb;$('#padName').textContent=name;$('#padVal').textContent=Number(this.v||0).toLocaleString('en-LK');$('#pad').classList.add('open')},
 press(k){if(k=='Done')return this.close();
  if(k=='C')this.v='';else if(k=='⌫')this.v=this.v.slice(0,-1);else if((this.v+k).length<=9)this.v=(this.v+k).replace(/^0+(?=\d)/,'');
  $('#padVal').textContent=Number(this.v||0).toLocaleString('en-LK');this.cb&&this.cb(Number(this.v||0),false)},
 close(){$('#pad').classList.remove('open');const c=this.cb;this.cb=null;c&&c(Number(this.v||0),true)}};
$('#padKeys').innerHTML=['1','2','3','4','5','6','7','8','9','00','0','⌫','C','Done'].map(k=>`<button class="${k=='Done'?'done':''}" data-k="${k}">${k}</button>`).join('');
$('#padKeys').onclick=e=>{const k=e.target.dataset.k;k&&Keypad.press(k)};
document.addEventListener('keydown',e=>{if(!$('#pad').classList.contains('open'))return;
 if(/^\d$/.test(e.key))Keypad.press(e.key);else if(e.key=='Backspace')Keypad.press('⌫');else if(e.key=='Enter'||e.key=='Escape')Keypad.press('Done')});
