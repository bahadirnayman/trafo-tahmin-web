const $=s=>document.querySelector(s);let db,draws=[];
const q=(s,p)=>{const r=db.exec(s,p)[0];return r?r.values:[]};
const f=(v,n=0)=>v==null?'–':v.toLocaleString('tr-TR',{maximumFractionDigits:n,minimumFractionDigits:n});
const MN=['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
const tarih=d=>new Date(d+'T00:00Z').toLocaleDateString('tr-TR',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric',weekday:'long'});
const table=(h,r)=>`<div class="scroll" tabindex="0"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(x=>`<tr>${x.map(y=>`<td>${y}</td>`).join('')}</tr>`).join('')}</table></div>`;
const kpi=a=>`<div class="kpi">${a.map(k=>`<div class="card"><span>${k[0]}</span><b>${k[1]}</b><small>${k[2]||''}</small></div>`).join('')}</div>`;
const card=(t,b)=>`<section class="card"><h2>${t}</h2>${b}</section>`,box=id=>`<div id="${id}"></div>`;
const head=(t,p)=>`<h1>${t}</h1><p>${p}</p>`;
function chart(id,o){const draw=()=>{const el=$('#'+id);if(!el)return;const W=Math.max(el.clientWidth,280),H=280,L=58,R=8,T=22,B=28,n=o.labels.length,dg=o.dg||0;
 const all=o.series.flatMap(s=>s.v).concat(o.band?o.band.flat():[]).filter(v=>v!=null);
 const bars=o.series.filter(s=>s.bar),max=Math.max(...all),min=bars.length?0:Math.min(...all);
 const raw=(max-min||1)/4,mag=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].find(m=>m*mag>=raw)*mag,lo=Math.floor(min/step)*step,hi=Math.ceil(max/step)*step;
 const slot=(W-L-R)/n,x=i=>L+slot*(i+.5),y=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo||1));
 let s=`<text x="0" y="11">${o.unit}</text>`;
 for(let v=lo;v<=hi+step/2;v+=step)s+=`<path d="M${L} ${y(v)}H${W-R}" stroke="var(--l)"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end">${f(v,dg)}</text>`;
 const every=Math.ceil(52/slot);o.labels.forEach((l,i)=>{if(i%every==0)s+=`<text x="${x(i)}" y="${H-8}" text-anchor="middle">${o.short?o.short(l):l}</text>`});
 if(o.band)s+=`<polygon fill="var(--f)" opacity=".18" points="${o.band[0].map((v,i)=>x(i)+','+y(v)).join(' ')} ${o.band[1].map((v,i)=>x(i)+','+y(v)).reverse().join(' ')}"/>`;
 o.series.forEach(a=>{if(a.bar){const k=bars.indexOf(a),bw=slot*.75/bars.length;a.v.forEach((v,i)=>{if(v!=null)s+=`<rect x="${L+slot*i+slot*.125+bw*k}" y="${y(v)}" width="${Math.max(bw-1,1)}" height="${y(lo)-y(v)}" fill="${a.c}"/>`})}
  else s+=`<polyline fill="none" stroke="${a.c}" stroke-width="2" points="${a.v.map((v,i)=>v==null?'':x(i)+','+y(v)).join(' ')}"/>`});
 el.innerHTML=`<div class="leg">${o.series.map(a=>`<span><i style="background:${a.c}"></i>${a.n}</span>`).join('')}</div><svg class="g" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.series.map(a=>a.n).join(' ve ')}, birim ${o.unit}">${s}</svg><p class="tip">Değer için grafiğe gel veya dokun.</p>`;
 const g=el.querySelector('svg');g.onpointermove=g.onpointerdown=e=>{const i=Math.max(0,Math.min(n-1,Math.floor((e.clientX-g.getBoundingClientRect().left-L)/slot)));
  el.lastChild.textContent=o.labels[i]+' · '+o.series.filter(a=>a.v[i]!=null).map(a=>`${a.n}: ${f(a.v[i],dg)} ${o.unit}`).join(' | ')}};
 draws.push(draw);draw()}
