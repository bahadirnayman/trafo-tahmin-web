const $=id=>document.getElementById(id);let result;
const hh=t=>String(new Date(t).getUTCHours()).padStart(2,'0')+':00';
const pct=v=>v===null?'yok':'%'+v.toFixed(2).replace('.',',');
function reset(){$('out').hidden=true;$('msg').textContent='';result=null}
$('file').onchange=()=>{reset();const f=$('file').files[0];$('run').disabled=!f;$('empty').hidden=!!f};
$('lag').onchange=reset;
$('run').onclick=async()=>{reset();$('run').disabled=true;$('run').textContent='Hesaplanıyor…';
 try{const f=$('file').files[0];if(f.size>5e6)throw Error('Dosya 5 MB sınırını aşıyor.');
  show(analyze(parse(await f.text()),+$('lag').value))}
 catch(e){$('msg').textContent=e.message}
 $('run').disabled=false;$('run').textContent='Tahmin et'};
function show(r){result=r;const ok=r.rows.filter(x=>x.v!==null),max=Math.max(...ok.map(x=>x.v))||1;
 $('day').textContent=new Date(r.target).toLocaleDateString('tr-TR',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric',weekday:'long'})+' tahmini';
 $('total').textContent=ok.reduce((a,x)=>a+x.v,0).toFixed(1).replace('.',',');
 $('mape').textContent=pct(r.mape);$('wape').textContent=pct(r.wape);
 $('note').textContent=`Hata oranları geçmişteki ${r.n} saat üzerinde hesaplandı.`+(ok.length<24?` ${24-ok.length} saat için referans veri yok, toplama katılmadı.`:'');
 $('chart').innerHTML=r.rows.map((x,i)=>(x.v===null?'':`<rect x="${i*20+3}" y="${150-140*x.v/max}" width="14" height="${140*x.v/max}"><title>${hh(x.t)}: ${x.v} MWh</title></rect>`)+(i%4?'':`<text x="${i*20+3}" y="165">${hh(x.t)}</text>`)).join('');
 $('body').innerHTML=r.rows.map(x=>`<tr><td>${hh(x.t)}</td><td>${x.v===null?'veri yok':x.v.toFixed(2).replace('.',',')}</td></tr>`).join('');
 $('out').hidden=false}
$('save').onclick=()=>{const d=new Date(result.target).toISOString().slice(0,10);
 const csv='\uFEFFTarihSaat;TahminMWh\n'+result.rows.map(x=>`${d} ${hh(x.t)};${x.v===null?'':String(x.v).replace('.',',')}`).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`tahmin-${d}.csv`;a.click()};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
