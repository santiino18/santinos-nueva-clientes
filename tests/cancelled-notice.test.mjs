import assert from 'node:assert/strict';
import vm from 'node:vm';
import {test} from 'node:test';
import {register} from 'node:module';
register('./html-loader.mjs',import.meta.url);
const {default:worker}=await import('../worker.js');
const page=await (await worker.fetch(new Request('https://client.example/'),{})).text();
const now=1000000,id='a'.repeat(64);
const states=[
 ['cancelled','cancelled','Reserva cancelada'],
 ['checkout','awaiting','Pago sin completar'],
 ['checkout','rejected','Pago rechazado'],
 ['processing','awaiting','Pago en procesamiento'],
 ['creating','awaiting','Consultando tu pago'],
 ['verifying','awaiting','Consultando tu pago'],
 ['local_pending','awaiting','Tu solicitud está pendiente'],
 ['paid','success','¡TU TURNO ESTÁ CONFIRMADO!'],
 ['local_confirmed','success','¡TU TURNO ESTÁ CONFIRMADO!'],
 ['failed','rejected','Pago rechazado'],
 ['expired','expired','Tiempo vencido'],
 ['review','review','Estamos revisando tu reserva'],
 ['refunded','review','Estamos revisando tu reserva'],
];
function setup(reduced=false){
 let time=now,seq=0,guards=0,checks=0,store=null;
 const tasks=new Map(),classes=new Set(),visibility=new Map();
 const card={hidden:false,classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},style:{setProperty(){},removeProperty(){}},getBoundingClientRect:()=>({height:800}),contains:()=>false};
 const el=id=>{if(id==='mp-result')return card;if(!visibility.has(id))visibility.set(id,{hidden:true,textContent:'',focus(){}});return visibility.get(id)};
 const ctx=vm.createContext({Date:{now:()=>time},mpEl:el,mpLookup:id,mpCurrentData:{payment:'cancelled',lookup:id},mpLastPhase:'cancelled',mpPollMode:'mp',mpIsHex64:s=>/^[a-f0-9]{64}$/.test(s),movimiento:{matches:reduced},setTimeout:(fn,delay)=>{const key=++seq;tasks.set(key,{fn,at:time+delay});return key},clearTimeout:key=>tasks.delete(key),document:{addEventListener(){},getElementById(){},activeElement:null},window:{addEventListener(){}},mpUpdateGuard:()=>{guards++;ctx.mpSyncCompactNotice()},mpReadStore:()=>store,mpCheck:()=>checks++});
 const start=page.indexOf('      let mpCancelNoticeId='),end=page.indexOf('      function mpShow(',start);
 assert.ok(start>=0&&end>start);
 vm.runInContext(page.slice(start,end),ctx);
 function show(state,prior=null,same=false){
  const [payment,phase,title]=state;card.hidden=false;ctx.mpCurrentData={payment,lookup:ctx.mpLookup};ctx.mpLastPhase=phase;el('mp-title').textContent=title;
  const timestamp=ctx.mpTrackCancelNotice(ctx.mpCurrentData,phase,prior,same);ctx.mpSyncCompactNotice();
  store={lookup:ctx.mpLookup,mode:'mp',state:payment,cancelNoticeAt:timestamp,noticeKey:ctx.mpNoticeKey(ctx.mpCurrentData,phase)};
  return timestamp;
 }
 ctx.mpShow=(r)=>show([r.payment,ctx.mpLastPhase,el('mp-title').textContent],store,true);
 function advance(ms){
  const dest=time+ms;
  while(tasks.size){const [key,task]=[...tasks].sort((a,b)=>a[1].at-b[1].at)[0];if(task.at>dest)break;time=task.at;tasks.delete(key);task.fn()}
  time=dest;
 }
 return {ctx,el,card,classes,advance,show,store:()=>store,guards:()=>guards,checks:()=>checks};
}
test('all payment and booking notices fade at 100 seconds, compact link is preserved',()=>{
 for(const state of states){
  const {ctx,card,classes,advance,guards,show,el}=setup();
  assert.equal(show(state),now);
  advance(99999);assert.equal(card.hidden,false);assert.equal(classes.has('is-cancel-fading'),false);
  advance(1);assert.equal(classes.has('is-cancel-fading'),true);assert.equal(card.hidden,false);
  advance(500);assert.equal(card.hidden,true);assert.equal(classes.has('is-cancel-fading'),false);assert.equal(guards(),1);
  assert.equal(ctx.mpLookup,id);assert.equal(ctx.mpCurrentData.payment,state[0]);
  assert.equal(el('mp-compact-notice').hidden,false);assert.equal(el('mp-compact-status').textContent,state[2]);
  show(state);assert.equal(card.hidden,true);
 }
});
test('repeated checkout status polling does not extend deadline or reopen hidden card; reload remembers it',()=>{
 const state=states[1],{advance,card,show,store}=setup();
 show(state);const prior=store();
 for(let n=0;n<10;n++){advance(10000);show(state,prior,true)}
 advance(501);assert.equal(card.hidden,true);
 const reload=setup(true);reload.advance(100001);reload.show(state,prior,true);assert.equal(reload.card.hidden,true);
});
test('every changed status has a fresh deadline; stale fade does not hide payment approval or next reservation',()=>{
 const {ctx,card,advance,classes,show,el}=setup();
 show(states[1]);advance(100000);assert.ok(classes.has('is-cancel-fading'));
 show(states[7]);advance(500);assert.equal(card.hidden,false);assert.equal(classes.has('is-cancel-fading'),false);
 advance(99500);advance(500);assert.equal(card.hidden,true);assert.equal(el('mp-compact-status').textContent,states[7][2]);
 ctx.mpLookup='b'.repeat(64);show(states[1]);assert.equal(card.hidden,false);assert.equal(el('mp-compact-notice').hidden,true);
});
test('redirect to Mercado Pago is never timed by status compaction',()=>{
 const {card,advance,classes,show}=setup();
 show(states[1]);advance(100000);assert.ok(classes.has('is-cancel-fading'));
 show(['redirecting','redirecting','Te llevamos a Mercado Pago']);advance(180000);
 assert.equal(card.hidden,false);assert.equal(classes.has('is-cancel-fading'),false);
});
test('compact link reopens full card without waiting and requests fresh server status',()=>{
 const {ctx,card,classes,advance,show,el,checks}=setup(true);
 show(states[1]);advance(100000);assert.equal(card.hidden,true);assert.equal(classes.has('is-cancel-fading'),false);
 ctx.mpReopenNotice();
 assert.equal(card.hidden,false);assert.equal(el('mp-compact-notice').hidden,true);assert.equal(checks(),1);
 advance(99999);assert.equal(card.hidden,false);advance(1);assert.equal(card.hidden,true);
});
test('actual worker includes compact notice, preserves saved receipt and polling and valid scripts',()=>{
 for(const marker of ['id="santino-cancel-notice-style"','id="mp-compact-notice"','id="mp-compact-open"','noticeKey:r.payment===','mpCancelNoticeAt+100000-Date.now','mpEl("mp-compact-open").addEventListener("click",mpReopenNotice)','if(!(mpCancelDismissed&&mpNoticeMatches()))','mpScheduleNextPoll(e.status===429?15000:3000)','/api/mp/status','/api/mp/cancel','/api/mp/start'])assert.ok(page.includes(marker),marker);
 for(const m of page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim()&&!m[0].startsWith('<script type="application/ld+json"'))new vm.Script(m[1]);
});