const hrs=Array.from({length:24},(_,h)=>String(h).padStart(2,'0')+':00');
const sm=d=>+d.slice(8)+' '+MN[+d.slice(5,7)-1];
const month=(t,y,extra='')=>q(`select sum(mwh)/1e6 from ${t} where t like '${y}%' ${extra} group by substr(t,1,7) order by substr(t,1,7)`).map(r=>r[0]);
let day='2026-07-15';
const pages={
genel(){const tot=month('tahmin',2026,"and tur='gelecek'"),real=month('tuketim',2025),sum=a=>a.reduce((x,y)=>x+y);
 const peak=q("select t,mwh from tahmin where tur='gelecek' order by mwh desc limit 1")[0],acc=q('select gunluk from hata where yil=2025')[0][0];
 const d=q("select substr(t,1,10) g,avg(mwh) from tahmin where tur='gelecek' group by g order by g"),[a,u]=q('select * from bant')[0];
 $('#page').innerHTML=head('2026 elektrik tüketim tahmini','Türkiye toplamı. 2025 sonuna kadarki veriyle hazırlanmış 1 yıllık tahmin.')+kpi([['2026 toplam tahmin',f(sum(tot),1)+' TWh',`2025 gerçekleşen: ${f(sum(real),1)} TWh`],['En yüksek saat tahmini',f(peak[1])+' MWh',`${tarih(peak[0].slice(0,10))}, ${peak[0].slice(11)}`],['Günlük doğruluk (2025 testi)','%'+f(100-acc,1),'2026 için garanti değildir']])+`<div class="grid">${card('Aylık toplam: 2026 tahmini ve 2025',box('c1'))}${card('2026 gün gün (günlük ortalama)',box('c2')+'<p>Gölge alan geçmiş testlerdeki hataların yaklaşık %80’ini kapsayan aralıktır.</p>')}</div>`;
 chart('c1',{labels:MN,unit:'TWh',series:[{n:'2025 gerçekleşen',c:'var(--a)',v:real,bar:1},{n:'2026 tahmin',c:'var(--f)',v:tot,bar:1}],dg:1});
 chart('c2',{labels:d.map(r=>r[0]),short:sm,unit:'MWh',series:[{n:'Tahmin',c:'var(--f)',v:d.map(r=>r[1])}],band:[d.map(r=>r[1]*a),d.map(r=>r[1]*u)]})},
saatlik(){$('#page').innerHTML=head('24 saatlik tahmin','2026 içinden bir gün seç.')+`<div class="bar"><button id="prev">‹ Önceki gün</button><input type="date" id="day" min="2026-01-01" max="2026-12-31" value="${day}" aria-label="Gün"><button id="next">Sonraki gün ›</button></div>`+box('out');
 const show=()=>{const v=q("select mwh from tahmin where tur='gelecek' and t like ? order by t",[day+'%']).map(r=>r[0]);if(v.length!=24)return;draws=[];
  const hi=Math.max(...v),lo=Math.min(...v);$('#day').value=day;
  $('#out').innerHTML=`<h2>${tarih(day)}</h2>`+kpi([['Gün toplamı',f(v.reduce((a,b)=>a+b))+' MWh'],['En yoğun saat',hrs[v.indexOf(hi)],f(hi)+' MWh'],['En sakin saat',hrs[v.indexOf(lo)],f(lo)+' MWh']])+`<div class="grid">${card('Saat saat tahmin',box('c1'))}${card('Tablo',table(['Saat','Tahmin (MWh)'],v.map((x,h)=>[hrs[h],f(x)])))}</div>`;
  chart('c1',{labels:hrs,unit:'MWh',series:[{n:'Tahmin',c:'var(--f)',v,bar:1}]})};
 const go=n=>{const t=new Date(Date.parse(day)+n*864e5).toISOString().slice(0,10);if(t.startsWith('2026')){day=t;show()}};
 $('#prev').onclick=()=>go(-1);$('#next').onclick=()=>go(1);$('#day').onchange=e=>{if(e.target.value.startsWith('2026')){day=e.target.value;show()}};show()},
aylik(){$('#page').innerHTML=head('Aylık tahmin','Bir ay seçip günlerini incele.')+`<div class="bar"><label>Ay <select id="m">${MN.map((m,i)=>`<option value="${String(i+1).padStart(2,'0')}">${m} 2026</option>`).join('')}</select></label></div><div class="grid">${card('Günlük toplam tüketim tahmini',box('c1'))}${card('Ayın günleri',box('tb'))}</div>`;
 const show=()=>{draws=[];const r=q("select substr(t,1,10) g,sum(mwh)/1e3,max(mwh) from tahmin where tur='gelecek' and t like ? group by g order by g",['2026-'+$('#m').value+'%']);
  $('#tb').innerHTML=table(['Gün','Toplam (GWh)','En yüksek saat (MWh)'],r.map(x=>[sm(x[0]),f(x[1]),f(x[2])]));
  chart('c1',{labels:r.map(x=>x[0]),short:d=>+d.slice(8),unit:'GWh',series:[{n:'Tahmin',c:'var(--f)',v:r.map(x=>x[1]),bar:1}]})};
 $('#m').onchange=show;show()},
dogruluk(){const r=q('select * from hata order by yil');
 $('#page').innerHTML=head('Tahmin ne kadar doğru?','Her yıl yalnızca önceki yılların verisiyle tahmin edilip gerçekle karşılaştırıldı.')+`<div class="grid">${card('Yıllara göre günlük doğruluk',box('c1'))}${card('Ayrıntılı hata oranları',table(['Yıl','Saatlik hata','Günlük hata','Aylık hata'],r.map(x=>[x[0],...x.slice(1,4).map(v=>'%'+f(v,2))]))+'<p>Hata, ortalama mutlak yüzde hatadır (MAPE). Doğruluk = 100 − hata. 2026 tahmini henüz gerçek veriyle ölçülmedi.</p>')}</div><div class="bar"><label>Karşılaştırılacak yıl <select id="y">${r.map(x=>`<option>${x[0]}</option>`).reverse().join('')}</select></label></div>`+card('Gerçekleşen ve tahmin (günlük ortalama)',box('c2'));
 chart('c1',{labels:r.map(x=>x[0]),unit:'%',series:[{n:'Günlük doğruluk',c:'var(--a)',v:r.map(x=>100-x[2]),bar:1}],dg:1});
 const base=draws.slice(),show=()=>{draws=base.slice();const y=$('#y').value+'%',a=q('select substr(t,1,10) g,avg(mwh) from tuketim where t like ? group by g order by g',[y]),p=q("select avg(mwh) from tahmin where tur='test' and t like ? group by substr(t,1,10) order by substr(t,1,10)",[y]);
  chart('c2',{labels:a.map(x=>x[0]),short:sm,unit:'MWh',series:[{n:'Gerçekleşen',c:'var(--a)',v:a.map(x=>x[1])},{n:'Tahmin',c:'var(--f)',v:p.map(x=>x[0])}]})};
 $('#y').onchange=show;show()},
harita(){const il=q('select ad,mwh from il_tuketim order by mwh desc'),sum=il.reduce((a,r)=>a+r[1],0),op=i=>[1,.82,.65,.48,.32,.18][Math.min(5,Math.floor(i*6/81))];
 const rank=new Map(il.map((r,i)=>[r[0],i]));
 $('#page').innerHTML=head('İllere göre elektrik tüketimi','2024 yılı toplamı, gerçekleşen veri. İl bazında tahmin değildir.')+card('Koyu renk daha yüksek tüketim demektir',`<svg class="g" viewBox="0 0 990 440" role="group" aria-label="İllere göre 2024 elektrik tüketimi haritası">${q('select ad,d from harita').map(r=>`<path data-il="${r[0]}" d="${r[1]}" fill="var(--a)" fill-opacity="${op(rank.get(r[0]))}" stroke="var(--m)" stroke-width=".6"><title>${r[0]}</title></path>`).join('')}</svg><p class="tip" id="info">Bir ile gel veya dokun.</p>`)+`<div class="grid">${card('En çok tüketen 10 il',box('c1'))}${card('İl ara',`<div class="bar"><input id="ara" type="search" placeholder="İl adı yaz" aria-label="İl ara"></div>`+box('tb'))}</div><p>İl verisi: TÜİK Enerji İstatistikleri 2024, turkiyeharitasi.tr derlemesinden alındı. Kapsamı EPİAŞ saatlik verisinden farklı olduğu için toplamlar birbirini tutmaz.</p>`;
 const info=n=>{const i=rank.get(n);$('#info').textContent=`${n}: ${f(il[i][1]/1e6,2)} TWh · ${i+1}. sıra · pay %${f(100*il[i][1]/sum,2)}`};
 document.querySelectorAll('[data-il]').forEach(p=>p.onpointerenter=p.onclick=()=>info(p.dataset.il));
 chart('c1',{labels:il.slice(0,10).map(r=>r[0]),short:n=>n.slice(0,3),unit:'TWh',series:[{n:'2024 tüketimi',c:'var(--a)',v:il.slice(0,10).map(r=>r[1]/1e6),bar:1}],dg:1});
 const list=()=>{const s=$('#ara').value.toLocaleLowerCase('tr'),r=il.filter(x=>x[0].toLocaleLowerCase('tr').includes(s));$('#tb').innerHTML=r.length?table(['İl','TWh','Pay (%)'],r.map(x=>[x[0],f(x[1]/1e6,2),f(100*x[1]/sum,2)])):'<p>Bu adla il bulunamadı.</p>'};$('#ara').oninput=list;list()},
bilgi(){$('#page').innerHTML=head('Trafo ve veri bilgisi','Bu tahminde neyin ölçüldüğü ve neyin bilinmediği.')+`<div class="grid">${card('Kullanılan veri',table(['Özellik','Değer'],[['Ölçülen','Türkiye toplam saatlik tüketimi'],['Dönem','2016–2025'],['Saatlik kayıt',f(q('select count(*) from tuketim')[0][0])],['İl bazlı tüketim','Yalnızca 2024 yıllık toplam'],['Trafo bazlı ölçüm','Yok']])+'<p>Bu nedenle hangi trafoların kullanıldığı veya saatlik tüketimin hangi şehirden geldiği gösterilemiyor.</p>')}${card('Trafo türleri (genel bilgi)',table(['Tür','Tipik gerilim','Görevi'],[['İletim','400 / 154 kV','Bölgeler arası aktarım'],['İndirici','154 / 33 kV','İletimden dağıtıma'],['Dağıtım','33 / 0,4 kV','Ev ve iş yerleri']])+'<p>Bu tablo bilgilendirme içindir; bu verideki belirli trafoları anlatmaz.</p>')}</div>`+card('Trafo bazlı tahmin için gerekenler','<p>Her trafo için: kimlik numarası, il, konum, gücü (kVA) ve en az bir yıllık saatlik yük ölçümü. Bu veri gelirse her trafo haritada ayrı gösterilip ayrı tahmin edilebilir.</p>')}};
function route(){const k=pages[location.hash.slice(1)]?location.hash.slice(1):'genel';draws=[];pages[k]();document.querySelectorAll('nav a').forEach(a=>a.hash=='#'+k?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));scrollTo(0,0)}
(async()=>{try{const SQL=await initSqlJs({locateFile:x=>x}),r=await fetch('enerji.db',{cache:'no-cache'});if(!r.ok)throw Error('enerji.db bulunamadı');
 db=new SQL.Database(new Uint8Array(await r.arrayBuffer()));$('#status').hidden=true;onhashchange=route;let t,w=innerWidth;onresize=()=>{if(innerWidth==w)return;w=innerWidth;clearTimeout(t);t=setTimeout(()=>draws.forEach(d=>d()),150)};route()}
 catch(e){$('#status').hidden=false;$('#status').textContent='Veriler açılamadı: '+e.message}})();
