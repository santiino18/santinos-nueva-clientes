import assert from 'node:assert/strict';
import vm from 'node:vm';
import {test} from 'node:test';
import {register} from 'node:module';
import {statusNavigationUI} from '../status-navigation.js';
register('./html-loader.mjs',import.meta.url);
const {default:worker}=await import('../worker.js');
const page=await (await worker.fetch(new Request('https://client.invalid/'),{})).text();
const source=page.slice(page.indexOf('      let mpTravelEpoch='),page.indexOf('      // Stop our animation'));
function fixture(reduce=false){
 let time=0,seq=0,scrollY=4000,top=120,offset=16,editing=false,blur=0;
 const frames=new Map(),timers=new Map(),jumps=[],classes=new Set();
 const card={hidden:false,closest:()=>null,dataset:{phase:'awaiting'},getBoundingClientRect:()=>({top:top-scrollY})};
 const err={hidden:true,closest:()=>null,dataset:{phase:'rejected'},getBoundingClientRect:()=>({top:100-scrollY})};
 const title={textContent:'Pago en procesamiento'},detail={};
 const window={get scrollY(){return scrollY},visualViewport:{get offsetTop(){return offset}},scrollTo({top}){jumps.push(top);scrollY=top}};
 const doc={hidden:false,activeElement:{matches:()=>editing,blur(){blur++;editing=false}},documentElement:{classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)}},scrollingElement:{scrollHeight:8000,clientHeight:600}};
 const ctx=vm.createContext({window,document:doc,mpSyncViewportBar:()=>{},mpEl:id=>({'mp-title':title,'mp-submit-error':err,'mp-submit-error-text':detail}[id]),movimiento:{matches:reduce},mpLookup:'a'.repeat(64),enviando:false,mpCancelling:false,mpRetrying:false,requestAnimationFrame:fn=>{const k=++seq;frames.set(k,fn);return k},cancelAnimationFrame:k=>frames.delete(k),setTimeout:(fn,ms)=>{const k=++seq;timers.set(k,{fn,time:time+ms});return k},clearTimeout:k=>timers.delete(k)});
 vm.runInContext(source,ctx);
 function advance(ms){const until=time+ms;while(time<until){time+=16;for(const [k,f] of [...frames]){frames.delete(k);f(time)}for(const [k,t] of [...timers])if(t.time<=time){timers.delete(k);t.fn()}}}
 return {ctx,card,err,title,detail,jumps,classes,advance,setScroll:y=>{scrollY=y},setTop:y=>{top=y},setOffset:y=>{offset=y},setEditing:v=>{editing=v},get blur(){return blur}};
}
const lookup='a'.repeat(64),pending={lookup,payment:'processing',booking:'pending'},paid={lookup,payment:'paid',booking:'booked'};
test('served Worker has exactly one status navigator and valid scripts',()=>{
 for(const m of ['id="santino-status-navigation-style"','id="mp-submit-error"','function mpNavigateStatus(','mpNavigateStatus(card,r,phase,scroll);'])assert.equal(page.split(m).length,2,m);
 assert.equal(statusNavigationUI(page),page);
 for(const m of page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim()&&!m[0].startsWith('<script type="application/ld+json"'))new vm.Script(m[1]);
});
test('animate after commit layout, track shifted layout and dynamic visual viewport, then stop',()=>{
 const h=fixture(),c=h.ctx;c.mpNavigateStatus(h.card,pending,'awaiting',true);
 assert.equal(h.jumps.length,0);
 h.advance(300);h.setTop(180);h.setOffset(26);h.advance(850);
 assert.equal(h.jumps.at(-1),134);
 assert.equal(h.classes.size,0);
});
test('same polling/email update cannot re-scroll; a genuine new phase can',()=>{
 const h=fixture(true),c=h.ctx;c.mpNavigateStatus(h.card,pending,'awaiting',false);h.advance(400);
 const n=h.jumps.length;h.setScroll(4000);
 c.mpNavigateStatus(h.card,{...pending,email_sent:true},'awaiting',false);h.advance(400);assert.equal(h.jumps.length,n);
 h.title.textContent='CONFIRMADO';c.mpNavigateStatus(h.card,paid,'success',false);h.advance(400);assert.equal(h.jumps.at(-1),84);
});
test('compact card hidden, fullscreen redirect, typing, explicit reopen and user navigation',()=>{
 const h=fixture(),c=h.ctx;h.card.hidden=true;c.mpNavigateStatus(h.card,pending,'awaiting',false);h.advance(1000);assert.equal(h.jumps.length,0);
 h.card.hidden=false;c.mpNavigateStatus(h.card,pending,'redirecting',true);h.advance(1000);assert.equal(h.jumps.length,0);
 h.setEditing(true);c.mpNavigateStatus(h.card,pending,'awaiting',false);h.advance(1000);assert.equal(h.jumps.length,0);
 c.mpNavigateStatus(h.card,pending,'awaiting',true);h.advance(150);assert.equal(h.blur,1);assert.ok(h.jumps.length);
 const n=h.jumps.length;c.mpStopTravel();h.advance(1000);assert.equal(h.jumps.length,n);
});
test('failed request uses independent error card without inventing a payment state',()=>{
 const h=fixture(true),c=h.ctx;c.mpShowSubmitError('Sin conexión. Reintentá.');h.advance(400);
 assert.equal(h.err.hidden,false);assert.equal(h.detail.textContent,'Sin conexión. Reintentá.');assert.equal(h.jumps.at(-1),64);
 assert.ok(page.includes('mpShowSubmitError(err.message||'));
});
