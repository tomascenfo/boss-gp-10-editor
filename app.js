(()=>{'use strict';
const {B,TEMP,SPAN,T,wait}=GP,$=s=>document.querySelector(s);
const h=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a){const v=a[k];if(v==null||v===false)continue;if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='class')e.className=v;else if(k in e&&typeof v!=='string')e[k]=v;else e.setAttribute(k,v===true?'':v)}e.append(...c.flat().filter(x=>x!=null&&x!==false));return e};
const S={ped:null,demo:false,cur:null,mem:new Map,orig:null,names:{},undo:[],redo:[],tab:'patch',sec:'model',gk:null,sysOk:false,lost:null,cmp:null,busy:false,logs:[]};
const log=t=>{S.logs.push(new Date().toTimeString().slice(0,8)+' '+t);if(S.logs.length>300)S.logs.shift()};
const get=a=>S.mem.get(a)??0,val=p=>GP.dec(p,get),P=(k,o)=>B[k].at[o],V=(k,o)=>val(P(k,o)),text=p=>GP.labels(p)[val(p)-p.min]??'?';
const img=(bl=GP.patchBlocks)=>{const g=new Uint8Array(bl.reduce((s,b)=>s+b.len,0));for(const b of bl)for(let i=0;i<b.len;i++)g[b.ofs+i]=get(b.base+i);return g};
const put=(g,bl=GP.patchBlocks)=>{for(const b of bl)for(let i=0;i<b.len;i++)S.mem.set(b.base+i,g[b.ofs+i])};
const same=(a,b)=>a&&b&&a.every((v,i)=>v===b[i]);
const dirty=()=>S.orig&&!same(S.cmp||img(),S.orig);
const pad=n=>String(n).padStart(2,'0');

/* avisos y diálogos */
let tt;function toast(m,act,err){const t=$('#toast');clearTimeout(tt);t.replaceChildren(m,...(act?[h('button',{onclick:()=>{t.hidden=true;act[1]()}},act[0])]:[]));t.className=err?'err':'';t.hidden=false;if(t.showPopover){if(t.matches(':popover-open'))t.hidePopover();t.showPopover()}tt=setTimeout(()=>t.hidden=true,act||err?12000:4000);log(m)}
const dlg=$('#dlg');function open(title,...body){dlg.replaceChildren(h('h2',{},title),...body.filter(Boolean));if(!dlg.open)dlg.showModal()}
const close=()=>dlg.open&&dlg.close();
dlg.addEventListener('cancel',e=>{if(S.busy)e.preventDefault()});
const acts=(...b)=>h('div',{class:'dact'},b),btn=(t,f,main,dis)=>h('button',{class:'btn'+(main?' main':''),onclick:f,disabled:!!dis},t);
/* Operaciones con el pedal: una a la vez, con la interfaz en pausa */
async function job(f){if(!S.ped)return;flush();S.busy=true;$('main').inert=$('header').inert=$('aside').inert=true;
  try{return await S.ped.lock(f)}catch(e){toast(e.message,null,true);log(e.stack||'')}finally{S.busy=false;$('main').inert=$('header').inert=$('aside').inert=false;head()}}

/* conexión */
async function connect(){
  if(!navigator.requestMIDIAccess)return trouble('Este navegador no permite hablar con equipos MIDI','Abra este archivo en Google Chrome o Microsoft Edge.');
  let acc;try{acc=await navigator.requestMIDIAccess({sysex:true})}catch(e){log(String(e));return trouble('El navegador no dio permiso para usar MIDI','Haga clic en el icono a la izquierda de la dirección, permita los dispositivos MIDI y vuelva a conectar.')}
  S.acc=acc;acc.onstatechange=e=>{if(S.ped&&!S.demo&&e.port.state==='disconnected'&&e.port.id===S.ped.link.id){drop();toast('Se desconectó el GP-10. Revise el cable USB y conecte de nuevo.',['Conectar',connect],true)}};
  const inp=[...acc.inputs.values()],out=[...acc.outputs.values()];log('Entradas: '+(inp.map(x=>x.name).join(' | ')||'ninguna'));log('Salidas: '+(out.map(x=>x.name).join(' | ')||'ninguna'));
  const pick=l=>l.find(x=>/GP-?10/i.test(x.name)&&!/DAW|CTRL/i.test(x.name));
  const i=pick(inp),o=pick(out);if(!i||!o)return ports(inp,out);await start(i,o)}
async function start(i,o){
  try{await i.open();await o.open()}catch(e){log(String(e));return trouble('Windows no dejó abrir el GP-10','Otro programa lo tiene ocupado. Si BOSS Tone Studio se quedó congelado, ciérrelo desde el Administrador de tareas (Ctrl + Mayús + Esc), apague y encienda el pedal y conecte de nuevo.')}
  const link={id:i.id,name:i.name,send:m=>o.send(m),close(){i.onmidimessage=null;i.close();o.close()}};i.onmidimessage=e=>link.onmessage?.(e.data);await begin(link,false)}
async function begin(link,demo){drop();S.demo=demo;S.ped=new GP.Pedal(link,{pc:onPC,data:onData});let ok=false;
  toast('Leyendo el pedal…');await job(async()=>{S.cur=await S.ped.current();ok=S.cur!=null&&await reread();if(ok)await readSys()});
  if(!ok){drop();return trouble('El GP-10 aparece, pero no responde','Cierre BOSS Tone Studio y cualquier programa de audio, apague y encienda el pedal, y conecte de nuevo.')}
  close();draw();toast(demo?'Modo de demostración: nada se envía a un pedal real.':'GP-10 conectado.');names()}
