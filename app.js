const $=s=>document.querySelector(s);let db;
const q=(s,p)=>{const r=db.exec(s,p)[0];return r?r.values:[]};
const f=(v,n=0)=>v==null?'–':v.toLocaleString('tr-TR',{maximumFractionDigits:n});
const MN=['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
const table=(h,r)=>`<div class="scroll" tabindex="0"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(x=>`<tr>${x.map(y=>`<td>${y}</td>`).join('')}</tr>`).join('')}</table></div>`;
function chart(el,series,labels,band){const n=labels.length,all=series.flatMap(s=>s.v).concat(band?band.flat():[]).filter(v=>v!=null),lo=Math.min(...all),hi=Math.max(...all);
 const x=i=>55+i*930/(n-1),y=v=>270-255*(v-lo)/(hi-lo||1),pt=(v,i)=>v==null?'':`${x(i).toFixed(1)},${y(v).toFixed(1)}`;
 let s='';for(let k=0;k<5;k++){const v=lo+k*(hi-lo)/4;s+=`<path d="M55 ${y(v)}H985" stroke="var(--l)"/><text x="0" y="${y(v)+4}">${f(v)}</text>`}
 for(let k=0;k<7;k++){const i=Math.round(k*(n-1)/6);s+=`<text x="${x(i)}" y="292" text-anchor="${k==6?'end':'middle'}">${labels[i]}</text>`}
 if(band)s+=`<polygon fill="var(--g)" opacity=".6" points="${band[0].map(pt).join(' ')} ${band[1].map(pt).reverse().join(' ')}"/>`;
 s+=series.map(a=>`<polyline fill="none" stroke="${a.c}" stroke-width="${a.w||1.8}" ${a.d?'stroke-dasharray="6 4"':''} points="${a.v.map(pt).join(' ')}"/>`).join('');
 el.innerHTML=`<svg class="g" viewBox="0 0 1000 300" role="img" aria-label="${series.map(a=>a.n).join(', ')} grafiği">${s}</svg><p class="tip">Değerleri görmek için grafiğin üzerine gel veya dokun.</p>`;
 el.firstChild.onpointermove=el.firstChild.onpointerdown=e=>{const r=el.firstChild.getBoundingClientRect(),i=Math.max(0,Math.min(n-1,Math.round(((e.clientX-r.left)*1000/r.width-55)*(n-1)/930)));
  el.lastChild.textContent=labels[i]+' · '+series.filter(a=>a.v[i]!=null).map(a=>`${a.n}: ${f(a.v[i])}`).join(' | ')}}
const roll=a=>a.map((_,i)=>{const w=a.slice(Math.max(0,i-3),i+4).filter(v=>v!=null);return a[i]==null?null:w.reduce((p,c)=>p+c,0)/w.length});
const spark=a=>{const l=Math.min(...a),h=Math.max(...a);return `<svg class="g" viewBox="0 0 100 25" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="var(--a)" points="${a.map((v,i)=>`${i*100/(a.length-1)},${23-21*(v-l)/(h-l)}`).join(' ')}"/></svg>`};
const COL={2021:'#8b7fc7',2022:'#c77fa8',2023:'#c2a23a',2024:'#4ea58a',2025:'var(--a)',2026:'var(--f)',2027:'var(--f2)'};
const off=new Set([2021,2022]);let metric=0,daily;
function years(){const data={};for(const [d,...v] of daily){const y=+d.slice(0,4),md=d.slice(5);if(md=='02-29')continue;const i=Math.round((Date.parse('2025-'+md)-Date.parse('2025-01-01'))/864e5);(data[y]??=Array(365).fill(null))[i]=v[metric]}
 const old=[2016,2017,2018,2019,2020].map(y=>roll(data[y]));
 const band=[Math.min,Math.max].map(fn=>old[0].map((_,i)=>fn(...old.map(o=>o[i]).filter(v=>v!=null))));
 const labels=Array.from({length:365},(_,i)=>{const d=new Date(Date.UTC(2025,0,1+i));return d.getUTCDate()+' '+MN[d.getUTCMonth()]});
 chart($('#years'),Object.keys(COL).filter(y=>!off.has(+y)).map(y=>({n:y,c:COL[y],v:roll(data[y]),d:y>2025,w:y>2025?2.8:1.4})),labels,band);
 $('#legend').innerHTML='<span>▒ 2016–2020 aralığı</span> '+Object.keys(COL).map(y=>`<button data-y="${y}" aria-pressed="${!off.has(+y)}"><b style="color:${COL[y]}">━</b> ${y}${y>2025?' tahmin':''}</button>`).join(' ');
 $('#legend').querySelectorAll('button').forEach(b=>b.onclick=()=>{const y=+b.dataset.y;off.has(y)?off.delete(y):off.add(y);years()})}
function start(){
 daily=q("select substr(t,1,10) d,avg(mwh),max(mwh),min(mwh) from tuketim group by d union all select substr(t,1,10) d,avg(mwh),max(mwh),min(mwh) from tahmin where tur='gelecek' group by d order by d");
 const acc=q('select * from hata order by yil desc'),[alt,ust]=q('select * from bant')[0],fu=daily.filter(r=>r[0]>'2026');
 const twh=y=>q('select sum(mwh)/1e6 from tahmin where tur="gelecek" and t like ?',[y+'%'])[0][0];
 $('#kpi').innerHTML=[['2025 gerçekleşen',f(q("select sum(mwh)/1e6 from tuketim where t like '2025%'")[0][0],1)+' TWh'],['2026 tahmini',f(twh(2026),1)+' TWh'],['2027 tahmini',f(twh(2027),1)+' TWh'],['2025 testinde doğruluk','%'+f(100-acc[0][2],1)+' (günlük)']].map(k=>`<div class="card"><p>${k[0]}</p><h2>${k[1]}</h2></div>`).join('');
 const names=['Günlük ortalama','Gün içi en yüksek','Gün içi en düşük'];
 $('#cards').innerHTML=names.map((n,i)=>`<button class="card" aria-pressed="${!i}">${n}${spark(roll(daily.map(r=>r[i+1])))}</button>`).join('');
 $('#cards').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{metric=i;$('#cards').querySelectorAll('button').forEach((c,j)=>c.setAttribute('aria-pressed',i==j));years()});
 years();
 chart($('#long'),[{n:'Tahmin',c:'var(--f)',v:fu.map(r=>r[1])}],fu.map(r=>r[0]),[fu.map(r=>r[1]*alt),fu.map(r=>r[1]*ust)]);
 const mo=q("select substr(t,1,7),sum(mwh)/1e6 from tahmin where tur='gelecek' group by 1"),real=Object.fromEntries(q("select substr(t,6,2),sum(mwh)/1e6 from tuketim where t like '2025%' group by 1"));
 const top=Math.max(...mo.map(m=>m[1]));
 $('#months').innerHTML=`<svg class="g" viewBox="0 0 960 200" role="img" aria-label="Aylık tahmin çubukları, değerler tabloda">${mo.map((m,i)=>`<rect x="${i*40+6}" y="${180-170*m[1]/top}" width="28" height="${170*m[1]/top}" fill="var(${i<12?'--f':'--f2'})"/><text x="${i*40+8}" y="196">${MN[i%12]}</text>`).join('')}</svg>`+table(['Ay','Tahmin (TWh)','2025 gerçekleşen (TWh)'],mo.map(m=>[m[0],f(m[1],2),f(real[m[0].slice(5)],2)]));
 $('#acc').innerHTML=table(['Test yılı','Saatlik MAPE','Günlük MAPE','Aylık MAPE','Yıllık toplam sapması'],acc.map(r=>[r[0],...r.slice(1).map(v=>'%'+f(v,2))]))+'<p>MAPE ortalama hata yüzdesidir; düşük olan iyidir. Yukarıdaki “doğruluk”, 100 eksi günlük MAPE’dir.</p>';
 $('#ty').innerHTML=acc.map(r=>`<option>${r[0]}</option>`).join('');
 const test=()=>{const y=$('#ty').value+'%',a=q('select substr(t,1,10),avg(mwh) from tuketim where t like ? group by 1',[y]),p=q('select avg(mwh) from tahmin where tur="test" and t like ? group by substr(t,1,10)',[y]);
  chart($('#test'),[{n:'Gerçekleşen',c:'var(--a)',v:a.map(r=>r[1])},{n:'Tahmin',c:'var(--f)',v:p.map(r=>r[0]),d:1}],a.map(r=>r[0]))};
 $('#ty').onchange=test;test();
 const hrs=Array.from({length:24},(_,h)=>String(h).padStart(2,'0')+':00');
 chart($('#profile'),[['Kış',"'12','01','02'",'var(--a)'],['İlkbahar',"'03','04','05'",'#4ea58a'],['Yaz',"'06','07','08'",'var(--f)'],['Sonbahar',"'09','10','11'",'#c2a23a']].map(s=>({n:s[0],c:s[2],v:q(`select avg(mwh) from tahmin where t like '2027%' and substr(t,6,2) in (${s[1]}) group by substr(t,12)`).map(r=>r[0])})),hrs);
 $('#profile').insertAdjacentHTML('beforeend','<p><b style="color:var(--a)">━</b> Kış <b style="color:#4ea58a">━</b> İlkbahar <b style="color:var(--f)">━</b> Yaz <b style="color:#c2a23a">━</b> Sonbahar</p>');
 const day=()=>{const v=q('select mwh from tahmin where tur="gelecek" and t like ? order by t',[$('#day').value+'%']).map(r=>r[0]);if(v.length!=24){$('#hours').textContent='2026–2027 içinden bir gün seç.';return}
  chart($('#hours'),[{n:'Tahmin',c:'var(--f)',v}],hrs)};
 $('#day').onchange=day;day();
 $('#csv').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFFTarihSaat;TahminMWh\n'+q("select t,mwh from tahmin where tur='gelecek' order by t").map(r=>r.join(';')).join('\n')],{type:'text/csv'}));a.download='tahmin-2026-2027.csv';a.click()};
}
(async()=>{try{const SQL=await initSqlJs({locateFile:x=>x}),r=await fetch('enerji.db',{cache:'no-cache'});if(!r.ok)throw Error('enerji.db bulunamadı');
 db=new SQL.Database(new Uint8Array(await r.arrayBuffer()));$('#app').hidden=false;start();$('#status').hidden=true}
 catch(e){$('#app').hidden=true;$('#status').textContent='Veriler açılamadı: '+e.message}})();
