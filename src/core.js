// Protocolo y datos del GP-10 (independiente de la interfaz)
const GP=(()=>{
const DATA=/*DATA*/null;
const lin=a=>a.reduce((v,b)=>v*128+b,0), addr=n=>[n>>>21&127,n>>>14&127,n>>>7&127,n&127];
const TEMP=lin([0x20,0,0,0]), SPAN=lin([0,4,0,0]), SYS=lin([0x10,0,0,0]);
const userBase=n=>TEMP+n*SPAN;
const sum=b=>(128-b.reduce((s,x)=>s+x,0)%128)%128;
const HEAD=[0xF0,0x41,0x10,0,0,0,5];
const dt1=(a,d)=>{const b=[...addr(a),...d];return[...HEAD,0x12,...b,sum(b),0xF7]};
const rq1=(a,n)=>{const b=[...addr(a),...addr(n)];return[...HEAD,0x11,...b,sum(b),0xF7]};
function parse(m){m=Array.from(m);if(m.length<14||m[0]!==0xF0||m[1]!==0x41||m[3]||m[4]||m[5]||m[6]!==5||m[7]!==0x12||m[m.length-1]!==0xF7)return null;
  const b=m.slice(8,-2);if(sum(b)!==m[m.length-2])return null;return{a:lin(b.slice(0,4)),d:b.slice(4)}}
// Textos de valores: "0 - 100, WHL, ..." -> lista perezosa
const F=DATA.disp.map(s=>{let unit='';s=s.replace(/\s*\[([^\]]+)\]$/,(_,u)=>{unit=u;return''});return{s,unit,tok:s.split(/\s*,\s*/)}});
function labels(p){if(p.L)return p.L;const {s,unit,tok}=F[p.f],n=p.max-p.min+1,L=[];
  if(/^L100/.test(s)){const h=(n-1)/2;for(let i=0;i<n;i++){const v=Math.round((i-h)*100/h);L.push(v<0?'L'+-v:v>0?'R'+v:'Centro')}}
  else if(/^M0:/.test(s)){for(let i=0;i<n;i++)L.push(`${Math.min(100,i*2)} / ${Math.min(100,200-i*2)}`)}
  else for(const t of tok){const m=t.match(/^([+-]?[\d.]+) - ([+-]?[\d.]+)$/);
    if(!m){L.push(t);continue}
    const a=+m[1],b=+m[2],st=tok.length===1?(b-a)/(n-1):1,dec=m[2].includes('.')||st%1?1:0,k=Math.round((b-a)/st);
    for(let i=0;i<=k;i++){const v=a+i*st;L.push((m[1][0]==='-'&&v>0?'+':'')+v.toFixed(dec)+(unit?' '+unit:''))}}
  if(L.length!==n)throw Error('Escala '+p.n+': '+L.length+'≠'+n);
  return p.L=L}
const B={};
for(const b of DATA.blocks){const o=B[b.k]={k:b.k,base:b.base,len:b.len,p:[],at:{}};
  for(const q of b.p){const p={b:o,o:q[0],a:b.base+q[0],n:q[1],l:q[2],min:q[3],max:q[4],size:q[5],f:q[6],g:q[7]||'',w:q[8]||null,s:q[9]||0};
    p.kind=F[p.f].tok.length===p.max-p.min+1&&!F[p.f].tok.some(t=>/ - /.test(t))?(F[p.f].s==='OFF, ON'?'bool':'list'):'range';
    o.p.push(p);o.at[p.o]=p}}
const patchBlocks=Object.values(B).filter(b=>b.base>=TEMP), sysBlocks=Object.values(B).filter(b=>b.base<TEMP);
const enc=(p,v)=>{if(p.size===1)return[v];const r=[];for(let i=p.size-1;i>=0;i--)r.push(v>>4*i&15);return r};
const dec=(p,get)=>{let v=0;if(p.size===1)return get(p.a);for(let i=0;i<p.size;i++)v=v*16+(get(p.a+i)&15);return v};
// Un patch es un Uint8Array por bloque concatenado; "ofs" ubica cada bloque
let tot=0;for(const b of patchBlocks){b.ofs=tot;tot+=b.len}
let st=0;for(const b of sysBlocks){b.ofs=st;st+=b.len}
const chunks=(blocks,img,delta)=>{const r=[];for(const b of blocks)for(let i=0;i<b.len;i+=128)r.push(dt1(b.base+delta+i,Array.from(img.slice(b.ofs+i,b.ofs+Math.min(b.len,i+128)))));return r};
const patchMsgs=(img,n=0)=>chunks(patchBlocks,img,n*SPAN), sysMsgs=img=>chunks(sysBlocks,img,0);
const nameOf=img=>String.fromCharCode(...img.slice(B.name.ofs,B.name.ofs+12)).replace(/\s+$/,'');
const idx=(b,o)=>b.ofs+o;
const setIn=(img,k,o,v)=>{const p=B[k].at[o];enc(p,v).forEach((x,i)=>img[idx(B[k],o)+i]=x)};
const setName=(img,s)=>{s=s.replace(/[^\x20-\x7E]/g,' ').slice(0,12).padEnd(12);for(let i=0;i<12;i++)img[B.name.ofs+i]=s.charCodeAt(i)};
function neutral(){const g=new Uint8Array(tot);
  for(const b of patchBlocks)for(const p of b.p){const s=F[p.f].s;let v;
    if(p.kind==='bool')v=0;
    else if(/^(-\d|L100|M0:)/.test(s))v=Math.round((p.min+p.max)/2);
    else if(/High Cut/.test(p.n))v=14;else if(/Low Cut/.test(p.n)||p.kind==='list')v=p.min;
    else if(/\bD[. ]Level|Direct Level/.test(p.n))v=/^(Chorus|Delay|Reverb|Wah)/.test(p.n)&&b.k!=='wah'?100:0;
    else if(/Level|Volume|Max$|Direct Mix|String Bend Control/.test(p.n))v=Math.min(p.max,100);
    else if(/Min$/.test(p.n))v=0;else if(/Rate/.test(p.n))v=40;else v=Math.round(p.max<=100?p.max/2:p.min);
    setIn(g,b.k,p.o,v)}
  const S=(k,o,v)=>setIn(g,k,o,v);
  setName(g,'NUEVO');[1,6,9,2,0,7,9,8,3,4,5].forEach((v,i)=>S('chain',i,v));
  S('common',0,50);S('common',1,120);S('common',4,0);
  S('model',0,1);S('model',3,25);S('model',4,20);
  S('amp',2,50);S('amp',4,40);S('amp',9,0);S('amp',0xA,1);S('amp',0xC,50);S('amp',0xE,1);S('amp',0x10,1);S('amp',0x11,5);S('amp',3,10);
  S('fx_od',1,50);S('fx_od',3,50);S('fx_od',7,50);S('fx_cmp',3,50);S('fx_lim',5,50);
  for(const[k,d]of[['fx_eq',0],['eq',1]]){S(k,3+d,14);S(k,4+d,1);S(k,6+d,20);S(k,7+d,1)}
  S('fx_ph',5,0);S('fx_pan',4,100);S('fx_ps',8,0);S('fx_ps',11,0);S('fx_har',2,16);S('fx_har',3,18);S('fx_har',5,0);S('fx_har',8,0);
  S('fx_dly',1,400);S('fx_dly',4,25);S('fx_dly',7,40);S('fx_cho',3,8);S('chorus',4,8);
  for(const o of[2,10,13])S('delay',o,400);S('delay',5,25);S('delay',7,40);S('delay',16,25);S('delay',17,25);S('delay',20,40);S('delay',21,40);
  S('reverb',2,19);S('reverb',3,10);S('reverb',8,8);S('reverb',10,30);S('fv',2,2);S('ns',1,30);S('ns',2,30);S('wah',2,100);
  for(let i=0;i<6;i++){S('tune',2+i,24);S('tune',8+i,50);S('tune',0x10+i,i<2?24:36);S('tune',0x16+i,55);S('tune',0x1C+i,i<2?70:85);S('tune',0x22+i,10)}
  S('tune',0x2F,0);
  for(let i=0;i<8;i++){S('asg',8+3*i,0);S('asg',0x20+4*i,32768);S('asg',0x40+4*i,32769);S('asg',0x70+i,0);S('asg',0x78+i,127);S('asg',128+i,1);S('asg',136+i,30);S('asg',144+i,0);S('asg',152+i,20);S('asg',160+i,1)}
  return g}
// Plantillas: diferencias sobre el patch neutro
const T=[
['Limpio con chorus','LIMPIO JC','Strat y JC-120, chorus y algo de reverb','model 1 0,egtr 0 0,egtr 9 1,amp 0 1,amp 1 8,amp 2 35,chorus 0 1,chorus 7 55,reverb 0 1'],
['Crunch','CRUNCH TE','Tele al borde de la distorsión','model 1 0,egtr 0 2,egtr 11 0,amp 0 1,amp 1 10,amp 2 58,reverb 0 1,reverb 10 20'],
['Solista','SOLISTA LP','Les Paul, amplificador británico, impulso y delay','model 1 0,egtr 0 3,egtr 12 0,amp 0 1,amp 1 19,amp 2 78,amp 6 62,fx 0 1,fx 1 0,fx_od 0 12,fx_od 1 35,fx_od 3 60,delay 0 1,delay 7 28,reverb 0 1,reverb 10 22,ns 0 1'],
['Metal en Drop D','METAL DROPD','Humbucker, alta ganancia y sexta cuerda en Re','model 1 0,egtr 0 10,egtr 19 0,tune 0 1,tune 1 4,amp 0 1,amp 1 21,amp 2 82,amp 6 42,ns 0 1,ns 1 45'],
['Acústica','ACUSTICA','Cuerdas de acero, sin amplificador','model 1 1,ac 0 0,eq 0 1,reverb 0 1,reverb 1 1,reverb 10 28'],
['12 cuerdas','12 CUERDAS','Rickenbacker con octavas, compresor y chorus','model 1 0,egtr 0 7,egtr 16 1,tune 14 1,tune 15 0,fx 0 1,fx 1 1,fx_cmp 1 55,amp 0 1,amp 1 0,amp 2 30,chorus 0 1,chorus 7 35,reverb 0 1,reverb 10 22'],
['Nylon','NYLON','Guitarra clásica con sala pequeña','model 1 1,ac 0 5,reverb 0 1,reverb 1 1,reverb 10 32'],
['Bajo fretless','BAJO FRETLES','Bajo sin trastes con amplificador limpio','model 1 2,bass 0 2,amp 0 1,amp 1 27,amp 2 35,chorus 0 1,chorus 7 30'],
['Synth GR-300','GR-300','Sintetizador clásico con vibrato y delay','model 1 3,synth 0 0,synth 1 1,synth 6 1,synth 18 1,synth 20 15,delay 0 1,delay 7 35,reverb 0 1'],
['Colchón lento','PAD LENTO','Entrada gradual, delay largo y reverb amplia','model 1 4,poly 0 3,delay 0 1,delay 2 600,delay 5 45,reverb 0 1,reverb 1 3,reverb 2 59,reverb 10 55'],
['Sitar','SITAR','Sitar con reverb de placa','model 1 1,ac 0 8,reverb 0 1,reverb 1 4,reverb 10 30'],
['Desde cero','NUEVO','Todo neutro, sin amplificador ni efectos','model 1 0']
].map(([t,n,d,x])=>({t,n,d,img(){const g=neutral();setName(g,n);for(const c of x.split(',')){const[k,o,v]=c.split(' ');setIn(g,k,+o,+v)}return g}}));
// Lee un archivo .syx: devuelve patches completos por número (0 = edición) y sistema
function readSyx(bytes){const P={},cover={};let sys=null,sc=0,bad=0;let i=0;
  while(i<bytes.length){if(bytes[i]!==0xF0){i++;continue}let j=bytes.indexOf(0xF7,i);if(j<0)break;
    const m=parse(bytes.slice(i,j+1));i=j+1;if(!m){bad++;continue}
    const inP=m.a>=TEMP&&m.a<TEMP+100*SPAN,n=inP?Math.floor((m.a-TEMP)/SPAN):-1;
    if(!inP&&(m.a<SYS||m.a>=TEMP))continue;
    const list=inP?patchBlocks:sysBlocks,rel=inP?m.a-n*SPAN:m.a;
    const b=list.find(b=>rel>=b.base&&rel+m.d.length<=b.base+b.len);if(!b){bad++;continue}
    if(inP){P[n]??=new Uint8Array(tot);cover[n]??=new Set;m.d.forEach((v,q)=>{P[n][b.ofs+rel-b.base+q]=v;cover[n].add(b.ofs+rel-b.base+q)})}
    else{sys??={img:new Uint8Array(st),c:new Set};m.d.forEach((v,q)=>{sys.img[b.ofs+rel-b.base+q]=v;sys.c.add(b.ofs+rel-b.base+q)})}}
  for(const n in P)if(cover[n].size!==tot){delete P[n];bad++}
  if(sys&&sys.c.size!==st){sys=null;bad++}
  return{patches:P,sys:sys&&sys.img,bad}}
// Rechaza imágenes con valores fuera de rango antes de enviarlas al pedal
function invalid(img,blocks=patchBlocks){for(const b of blocks)for(const p of b.p){const v=dec({...p,a:b.ofs+p.o},i=>img[i]);if(!(v>=p.min&&v<=p.max))return`${p.n} = ${v}`}return''}

// Comunicación: una operación a la vez, con reintento por bloque
class Pedal{
  constructor(link,on){this.link=link;this.on=on;this.reader=null;this.q=Promise.resolve();this.gap=link.gap??18;link.onmessage=m=>this.rx(m)}
  lock(f){const r=this.q.then(f,f);this.q=r.catch(()=>{});return r}
  send(m){this.link.send(m)}
  rx(m){const s=m[0];if((s&0xF0)===0xC0){this.on.pc?.(m[1]+1);return}
    const r=parse(m);if(!r)return;
    if(this.reader&&this.reader(r))return;this.on.data?.(r)}
  async sendAll(ms){for(const m of ms){this.send(m);await wait(this.gap)}}
  // Pide bloques; resuelve apenas llega todo o tras un silencio
  ask(a,n,need,store,quiet){return new Promise(ok=>{let t;const end=()=>{clearTimeout(t);this.reader=null;ok()};
    const arm=ms=>{clearTimeout(t);t=setTimeout(end,ms)};
    this.reader=r=>{if(r.a<a||r.a>=a+n)return false;r.d.forEach((v,i)=>{store.set(r.a+i,v);need.delete(r.a+i)});need.size?arm(quiet):end();return true};
    arm(quiet*3);this.send(rq1(a,n))})}
  async readBlocks(blocks,delta,size,a0){const store=new Map,need=new Set;for(const b of blocks)for(let i=0;i<b.len;i++)need.add(b.base+delta+i);
    await this.ask(a0,size,need,store,250);
    if(!store.size)return null;
    for(const b of blocks){const mine=()=>{for(let i=0;i<b.len;i++)if(!store.has(b.base+delta+i))return true;return false};
      for(let k=0;k<2&&mine();k++){const nd=new Set;for(let i=0;i<b.len;i++)nd.add(b.base+delta+i);await this.ask(b.base+delta,b.len,nd,store,250)}
      if(mine())return null}
    const img=new Uint8Array(blocks.reduce((s,b)=>s+b.len,0));for(const b of blocks)for(let i=0;i<b.len;i++)img[b.ofs+i]=store.get(b.base+delta+i);return img}
  readPatch(n){return this.readBlocks(patchBlocks,n*SPAN,SPAN,TEMP+n*SPAN)}
  readSys(){return this.readBlocks(sysBlocks,0,lin([0,0,0x30,0]),SYS)}
  async readName(n){const s=new Map,a=userBase(n),need=new Set([...Array(12)].map((_,i)=>a+i));await this.ask(a,12,need,s,200);
    return need.size?null:String.fromCharCode(...[...Array(12)].map((_,i)=>s.get(a+i))).replace(/\s+$/,'')}
  async current(){const s=new Map;await this.ask(0,1,new Set([0]),s,250);return s.has(0)?s.get(0)+1:null}
  async select(n){this.send(dt1(0,[n-1]));await wait(180);let c=await this.current();
    if(c!==n){this.send([0xB0,0,0]);this.send([0xB0,32,0]);this.send([0xC0,n-1]);await wait(250);c=await this.current()}return c===n}
  // Escribe en memoria y vuelve a leer para comprobar. Nunca da por bueno lo que no pudo verificar
  async write(n,img){const e=invalid(img);if(e)throw Error('El patch tiene un valor fuera de rango ('+e+'). No se envió nada.');
    await this.sendAll(patchMsgs(img,n));await wait(350);const r=await this.readPatch(n);return!!r&&r.every((v,i)=>v===img[i])}
  async writeSys(img){const e=invalid(img,sysBlocks);if(e)throw Error('Los ajustes tienen un valor fuera de rango ('+e+').');
    await this.sendAll(sysMsgs(img));await wait(300);const r=await this.readSys();return!!r&&r.every((v,i)=>v===img[i])}
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// Pedal virtual para el modo de demostración
class Demo{constructor(){this.gap=0;this.name='Demostración';this.m=new Map;this.cur=1;
    for(let n=1;n<=99;n++){const g=(T[n-1]||T[T.length-1]).img();this.put(patchBlocks,g,n*SPAN)}
    const g=new Uint8Array(st);for(const b of sysBlocks)for(const p of b.p)enc(p,/Scale/.test(p.n)?148:/Tuner Pitch/.test(p.n)?5:/Extent End/.test(p.n)?98:/CTL Function|EXP|GK VOL|GK Switch F/.test(p.n)&&p.max>1?1:p.kind==='range'?Math.max(p.min,Math.round((p.min+p.max)/2)):p.min).forEach((x,i)=>g[b.ofs+p.o+i]=x);
    this.put(sysBlocks,g,0);this.load(1)}
  put(bl,g,d){for(const b of bl)for(let i=0;i<b.len;i++)this.m.set(b.base+d+i,g[b.ofs+i])}
  load(n){this.cur=n;for(const b of patchBlocks)for(let i=0;i<b.len;i++)this.m.set(b.base+i,this.m.get(b.base+n*SPAN+i))}
  send(m){setTimeout(()=>{if((m[0]&0xF0)===0xC0)return this.load(m[1]+1);
    if(m[7]===0x12){const r=parse(m);if(!r)return;if(r.a===0)return this.load(r.d[0]+1);r.d.forEach((v,i)=>this.m.set(r.a+i,v))}
    if(m[7]===0x11){const a=lin(m.slice(8,12)),n=lin(m.slice(12,16));if(a===0)return this.onmessage(dt1(0,[this.cur-1]));
      const user=a>=TEMP,d=user?Math.floor((a-TEMP)/SPAN)*SPAN:0;
      for(const b of user?patchBlocks:sysBlocks){const s=Math.max(a,b.base+d),e=Math.min(a+n,b.base+d+b.len);if(s<e){const v=[];for(let i=s;i<e;i++)v.push(this.m.get(i));this.onmessage(dt1(s,v))}}}},0)}
  close(){}}
return{DATA,B,F,T,TEMP,SPAN,SYS,Pedal,Demo,labels,enc,dec,dt1,rq1,parse,patchBlocks,sysBlocks,tot,st,neutral,nameOf,setName,setIn,patchMsgs,sysMsgs,readSyx,invalid,wait,lin};
})();
if(typeof module!=='undefined')module.exports=GP;