function drop(){if(S.ped){try{if(S.sync)S.ped.send(GP.dt1(GP.lin([127,0,0,1]),[0]));S.ped.link.close()}catch{}}S.sync=false;S.ped=null;S.cur=null;S.orig=null;S.cmp=null;S.undo=[];S.redo=[];S.names={};S.lost=null;S.sysOk=false;pend.clear();draw()}
function trouble(t,x){open(t,h('p',{},x),h('p',{},'Compruebe también que el pedal esté encendido y conectado por USB, y que Windows tenga instalado el controlador del GP-10.'),acts(btn('Ver registro',diag),btn('Cerrar',close),btn('Conectar de nuevo',()=>{close();connect()},true)))}
function ports(i,o){if(!i.length||!o.length)return trouble('No se encontró el GP-10','Windows no muestra ningún equipo MIDI. Suele faltar el controlador (driver) de BOSS para Windows 10/11, que se descarga de la página de soporte del GP-10.');
  const sel=(l,id)=>h('select',{id},l.map((x,n)=>h('option',{value:String(n)},x.name)));open('Elija el puerto del GP-10',h('p',{},'No hay un puerto llamado GP-10. Si usa una interfaz MIDI, elíjala aquí.'),h('p',{},h('label',{for:'pi'},'Entrada'),sel(i,'pi')),h('p',{},h('label',{for:'po'},'Salida'),sel(o,'po')),acts(btn('Cancelar',close),btn('Conectar',()=>start(i[$('#pi').value],o[$('#po').value]),true)))}
function diag(){open('Registro de conexión',h('pre',{},S.logs.join('\n')||'Vacío'),acts(btn('Copiar',()=>navigator.clipboard.writeText(S.logs.join('\n')).then(()=>toast('Registro copiado.'),()=>toast('No se pudo copiar; seleccione el texto a mano.',null,true))),btn('Cerrar',close,true)))}

/* lectura */
async function reread(){const g=await S.ped.readPatch(0);if(!g){toast('No se pudo leer el patch completo.',null,true);return false}
  put(g);S.orig=g;S.cmp=null;S.undo=[];S.redo=[];S.names[S.cur]=GP.nameOf(g);return true}
async function readSys(){const g=await S.ped.readSys();S.sysOk=!!g;if(g)put(g,GP.sysBlocks);return!!g}
async function names(){const me=S.ped;for(let n=1;n<=99&&S.ped===me;n++){if(S.names[n]==null){const s=await me.lock(()=>S.ped===me?me.readName(n):null);if(S.ped!==me)return;S.names[n]??=s}if(n%9===0)list()}list()}
let pcT;function onPC(n){if(S.busy)return;log('El pedal cambió al patch '+n);clearTimeout(pcT);pcT=setTimeout(()=>{keepLost();job(async()=>{S.cur=await S.ped.current()??n;await reread()}).then(draw)},150)}
function onData(r){if(S.busy)return;if(r.a===0){if(r.d[0]+1!==S.cur)onPC(r.d[0]+1);return}
  if(r.a<GP.SYS||r.a>=TEMP+SPAN)return;r.d.forEach((v,i)=>{const a=r.a+i;if(!(performance.now()-(touched.get(a)||-1e9)<500))S.mem.set(a,v)});clearTimeout(onData.t);onData.t=setTimeout(()=>{if(!S.drag)body();head()},80)}
function keepLost(){if(dirty()){S.lost={g:S.cmp||img(),n:S.cur};setTimeout(()=>toast(`Había cambios sin guardar en el patch ${pad(S.lost.n)}.`,['Recuperarlos',recover]),900)}}
async function recover(){const l=S.lost;if(l)await loadImg(l.g,'Cambios recuperados. Guárdelos en el número que quiera.')}
async function go(n){if(n===S.cur)return;keepLost();await job(async()=>{if(!await S.ped.select(n))toast('El pedal no cambió de patch.',null,true);S.cur=await S.ped.current()??S.cur;await reread()});draw()}

/* edición */
const pend=new Map,touched=new Map;let ft;
function flush(){clearTimeout(ft);ft=0;if(!S.ped)return;for(const p of pend.values())S.ped.send(GP.dt1(p.a,GP.enc(p,val(p))));pend.clear()}
function store(p,v){GP.enc(p,v).forEach((x,i)=>{S.mem.set(p.a+i,x);touched.set(p.a+i,performance.now())});pend.set(p.a,p);ft||=setTimeout(flush,30)}
function set(p,v){v=Math.max(p.min,Math.min(p.max,Math.round(v)));const o=val(p);if(o===v||!S.ped)return;if(S.cmp)compare();
  const l=S.undo[S.undo.length-1],now=performance.now();if(l&&l.p===p&&now-l.t<900){l.to=v;l.t=now}else S.undo.push({p,from:o,to:v,t:now});S.redo=[];if(S.undo.length>400)S.undo.shift();
  store(p,v);after(p)}
