const $=s=>document.querySelector(s),H=36e5,D=24*H;
const M={d7:['Geçen haftanın aynı saati',[7]],w4:['Son 4 haftanın ortalaması',[7,14,21,28]],d1:['Önceki günün aynı saati',[1]]};
let db,map,first,last;
const q=(sql,p)=>{const r=db.exec(sql,p)[0];return r?r.values:[]};
const ms=s=>Date.parse(s.replace(' ','T')+':00Z'),iso=t=>new Date(t).toISOString().slice(0,10);
const f=(v,n=0)=>v==null?'–':v.toLocaleString('tr-TR',{maximumFractionDigits:n});
const predict=(t,m)=>{const a=M[m][1].map(d=>map.get(t-d*D));return a.includes(undefined)?null:a.reduce((x,y)=>x+y)/a.length};
function error(from,to,m){let a=0,n=0,e=0,s=0;for(let t=from;t<to;t+=H){const y=map.get(t),p=predict(t,m);if(y===undefined||p===null)continue;n++;a+=Math.abs(y-p)/y;e+=Math.abs(y-p);s+=y}return n?{mape:100*a/n,wape:100*e/s}:null}
const table=(head,rows)=>`<div class="scroll" tabindex="0"><table><tr>${head.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
function chart(series,label){const all=series.flatMap(s=>s.v).filter(v=>v!=null),lo=Math.min(...all),hi=Math.max(...all),n=series[0].v.length;
 const xy=(v,i)=>`${60+i*530/Math.max(n-1,1)},${190-170*(v-lo)/(hi-lo||1)}`;
 return `<svg class="g" viewBox="0 0 600 200" role="img" aria-label="${label}">${series.map(s=>`<polyline fill="none" stroke="var(${s.c})" stroke-width="2" points="${s.v.map((v,i)=>v==null?'':xy(v,i)).join(' ')}"/>`).join('')}<text x="0" y="24" font-size="11" fill="currentColor">${f(hi)}</text><text x="0" y="190" font-size="11" fill="currentColor">${f(lo)}</text></svg><p>${series.map(s=>`<b style="color:var(${s.c})">━</b> ${s.n}`).join(' &nbsp; ')}</p>`}
const select=`<label>Yöntem <select id="m">${Object.entries(M).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select></label>`;
const views={
f:[()=>`<label>Gün <input type="date" id="a" min="${iso(first+28*D)}" max="${iso(last+D)}" value="${iso(last+D)}"></label>${select}`,()=>{
 const t=Date.parse($('#a').value),m=$('#m').value;if(isNaN(t)||t<first+28*D||t>last+D)return '<p>Listelenen aralıktan bir gün seç.</p>';
 const p=[],y=[];for(let h=0;h<24;h++){p.push(predict(t+h*H,m));y.push(map.get(t+h*H)??null)}
 const real=y[0]!==null,e=real?error(t,t+D,m):null,s=[{n:'Tahmin (MWh)',v:p,c:'--c'}];if(real)s.push({n:'Gerçekleşen',v:y,c:'--t'});
 return `<h2>Toplam tahmin: ${f(p.reduce((a,b)=>a+b,0))} MWh</h2><p>${e?`Bu günün hatası: MAPE %${f(e.mape,2)}`:'Bu gün için gerçekleşen veri yok.'}</p>${chart(s,'Saatlik tahmin, 00:00–23:00')}${table(['Saat','Tahmin','Gerçekleşen'],p.map((v,h)=>[String(h).padStart(2,'0')+':00',f(v),f(y[h])]))}`}],
h:[()=>`<label>Başlangıç <input type="date" id="a" value="${iso(last-364*D)}"></label><label>Bitiş <input type="date" id="b" value="${iso(last)}"></label>`,()=>{
 const r=q('select substr(t,1,10) g,avg(mwh),avg(sicaklik),max(tatil) from tuketim where g between ? and ? group by g',[$('#a').value,$('#b').value]);
 if(!r.length)return '<p>Bu aralıkta veri yok. Tarihleri değiştir.</p>';
 return `<h2>Günlük ortalama tüketim (MWh)</h2>${chart([{n:'Tüketim',v:r.map(x=>x[1]),c:'--c'}],'Günlük ortalama tüketim')}<h2>Günlük ortalama sıcaklık (°C)</h2>${chart([{n:'Sıcaklık',v:r.map(x=>x[2]),c:'--t'}],'Günlük ortalama sıcaklık')}${table(['Gün','MWh','°C','Tatil'],r.map(x=>[x[0],f(x[1]),f(x[2],1),x[3]||'']))}`}],
s:[()=>`<label>Yıl <select id="a">${q('select distinct substr(t,1,4) y from tuketim where y>"2016" order by y desc').map(x=>`<option>${x[0]}</option>`).join('')}</select></label>`,()=>{
 const y=+$('#a').value;return `<h2>${y} yılında yöntemlerin hatası</h2><p>Düşük değer daha iyi.</p>`+table(['Yöntem','MAPE','WAPE'],Object.keys(M).map(k=>{const e=error(Date.UTC(y,0,1),Date.UTC(y+1,0,1),k);return [M[k][0],'%'+f(e.mape,2),'%'+f(e.wape,2)]}))}],
d:[()=>'',()=>{const [n,a,b,i]=q('select count(*),min(t),max(t),sum(tahmini_doldurma) from tuketim')[0];
 return `<h2>Veritabanı</h2>`+table(['Bilgi','Değer'],[['Saatlik kayıt',f(n)],['İlk saat',a],['Son saat',b],['Eksik saat',f((ms(b)-ms(a))/H+1-n)],['Sonradan doldurulan saat',f(i)]])+'<p>Veri canlı değil; son saatten sonrası veritabanında yok.</p>'}]};
function open(v){document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v));
 $('#controls').innerHTML=views[v][0]();const draw=()=>$('#content').innerHTML=views[v][1]();$('#controls').onchange=draw;draw();$('#view').hidden=false}
(async()=>{try{const SQL=await initSqlJs({locateFile:x=>x}),r=await fetch('enerji.db');if(!r.ok)throw Error('enerji.db bulunamadı');
 db=new SQL.Database(new Uint8Array(await r.arrayBuffer()));map=new Map(q('select t,mwh from tuketim').map(x=>[ms(x[0]),x[1]]));
 first=ms(q('select min(t) from tuketim')[0][0]);last=ms(q('select max(substr(t,1,10)) from tuketim')[0][0]+' 00:00');
 document.querySelectorAll('nav button').forEach(b=>{b.disabled=false;b.onclick=()=>open(b.dataset.v)});$('#status').hidden=true;open('f')}
 catch(e){$('#status').textContent='Veritabanı açılamadı ('+e.message+'). Sayfayı web sunucusundan açtığını ve dosyaların yan yana olduğunu kontrol et.'}})();
