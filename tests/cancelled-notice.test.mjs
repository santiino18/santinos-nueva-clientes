import assert from 'node:assert/strict';
import vm from 'node:vm';
import {test} from 'node:test';
import {register} from 'node:module';
register('./html-loader.mjs',import.meta.url);
const {default:worker}=await import('../worker.js');
const page=await (await worker.fetch(new Request('https://client.example/'),{})).text();
const now=1000000,id='a'.repeat(64);
function setup(reduced=false){
 let time=now,seq=0,guards=0;
 const tasks=new Map(),classes=new Set();
 const card={hidden:false,classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},style:{setProperty(){},removeProperty(){}},getBoundingClientRect:()=>({height:800}),contains:()=>false};
 const ctx=vm.createContext({Date:{now:()=>time},mpEl:()=>card,mpLookup:id,mpCurrentData:{payment:'cancelled'},mpIsHex64:s=>/^[a-f0-9]{64}$/.test(s),movimiento:{matches:reduced},setTimeout:(fn,delay)=>{const key=++seq;tasks.set(key,{fn,at:time+delay});return key},clearTimeout:key=>tasks.delete(key),document:{addEventListener(){},getElementById(){},activeElement:null},window:{addEventListener(){}},mpUpdateGuard:()=>guards++});
 const start=page.indexOf('      let mpCancelNoticeId='),end=page.indexOf('      function mpShow(',start);
 assert.ok(start>=0&&end>start);
 vm.runInContext(page.slice(start,end),ctx);
 function advance(ms){
  const dest=time+ms;
  while(tasks.size){const [key,task]=[...tasks].sort((a,b)=>a[1].at-b[1].at)[0];if(task.at>dest)break;time=task.at;tasks.delete(key);task.fn()}
  time=dest;
 }
 return {ctx,card,classes,advance,guards:()=>guards};
}
test('only confirmed cancellation fades after exactly 100 seconds and finishes in 500ms',()=>{
 const {ctx,card,classes,advance,guards}=setup();
 assert.equal(ctx.mpTrackCancelNotice({payment:'cancelled'},'cancelled',null,false),now);
 advance(99999);assert.equal(card.hidden,false);assert.equal(classes.has('is-cancel-fading'),false);
 advance(1);assert.equal(classes.has('is-cancel-fading'),true);assert.equal(card.hidden,false);
 advance(500);assert.equal(card.hidden,true);assert.equal(classes.has('is-cancel-fading'),false);assert.equal(guards(),1);
 assert.equal(ctx.mpLookup,id);assert.equal(ctx.mpCurrentData.payment,'cancelled');
 card.hidden=false;ctx.mpTrackCancelNotice({payment:'cancelled'},'cancelled',null,false);assert.equal(card.hidden,true);
});
test('repeat cancellation reads do not move the deadline; a reload remembers it',()=>{
 const {ctx,advance,card}=setup();
 ctx.mpTrackCancelNotice({payment:'cancelled'},'cancelled',null,false);advance(50000);
 ctx.mpTrackCancelNotice({payment:'cancelled'},'cancelled',null,false);advance(50500);assert.equal(card.hidden,true);
 const reload=setup(true);reload.advance(100001);reload.ctx.mpTrackCancelNotice({payment:'cancelled'},'cancelled',{cancelNoticeAt:now},true);assert.equal(reload.card.hidden,true);
});
test('new payment or paid status cancels an in-progress fade; no other state auto-dismisses',()=>{
 for(const payment of ['paid','processing','checkout','review','failed','expired','redirecting','verifying']){
  const {ctx,card,advance,classes}=setup();
  ctx.mpTrackCancelNotice({payment:'cancelled'},'cancelled',null,false);advance(100000);
  ctx.mpCurrentData={payment};ctx.mpTrackCancelNotice({payment},payment,null,false);
  advance(180000);assert.equal(card.hidden,false,payment);assert.equal(classes.has('is-cancel-fading'),false);
 }
});
test('reduced motion hides at the deadline without animation; explicit lookup can display again',()=>{
 const {ctx,card,classes,advance}=setup(true);
 ctx.mpTrackCancelNotice({payment:'cancelled'},'cancelled',null,false);advance(100000);
 assert.equal(card.hidden,true);assert.equal(classes.has('is-cancel-fading'),false);
 card.hidden=false;vm.runInContext('mpCancelExplicit=true',ctx);ctx.mpTrackCancelNotice({payment:'cancelled'},'cancelled',{cancelNoticeAt:now},true);
 assert.equal(card.hidden,false);advance(100000);assert.equal(card.hidden,true);
});
test('actual worker includes notice style, persists deadline and preserves payment/booking routes',()=>{
 assert.match(page,/id="santino-cancel-notice-style"/);
 assert.match(page,/cancelNoticeAt:cancelNoticeAt/);
 assert.match(page,/mpCancelNoticeAt\+100000-Date\.now/);
 for(const m of page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim()&&!m[0].startsWith('<script type="application/ld+json"'))new vm.Script(m[1]);
});