function after(p){if(deps.has(p.a)){const id=document.activeElement?.id;body();if(id)document.getElementById(id)?.focus()}else binds.get(p.a)?.forEach(f=>f());rig();head()}
async function step(from,to,key){const e=S[from].pop();if(!e)return;if(e.p){S[to].push(e);store(e.p,e[key]);e.t=0;body();head()}else{S[to].push(e);await send(e[key]);body();head()}}
const send=g=>{put(g);return job(async()=>{await S.ped.sendAll(GP.patchMsgs(g,0));await wait(100)})};
async function loadImg(g,msg){const bad=GP.invalid(g);if(bad)return toast('Ese patch tiene datos no válidos ('+bad+') y no se cargó.',null,true);S.cmp=null;S.undo.push({from:img(),to:g});S.redo=[];await send(g);draw();if(msg)toast(msg)}
async function compare(){if(S.cmp){const g=S.cmp;S.cmp=null;await send(g)}else{S.cmp=img();await send(S.orig)}draw()}

/* guardar y organizar */
const opts=(sel)=>Array.from({length:99},(_,i)=>h('option',{value:String(i+1),selected:i+1===sel},`${pad(i+1)}  ${S.names[i+1]??''}`));
const FAIL='El pedal no confirmó la escritura. ';
function saveDlg(){if(S.cmp)return compare().then(saveDlg);const s=h('select',{id:'dst'},opts(S.cur)),w=h('p',{}),up=()=>{const n=+s.value;w.textContent=n===S.cur?`Reemplaza el patch ${pad(n)} con lo que está oyendo.`:`Se perderá lo que hay en ${pad(n)}${S.names[n]?' ('+S.names[n]+')':''}. El patch ${pad(S.cur)} queda como estaba.`};s.onchange=up;up();
  let bk;try{bk=localStorage.getItem('gp10.respaldo')}catch{}
  open('Guardar en el pedal',!bk&&!S.demo&&h('p',{class:'warn'},'Todavía no ha hecho un respaldo desde aquí. Hágalo antes de guardar por primera vez: ',h('button',{class:'btn',onclick:()=>{close();S.tab='bank';draw();backup()}},'Respaldar todo')),h('label',{for:'dst'},'Guardar en el patch'),s,w,acts(btn('Cancelar',close),btn('Guardar',()=>{const n=+s.value;close();save(n)},true)))}
async function save(n){const g=img();let old,ok;await job(async()=>{old=await S.ped.readPatch(n);if(!old)throw Error('No se pudo leer el patch de destino, así que no se escribió nada.');ok=await S.ped.write(n,g);
    if(ok){S.names[n]=GP.nameOf(g);if(n!==S.cur)await S.ped.select(n);S.cur=n;await reread()}});
  if(ok)toast(`Guardado en el patch ${pad(n)} y comprobado.`,['Restaurar lo anterior',()=>putBack(n,old)]);else if(old)toast(FAIL+'Guarde con el botón WRITE del pedal: lo que oye ya está cargado.',null,true);draw()}
async function putBack(n,g){let ok;await job(async()=>{ok=await S.ped.write(n,g);if(ok){S.names[n]=GP.nameOf(g);if(n===S.cur){await S.ped.sendAll(GP.patchMsgs(g,0));await reread()}}});draw();toast(ok?`El patch ${pad(n)} volvió a como estaba.`:FAIL+'No se restauró el patch '+pad(n)+'.',null,!ok)}
function move(){const a=h('select',{id:'ma'},opts(S.cur)),b=h('select',{id:'mb'},opts(Math.min(99,S.cur+1)));
  const run=async sw=>{const x=+a.value,y=+b.value;if(x===y)return toast('Elija dos números distintos.',null,true);close();if(sw||y===S.cur)keepLost();let ok=false,gx,gy;
    await job(async()=>{gx=await S.ped.readPatch(x);gy=await S.ped.readPatch(y);if(!gx||!gy)throw Error('No se pudieron leer los dos patches; no se cambió nada.');
      ok=await S.ped.write(y,gx);if(ok)S.names[y]=GP.nameOf(gx);if(ok&&sw){ok=await S.ped.write(x,gy);if(ok)S.names[x]=GP.nameOf(gy)}
      const g=y===S.cur?gx:sw&&x===S.cur?gy:null;if(ok&&g){await S.ped.sendAll(GP.patchMsgs(g,0));await reread()}});
    draw();if(!gx||!gy)return;ok?toast(sw?`Intercambiados ${pad(x)} y ${pad(y)}.`:`${pad(x)} copiado en ${pad(y)}.`,['Deshacer',async()=>{await putBack(y,gy);if(sw)await putBack(x,gx)}]):toast(FAIL+`Revise los patches ${pad(x)} y ${pad(y)}.`,['Restaurar ambos',async()=>{await putBack(x,gx);await putBack(y,gy)}],true)};
  open('Organizar el banco',h('p',{},'Usa lo que está guardado en el pedal, no los cambios sin guardar.'),h('p',{},h('label',{for:'ma'},'Patch'),a),h('p',{},h('label',{for:'mb'},'Destino'),b),acts(btn('Cancelar',close),btn('Intercambiar',()=>run(true)),btn('Copiar al destino',()=>run(false),true)))}
