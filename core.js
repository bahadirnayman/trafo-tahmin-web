const DAY=864e5,HOUR=36e5;
function num(s,semi){s=(s||'').trim();if(semi)s=s.replace(',','.');return /^\d+(\.\d+)?$/.test(s)?+s:NaN}
function time(s){let m=s.trim().match(/^(\d{4})-(\d\d)-(\d\d)[ T](\d{1,2}):00(:00)?$/),y,mo,d,h;
 if(m)[,y,mo,d,h]=m;else{m=s.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4}) (\d{1,2}):00(:00)?$/);if(!m)return NaN;[,d,mo,y,h]=m}
 const t=Date.UTC(+y,mo-1,+d,+h),x=new Date(t);return x.getUTCDate()==+d&&x.getUTCMonth()==mo-1&&+h<24?t:NaN}
function parse(text){const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/);
 const semi=lines[0].includes(';'),sep=semi?';':',';
 const head=lines[0].split(sep).map(x=>x.trim().replace(/"/g,'').toLowerCase());
 const ti=head.indexOf('tarihsaat'),vi=head.indexOf('tuketimmwh');
 if(ti<0||vi<0)throw Error('İlk satırda TarihSaat ve TuketimMWh sütunları olmalı.');
 const map=new Map();
 lines.slice(1).forEach((l,i)=>{if(!l.trim())return;const c=l.split(sep).map(x=>x.replace(/"/g,''));
  const t=time(c[ti]||''),v=num(c[vi],semi);
  if(isNaN(t)||isNaN(v))throw Error(`${i+2}. satır okunamadı. Örnek biçim: 2026-12-19 13:00${sep}84.5`);
  if(map.has(t))throw Error(`${i+2}. satırdaki saat dosyada iki kez var.`);map.set(t,v)});
 if(!map.size)throw Error('Dosyada veri satırı yok.');return map}
function analyze(map,lag){let n=0,ape=0,nz=0,abs=0,sum=0;const days=new Map();
 for(const [t,v] of map){const d=Math.floor(t/DAY)*DAY;days.set(d,(days.get(d)||0)+1);
  const p=map.get(t-lag*DAY);if(p===undefined)continue;n++;abs+=Math.abs(v-p);sum+=v;if(v){ape+=Math.abs(v-p)/v;nz++}}
 const full=[...days].filter(x=>x[1]==24).map(x=>x[0]);
 if(!n||!full.length)throw Error(`Bu yöntem için en az ${lag+1} gün saatlik veri gerekir (en az biri 24 saati tam).`);
 const target=full.reduce((a,b)=>Math.max(a,b))+DAY;
 const rows=Array.from({length:24},(_,h)=>({t:target+h*HOUR,v:map.get(target+h*HOUR-lag*DAY)??null}));
 if(rows.every(r=>r.v===null))throw Error('Son tam güne göre tahmin için referans saat bulunamadı.');
 return{n,mape:nz?100*ape/nz:null,wape:sum?100*abs/sum:null,target,rows}}
if(typeof module!='undefined')module.exports={parse,analyze};
