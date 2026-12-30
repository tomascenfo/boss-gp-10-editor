// Uso: node tests/protocolo.test.js
const fs=require('fs'),path=require('path'),A=require('assert');
const src=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const m={exports:{}};new Function('module',src('core.js').replace('/*DATA*/null',()=>src('data.json')))(m);const GP=m.exports;
const hx=b=>b.map(x=>x.toString(16).padStart(2,'0')).join(' ').toUpperCase(),L=(...a)=>GP.lin(a);
let n=0;for(const b of Object.values(GP.B))for(const p of b.p){GP.labels(p);n++}          // cada escala calza con su rango
// Mensajes con suma de verificación conocida
A.equal(hx(GP.dt1(L(0x20,0,0x10,1),[0])),'F0 41 10 00 00 00 05 12 20 00 10 01 00 4F F7');
A.equal(hx(GP.dt1(L(0x20,1,0x70,2),GP.enc(GP.B.delay.at[2],1000))),'F0 41 10 00 00 00 05 12 20 01 70 02 03 0E 08 54 F7');
for(const t of GP.T)A.equal(GP.invalid(t.img()),'',t.t);                                   // plantillas dentro de rango
const g=GP.T[0].img(),r=GP.readSyx(new Uint8Array([...GP.patchMsgs(g,0),...GP.patchMsgs(g,99)].flat()));
A.deepEqual(r.patches[0],g);A.deepEqual(r.patches[99],g);A.equal(r.bad,0);                 // ida y vuelta de .syx
A.equal(hx(GP.patchMsgs(g,99)[0].slice(8,12)),'23 0C 00 00');                              // dirección del patch 99
(async()=>{const p=new GP.Pedal(new GP.Demo,{});A.equal(await p.current(),1);A(await p.write(99,g));A.deepEqual(await p.readPatch(99),g);A(await p.select(99));A(await p.readSys());
console.log(`ok: ${n} parámetros, ${GP.tot} bytes por patch`)})();