function tpls(){open('Crear un patch',h('p',{},'Elija un punto de partida. Suena de inmediato y no reemplaza nada hasta que lo guarde.'),h('div',{class:'tpl'},T.map(t=>h('button',{class:'btn',onclick:()=>{close();loadImg(t.img(),`${t.t}: ajústelo y guárdelo donde quiera.`)}},t.t,h('small',{},t.d)))),acts(btn('Cancelar',close)))}

/* archivos */
function down(ms,name){const u=URL.createObjectURL(new Blob([new Uint8Array(ms.flat())],{type:'application/octet-stream'}));h('a',{href:u,download:name}).click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
const day=()=>{const d=new Date;return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const exp1=()=>{const g=img();down(GP.patchMsgs(g,0),`GP-10 ${GP.nameOf(g).replace(/[^\w -]/g,'')||'patch'}.syx`)};
async function prog(title,n,f){let stop=false;const b=h('progress',{max:n,value:0}),t=h('p',{},'');open(title,h('p',{},'No apague ni desconecte el pedal.'),b,t,acts(btn('Detener',()=>stop=true)));const r=await job(()=>f((i,s)=>{b.value=i;t.textContent=s},()=>stop));close();return r}
async function backup(){const r=await prog('Respaldando el pedal',100,async(up,stop)=>{const o=[],bad=[];for(let n=1;n<=99;n++){if(stop())return null;up(n,`Patch ${n} de 99`);const g=await S.ped.readPatch(n);if(g){o.push(...GP.patchMsgs(g,n));S.names[n]=GP.nameOf(g)}else bad.push(n)}
    const s=await S.ped.readSys();if(s)o.push(...GP.sysMsgs(s));return{o,bad,s}});
  if(!r)return toast('Respaldo cancelado: no se creó ningún archivo.');
  if(!r.o.length)return toast('No se pudo leer ningún patch: no se creó el archivo.',null,true);
  down(r.o,`GP-10 respaldo ${day()}${r.bad.length||!r.s?' INCOMPLETO':''}.syx`);
  if(r.bad.length||!r.s)toast(`Respaldo incompleto. Faltan: ${[...r.bad.map(pad),...(r.s?[]:['sistema'])].join(', ')}.`,null,true);
  else{if(!S.demo)try{localStorage.setItem('gp10.respaldo',day())}catch{}toast('Respaldo completo: 99 patches y ajustes del sistema.')}draw()}
function pickFile(){const f=h('input',{type:'file',accept:'.syx'});f.onchange=async()=>{const x=f.files[0];if(x)restore(GP.readSyx(new Uint8Array(await x.arrayBuffer())),x.name)};f.click()}
function restore(r,fn){const ns=Object.keys(r.patches).map(Number);if(!ns.length&&!r.sys)return toast('Ese archivo no contiene patches completos del GP-10.',null,true);
  if(ns.length===1&&ns[0]===0)return loadImg(r.patches[0],`${GP.nameOf(r.patches[0])||'Patch'} cargado. Guárdelo donde quiera.`);
  const us=ns.filter(n=>n>0),bx=us.map(n=>h('input',{type:'checkbox',value:String(n)})),sy=h('input',{type:'checkbox'});
  open('Abrir respaldo',h('p',{},`${fn}: ${us.length} patches${r.sys?' y ajustes del sistema':''}. Marque lo que quiere escribir en el pedal; reemplaza lo que haya en esos números.`),r.bad>0&&h('p',{class:'warn'},`${r.bad} partes del archivo estaban dañadas o incompletas y se omitieron.`),
    h('p',{},btn('Marcar todos',()=>bx.forEach(b=>b.checked=true)),' ',btn('Ninguno',()=>bx.forEach(b=>b.checked=false))),
    h('div',{class:'rlist'},us.map((n,i)=>h('label',{},bx[i],`${pad(n)}  ${GP.nameOf(r.patches[n])}`,S.names[n]&&S.names[n]!==GP.nameOf(r.patches[n])&&h('small',{},`reemplaza ${S.names[n]}`)))),r.sys&&h('p',{},h('label',{},sy,' Restaurar también los ajustes del sistema')),
    acts(btn('Cancelar',close),btn('Probar sin guardar',()=>{const c=bx.filter(b=>b.checked);if(c.length!==1)return toast('Marque un solo patch para probarlo.',null,true);close();loadImg(r.patches[c[0].value],'Cargado sin guardar.')}),
    btn('Escribir en el pedal',async()=>{const c=bx.filter(b=>b.checked).map(b=>+b.value),s=sy.checked;if(!c.length&&!s)return toast('No marcó nada.',null,true);if(c.includes(S.cur))keepLost();let done=0;
      const e=await prog('Escribiendo en el pedal',c.length+1,async(up,stop)=>{for(const n of c){if(stop())return'Detenido';up(done,`Patch ${pad(n)}`);if(!await S.ped.write(n,r.patches[n]))return FAIL+`Se detuvo en el patch ${pad(n)}`;S.names[n]=GP.nameOf(r.patches[n]);done++}
        if(s&&!await S.ped.writeSys(r.sys))return FAIL+'Falló en los ajustes del sistema';if(c.includes(S.cur)){await S.ped.sendAll(GP.patchMsgs(r.patches[S.cur],0));await reread()}if(s)await readSys();return'ok'});
      draw();if(e==='ok')toast(`Escrito y comprobado: ${done} ${done===1?'patch':'patches'}${s?' y el sistema':''}.`);else if(e)toast(`${e}. Patches escritos: ${done}.`,null,true)},true)))}

/* controles */
let binds=new Map,deps=new Set,uid=0;
const bind=(p,f)=>{binds.has(p.a)||binds.set(p.a,[]);binds.get(p.a).push(f);f()};
const wide=p=>GP.labels(p).join('').length<=26&&p.max-p.min<4;
function numeric(p,name){const L=GP.labels(p),id='c'+p.a,r=h('input',{type:'range',min:String(p.min),max:String(p.max),step:'1',id,'aria-label':name,oninput:e=>set(p,+e.target.value),onpointerdown:()=>S.drag=true,onpointerup:()=>S.drag=false,onpointercancel:()=>S.drag=false});
  const t=h('input',{class:'val','aria-label':name+', valor',onfocus:e=>e.target.select(),onkeydown:e=>{if(e.key==='Enter')e.target.blur()},onchange:e=>{const s=e.target.value.trim().replace(',','.').toLowerCase();let i=L.findIndex(x=>x.toLowerCase()===s);if(i<0&&s&&isFinite(parseFloat(s))){let bd=1e9;L.forEach((x,k)=>{if(!/^[+-]?[\d.]+( \S+)?$/.test(x))return;const d=Math.abs(parseFloat(x)-parseFloat(s));if(d<bd){bd=d;i=k}})}if(i>=0)set(p,i+p.min);up()}});
  const up=()=>{const v=val(p);r.value=v;r.style.setProperty('--p',(v-p.min)*100/(p.max-p.min)+'%');t.value=L[v-p.min]??v;r.setAttribute('aria-valuetext',t.value)};bind(p,up);return{r,t,id}}
function control(p,l=p.l){const L=GP.labels(p);
  if(p.kind==='bool'){const b=h('button',{class:'tg',role:'switch',id:'c'+p.a,title:p.n,onclick:()=>set(p,1-val(p))},h('i'),l);bind(p,()=>b.setAttribute('aria-checked',!!val(p)));return h('div',{class:'ctl'},b)}
  if(p.kind==='list'){let c;if(wide(p)){c=h('div',{class:'seg',role:'radiogroup','aria-label':l},L.map((x,i)=>h('button',{role:'radio',id:'c'+p.a+'_'+i,onclick:()=>set(p,i+p.min)},x)));bind(p,()=>[...c.children].forEach((b,i)=>b.setAttribute('aria-checked',i+p.min===val(p))))}
    else{c=h('select',{id:'c'+p.a,onchange:e=>set(p,+e.target.value)},L.map((x,i)=>h('option',{value:String(i+p.min)},x)));bind(p,()=>c.value=val(p))}
    return h('div',{class:'ctl',title:p.n},h('div',{class:'lb'},wide(p)?h('span',{},l):h('label',{for:'c'+p.a},l)),c)}
  const n=numeric(p,l),st=(d,s)=>h('button',{'aria-label':`${s} ${l}`,onclick:()=>set(p,val(p)+d)},d<0?'−':'+');
  return h('div',{class:'ctl',title:p.n},h('div',{class:'lb'},h('label',{for:n.id},l),n.t),h('div',{class:'rg'},st(-1,'Bajar'),n.r,st(1,'Subir')))}
const NOTE=['Do','Do#','Re','Re#','Mi','Fa','Fa#','Sol','Sol#','La','La#','Si'],OPEN=[64,59,55,50,45,40];
function strings(ps){const rows=new Map;for(const p of ps){rows.has(p.l)||rows.set(p.l,[]);rows.get(p.l)[p.s-1]=p}
  return h('div',{class:'str'},h('table',{},h('tr',{},h('th',{},'Cuerda'),[6,5,4,3,2,1].map(s=>h('th',{},s+(s===6?' (grave)':s===1?' (aguda)':'')))),[...rows].map(([l,r])=>h('tr',{},h('th',{scope:'row'},l),[5,4,3,2,1,0].map(i=>{const p=r[i],n=numeric(p,`${l}, cuerda ${i+1}`),nt=/Shift/.test(p.n)&&p.b.k==='tune'&&h('div',{class:'nt'});if(nt)bind(p,()=>nt.textContent=NOTE[(OPEN[i]+val(p)-24+120)%12]);return h('td',{title:p.n},n.t,n.r,nt)})))))}
const vis=p=>{if(!p.w)return true;const c=p.b.at[p.w[0]];deps.add(c.a);return p.w[1].includes(val(c))&&vis(c)};
function params(k,skip=[],hide=()=>false){const gs=new Map;for(const p of B[k].p){if(skip.includes(p.o)||hide(p)||!vis(p))continue;gs.has(p.g)||gs.set(p.g,[]);gs.get(p.g).push(p)}
  return[...gs].map(([g,ps])=>{const a=ps.filter(p=>!p.s),s=ps.filter(p=>p.s);return h('section',{class:'grp'},g&&h('h3',{},g),a.length>0&&h('div',{class:'grid'},a.map(p=>control(p))),s.length>0&&strings(s))})}

/* secciones */
const CH=['amp','fx','wah','chorus','delay','reverb','eq','ns','fv'],FXB=['fx_od','fx_cmp','fx_lim','fx_eq','fx_tw','fx_ps','fx_har','fx_pb','fx_ph','fx_fl','fx_tr','fx_pan','fx_rot','fx_uv','fx_cho','fx_dly'],MB=['egtr','ac','bass','synth','poly'];
const NM={model:'Modelado',normal:'Pastilla normal',amp:'Amplificador',fx:'FX',wah:'Wah',chorus:'Chorus',delay:'Delay',reverb:'Reverb',eq:'Ecualizador',ns:'Supresor de ruido',fv:'Pedal de volumen',tune:'Afinación',mix:'Nivel y mezcla',ctl:'Controles',asg:'Asignaciones'};
const SH={amp:'Amp',eq:'EQ',ns:'Ruido',fv:'Volumen'};
const HINT={model:'La pastilla GK envía cada cuerda por separado. Aquí elige qué instrumento imita.',normal:'La señal de la pastilla propia de su guitarra. Puede sonar sola o junto al modelado.',tune:'Cambia la afinación sin tocar las clavijas.',mix:'Volumen general del patch y equilibrio entre modelado y pastilla normal.',fv:'Qué tanto recorrido usa el pedal cuando controla el volumen.',ctl:'Qué hacen los interruptores y pedales en este patch.'};
const type=k=>k==='model'?(V('model',1)===3?text(P('synth',0)):V('model',1)===4?text(P('poly',0)):text(P(MB[V('model',1)],0))):k==='fx'?text(P('fx',1)):k==='amp'||k==='wah'||k==='delay'||k==='reverb'?text(P(k,1)):k==='chorus'?text(P(k,1)):'';
const power={model:['model',0],normal:['common',4],amp:['amp',0],fx:['fx',0],wah:['wah',0],chorus:['chorus',0],delay:['delay',0],reverb:['reverb',0],eq:['eq',0],ns:['ns',0]};
const order=()=>B.chain.p.map(val);
function reorder(from,to){if(from===to||from<0||to<0||to>10)return;const o=order(),[x]=o.splice(from,1);o.splice(to,0,x);const g=img(),n=g.slice();o.forEach((v,i)=>n[B.chain.ofs+i]=v);if(S.cmp)return;S.undo.push({from:g,to:n});S.redo=[];o.forEach((v,i)=>S.mem.set(B.chain.base+i,v));S.ped.send(GP.dt1(B.chain.base,o));body();head()}
function ped(k,cls=''){const w=power[k],on=!w||V(...w)===1;return h('div',{class:`ped ${cls} ${on?'on':'off'}`,style:cls?null:`--c:var(--c-${k})`,'data-on':S.sec===k?'true':'false'},h('button',{class:'sel',id:'p_'+k,'aria-pressed':S.sec===k?'true':'false','aria-label':`Editar ${NM[k]}`,onclick:()=>{S.sec=k;body();document.getElementById('p_'+k)?.focus()}},cls?h('strong',{},w&&h('span',{class:'led'}),NM[k]):[w?h('span',{class:'led'}):h('span',{style:'height:11px'}),h('strong',{},SH[k]||NM[k])],h('small',{},type(k))),
  w&&h('button',{class:'sw',id:'w_'+k,'aria-label':`${on?'Apagar':'Encender'} ${NM[k]}`,'aria-pressed':on?'true':'false',onclick:()=>{set(P(...w),on?0:1);document.getElementById('w_'+k)?.focus()}},cls?(on?'On':'Off'):(on?'Encendido':'Apagado')))}
let dragI=-1;
function rigEl(){const o=order();let nn=0;const sv=(n,c)=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 34 70');s.setAttribute('preserveAspectRatio','none');s.setAttribute('aria-hidden','true');s.innerHTML=[...Array(n)].map((_,i)=>`<path d="M0 ${n>1?10+i*10:35} C20 ${n>1?10+i*10:35} 16 ${c} 34 ${c}" fill="none" stroke="#17150f" stroke-width="${n>1?1+i*.45:4}" vector-effect="non-scaling-stroke"/>`).join('');return s};
  return h('div',{class:'rig',id:'rig'},h('div',{class:'src'},ped('model','srcp'),ped('normal','srcp')),h('div',{class:'wire'},sv(6,73),sv(1,-3)),h('div',{class:'chain'},o.map((v,i)=>{
    const over={ondragover:e=>{e.preventDefault();e.currentTarget.classList.add('over')},ondragleave:e=>e.currentTarget.classList.remove('over'),ondrop:e=>{e.preventDefault();reorder(dragI,i)}};
    if(v===9){const t=nn++?'Mezcla':'División';return h('div',{class:'slot n',...over,title:t+' de la señal'},h('i',{class:'node'}),h('span',{},t))}
    return h('div',{class:'slot',draggable:'true',ondragstart:e=>{dragI=i;e.dataTransfer.setData('text','x');e.dataTransfer.effectAllowed='move'},...over},ped(CH[v]))})))}
function rig(){const r=$('#rig');if(r){const x=r.scrollLeft,n=rigEl();r.replaceWith(n);n.scrollLeft=x}}
function section(){const k=S.sec,w=power[k];if(w)deps.add(P(...w).a);const ci=order().indexOf(CH.indexOf(k)),out=[h('div',{class:'sech'},h('h2',{},NM[k]),h('span',{class:'sp'}),CH.includes(k)&&[btn('Mover antes',()=>reorder(ci,ci-1),false,ci<=0),btn('Mover después',()=>reorder(ci,ci+1),false,ci>=10)])];
  if(HINT[k])out.push(h('p',{class:'hint'},HINT[k]));if(w&&!V(...w))out.push(h('p',{class:'hint'},'Está apagado: los cambios se oirán cuando lo encienda.'));
  if(k==='model'){const m=V('model',1);deps.add(P('model',1).a);deps.add(P(MB[m],0).a);out.push(h('section',{class:'grp'},h('div',{class:'grid'},control(P('model',1),'Instrumento'))),params(MB[m]),params('model',[0,1]))}
  else if(k==='normal')out.push(h('section',{class:'grp'},h('div',{class:'grid'},[5,6].map(o=>control(P('common',o))))));
  else if(k==='mix')out.push(params('common',[4,5,6]));
  else if(k==='fx'){const f=V('fx',1);deps.add(P('fx',1).a);out.push(h('section',{class:'grp'},h('div',{class:'grid'},control(P('fx',1),'Efecto'))),params(FXB[f]))}
  else if(k==='ctl'){const map=[[0,0,'CTL1'],[1,2,'CTL2'],[2,4,'CTL3'],[3,6,'CTL4'],[20,8,'Botón GK S1'],[21,10,'Botón GK S2'],[30,12,'Interruptor EXP'],[32,14,'Pedal EXP apagado'],[33,15,'Pedal EXP encendido'],[34,16,'Pedal EXP 2'],[35,17,'Volumen GK']],x=S.sysOk?map.filter(([s])=>V('sctl',s)!==1):[];
    if(x.length)out.push(h('div',{class:'warn'},`Estos tienen una función fija en Sistema y no obedecen al patch: ${x.map(([s,,n])=>`${n} (${text(P('sctl',s))})`).join(', ')}. Para usarlos por patch, elija PATCH SETTING en Sistema.`));out.push(params('ctl'))}
  else if(k==='asg'){out.push(h('p',{class:'warn'},'Avanzado. Roland no publica qué parámetro corresponde a cada número de destino, así que conviene elegir el destino en el pedal y afinar aquí el resto.'));for(let i=1;i<=8;i++){const ps=B.asg.p.filter(p=>p.g==='Asignación '+i);deps.add(ps[0].a);out.push(h('section',{class:'grp'},h('h3',{},'Asignación '+i),h('div',{class:'grid'},(val(ps[0])?ps:ps.slice(0,1)).map(p=>control(p)))))}}
  else out.push(...params(k,w?[w[1]]:[]).flat());
  return h('div',{class:'sec'},out.flat())}
const TABS=[['patch','Patch'],['sys','Sistema'],['bank','Respaldos']];
function body(){binds=new Map;deps=new Set;const m=$('main'),y=m.scrollTop,rx=$('#rig')?.scrollLeft||0;
  if(!S.ped){m.replaceChildren(h('div',{class:'start'},h('h1',{},'Edite su GP-10 desde el navegador'),h('p',{class:'hint'},'Cree y organice los 99 patches sin pelear con los menús del pedal. No instala nada: es solo esta página.'),h('ol',{},h('li',{},'Conecte el GP-10 por USB y enciéndalo.'),h('li',{},'Cierre BOSS Tone Studio, aunque esté congelado, desde el Administrador de tareas.'),h('li',{},'Pulse Conectar y permita el uso de dispositivos MIDI.')),h('div',{class:'acts'},btn('Conectar el GP-10',connect,true),btn('Probar sin pedal',()=>begin(new GP.Demo,true)),btn('Ver registro',diag)),h('p',{class:'hint credit'},'Proyecto de Tomás de Camino Beck, desarrollado con Claude Opus 5.6 de Anthropic. No es un producto oficial de BOSS ni de Roland. ',h('a',{href:'https://github.com/tomascenfo/boss-gp-10-editor'},'Código y guía en GitHub'))));return}
  const nav=h('nav',{class:'tabs',role:'tablist'},TABS.map(([k,t])=>h('button',{role:'tab',id:'t_'+k,'aria-selected':S.tab===k?'true':'false',onclick:()=>{S.tab=k;body();m.scrollTop=0;$('#t_'+k).focus()}},t)));let c;
  if(S.tab==='patch')c=[rigEl(),h('div',{class:'chips'},['tune','mix','ctl','asg'].map(k=>h('button',{class:'btn',id:'p_'+k,'aria-pressed':S.sec===k?'true':'false',onclick:()=>{S.sec=k;body();$('#p_'+k).focus()}},NM[k]))),section()];
  else if(S.tab==='sys')c=sysView();
  else{let bk;try{bk=localStorage.getItem('gp10.respaldo')}catch{}
    c=[h('div',{class:'sec'},h('h2',{},'Respaldos y archivos'),h('p',{class:'hint'},`Un solo archivo .syx con los 99 patches y los ajustes del sistema. ${bk?'Último respaldo: '+bk+'.':'Todavía no ha hecho ninguno desde este navegador.'}`),h('div',{class:'acts'},btn('Respaldar todo',backup,true),btn('Abrir archivo .syx',pickFile),btn('Exportar el patch actual',exp1)),
    h('section',{class:'grp',style:'margin-top:24px'},h('h3',{},'Conexión'),h('div',{class:'grid'},h('div',{class:'ctl'},(()=>{const b=h('button',{class:'tg',role:'switch','aria-checked':S.sync?'true':'false',onclick:()=>{S.sync=!S.sync;S.ped.send(GP.dt1(GP.lin([127,0,0,1]),[S.sync?1:0]));b.setAttribute('aria-checked',S.sync)}},h('i'),'Reflejar aquí lo que mueva en el pedal');return b})())),h('p',{class:'hint'},'Esta opción usa un mensaje que no figura en el documento de Roland. Se apaga al desconectar.'),h('div',{class:'acts'},btn('Ver registro',diag),btn('Desconectar',()=>{keepLost();drop()}))))]}
  m.replaceChildren(nav,...c);m.scrollTop=y;if($('#rig'))$('#rig').scrollLeft=rx}
function sysView(){if(!S.sysOk)return[h('p',{},'No se pudieron leer los ajustes del sistema.'),btn('Leer de nuevo',()=>job(readSys).then(body),true)];
  const act=V('sys',7);S.gk??=act||V('common',3)+1;
  return[h('div',{class:'sec'},h('h2',{},'Sistema'),h('p',{class:'hint'},'Valen para todo el pedal y se aplican al instante.'),params('sys'),
    h('h2',{},'Interruptores y pedales'),h('p',{class:'hint'},'Con PATCH SETTING, cada patch decide la función.'),params('sctl'),
    h('h2',{},'Pastilla GK'),h('p',{class:'hint'},`Hay tres ajustes, uno por guitarra. ${act?`El pedal usa el ${act}.`:`Cada patch elige el suyo; el actual usa el ${V('common',3)+1}.`}`),h('div',{class:'chips'},[1,2,3].map(n=>h('button',{class:'btn','aria-pressed':S.gk===n?'true':'false',onclick:()=>{S.gk=n;body()}},'Ajuste '+n))),params('gk'+S.gk),
    h('h2',{},'Guitarra a MIDI'),params('g2m'))]}

/* encabezado y lista */
function head(){const on=!!S.ped,d=on&&dirty();$('.no').textContent=on?pad(S.cur):'--';const n=$('#name');n.disabled=!on;if(document.activeElement!==n)n.value=on?GP.nameOf(img()):'GP-10';
  $('.st').replaceChildren(on?(S.demo?'Demostración':'Conectado'):'Sin conexión',h('br'),!on?'':S.cmp?'Oyendo el original':d?'Cambios sin guardar':'Guardado');
  $('#bSave').disabled=!on||!!S.cmp;$('#bUndo').disabled=!S.undo.length||!!S.cmp;$('#bRedo').disabled=!S.redo.length||!!S.cmp;$('#bCmp').disabled=!d;$('#bCmp').textContent=S.cmp?'Volver a mis cambios':'Oír original';$('#bNew').disabled=$('#bMove').disabled=!on}
function list(){const q=$('#q').value.trim().toLowerCase(),l=$('#plist');$('aside').hidden=false;if(!S.ped){l.replaceChildren(h('li',{class:'hint',style:'padding:6px 8px'},'Los patches aparecen al conectar.'));return}
  const y=l.scrollTop;l.replaceChildren(...Array.from({length:99},(_,i)=>i+1).filter(n=>!q||pad(n).includes(q)||(S.names[n]||'').toLowerCase().includes(q)).map(n=>h('li',{class:n===S.cur?'cur':''},h('button',{'aria-current':n===S.cur?'true':null,onclick:()=>go(n)},h('b',{},pad(n)),S.names[n]??'…'))));l.scrollTop=y}
function draw(){head();list();body()}
const nm=$('#name');nm.oninput=()=>{if(S.cmp||!S.ped)return;nm.value=nm.value.replace(/[^\x20-\x7E]/g,c=>c.normalize('NFD').replace(/[^\x20-\x7E]/g,''))};
nm.onchange=()=>{if(!S.ped||S.cmp)return head();const a=img(),g=a.slice();GP.setName(g,nm.value);if(same(a,g))return;S.undo.push({from:a,to:g});S.redo=[];put(g);S.ped.send(GP.dt1(B.name.base,Array.from(g.slice(B.name.ofs,B.name.ofs+12))));head()};nm.onkeydown=e=>{if(e.key==='Enter')nm.blur()};
$('#q').oninput=list;$('#bSave').onclick=saveDlg;$('#bUndo').onclick=()=>step('undo','redo','from');$('#bRedo').onclick=()=>step('redo','undo','to');$('#bCmp').onclick=compare;$('#bNew').onclick=tpls;$('#bMove').onclick=move;
addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||dlg.open||S.busy||!S.ped)return;const k=e.key.toLowerCase(),tx=e.target.matches?.('#name,#q,.val');if(k==='s'){e.preventDefault();document.activeElement.blur();if(!S.cmp)saveDlg()}else if(!tx&&k==='z'){e.preventDefault();$(e.shiftKey?'#bRedo':'#bUndo').click()}else if(!tx&&k==='y'){e.preventDefault();$('#bRedo').click()}});
addEventListener('pointerup',()=>S.drag=false);addEventListener('beforeunload',e=>{if(S.ped&&!S.demo&&dirty())e.preventDefault()});addEventListener('pagehide',()=>{if(S.sync&&S.ped)S.ped.send(GP.dt1(GP.lin([127,0,0,1]),[0]))});
draw();
})();
