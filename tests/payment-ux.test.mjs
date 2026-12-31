import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {register} from 'node:module';
import {fastPaymentUX} from '../payment-ux.js';
register('./html-loader.mjs',import.meta.url);
const {default:worker}=await import('../worker.js');
const original=readFileSync(new URL('../clientes-horarios.html',import.meta.url),'utf8');
const html=fastPaymentUX(original);
const lookup='a'.repeat(64),checkout='https://www.mercadopago.com.ar/checkout/demo';
function mocked(){
 const elements=new Map(),timers=[];
 let stored=null,requests=[],reply=null;
 const el=id=>{if(!elements.has(id)){const classes=new Set();elements.set(id,{hidden:true,dataset:{},textContent:'',href:'',offsetWidth:0,classList:{add:(...a)=>a.forEach(x=>classes.add(x)),remove:(...a)=>a.forEach(x=>classes.delete(x))},setAttribute(){},removeAttribute(){},scrollIntoView(){}})}return elements.get(id)};
 const write=(r)=>stored=r;
 const ctx=vm.createContext({
  mpCurrentData:null,mpLookup:'',mpLastPhase:'',mpLastLookup:'',mpPollMode:'mp',mpReturnHint:'',mpPollStart:0,mpCancelling:false,mpRevealTimer:null,mpPollTimer:null,mpPolling:0,
  MP_WA_PHONE:'5493416806705',movimiento:{matches:false},mpEl:el,mpIsHex64:v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v),mpReadStore:()=>stored,mpWriteStore:write,
  mpSafeLink:v=>v===checkout?v:null,mpRenderTicket(){},mpReasonText:d=>d||'rechazado',mpCalendarLinks:()=>null,mpUpdateGuard(){},mpScheduleEmailCheck(){},mpClearStore(){stored=null},mpStopTimers(){},
  setTimeout:(fn,ms)=>{const t={fn,ms};timers.push(t);return t},clearTimeout(){},Date,String,encodeURIComponent,AbortController,document:{hidden:false},datosAgenda:false,
  api:async(path,body,signal)=>{requests.push({path,body,signal});return reply}
 });
 const source=html.slice(html.indexOf('function mpShow(r,scroll'),html.indexOf('      async function mpCancel('));
 const pollSource=html.slice(html.indexOf('function mpNextDelay('),html.indexOf('      function mpScheduleEmailCheck('));
 vm.runInContext(source+'\n'+pollSource,ctx);
 return {ctx,el,timers,requests,setReply:r=>reply=r,stored:()=>stored};
}

test('checkout renders honest status and usable controls immediately, no six second gate',()=>{
 const {ctx,el,timers}=mocked();
 ctx.mpShow({payment:'checkout',mode:'live',booking:'pending',lookup,checkout,has_activity:false});
 assert.equal(el('mp-result').dataset.phase,'awaiting');
 assert.equal(el('mp-title').textContent,'Pago sin completar');
 assert.equal(el('mp-open').hidden,false);
 assert.equal(el('mp-cancel-btn').hidden,false);
 assert.equal(timers.length,0);
 assert.ok(el('mp-mail-pill').hidden);
});

test('success or pending browser hints cannot claim approval/rejection or offer duplicate payment',()=>{
 for(const hint of ['success','pending','failure','']){
  const {ctx,el}=mocked();ctx.mpReturnHint=hint;
  ctx.mpShow({payment:'verifying',mode:'mp',lookup});
  assert.equal(el('mp-result').dataset.phase,'awaiting');
  assert.equal(el('mp-title').textContent,'Consultando tu pago');
  assert.ok(el('mp-open').hidden);
  ctx.mpShow({payment:'checkout',mode:'live',booking:'pending',lookup,checkout,has_activity:hint==='success'});
  assert.equal(el('mp-result').dataset.phase,'awaiting');
  assert.equal(el('mp-open').hidden,['success','pending'].includes(hint));
  ctx.mpShow({payment:'processing',mode:'live',booking:'pending',lookup});
  assert.equal(el('mp-title').textContent,'Pago en procesamiento');
  assert.ok(el('mp-open').hidden);
 }
});

test('server-confirmed approved, rejected, cancelled and review states appear immediately',()=>{
 for(const [payment,booking,phase] of [['paid','booked','success'],['failed','pending','rejected'],['cancelled','cancelled','cancelled'],['expired','expired','expired'],['paid','expired','review']]){
  const {ctx,el}=mocked();
  ctx.mpShow({payment,booking,mode:'live',lookup});
  assert.equal(el('mp-result').dataset.phase,phase);
 }
 const {ctx,el}=mocked();
 ctx.mpShow({payment:'checkout',booking:'pending',attempt_rejected:true,mode:'live',lookup,checkout});
 assert.equal(el('mp-result').dataset.phase,'rejected');
 assert.ok(!el('mp-retry-btn').hidden);
});

test('first status request immediate, server verification result applied without another animation delay',async()=>{
 const {ctx,el,requests,setReply,timers}=mocked();
 ctx.mpLookup=lookup;
 setReply({payment:'paid',booking:'booked',mode:'live',lookup});
 await ctx.mpCheck(false,true);
 assert.equal(requests.length,1);
 assert.equal(requests[0].path,'/api/mp/status');
 assert.equal(requests[0].body.lookup,lookup);
 assert.equal(el('mp-result').dataset.phase,'success');
 assert.equal(ctx.mpPolling,0);
 assert.equal(timers.length,1);assert.equal(timers[0].ms,8000);
 assert.equal(ctx.mpNextDelay(0),1500);
 assert.equal(ctx.mpNextDelay(16000),2500);
});

test('actual Worker serves fast style, mobile resume and read-only status logic preserving WhatsApp and reviews',async()=>{
 assert.notEqual(html,original);
 assert.equal(fastPaymentUX(html),html);
 assert.equal(fastPaymentUX('<html/>'),'<html/>');
 assert.ok(html.includes('window.addEventListener("pageshow"'));
 assert.ok(html.includes('window.addEventListener("focus",mpRefreshOnReturn)'));
 assert.ok(!html.includes('>=6000'));
 assert.ok(html.includes('mpScheduleNextPoll(e.status===429?15000:3000)'));
 assert.ok(html.includes('signal});'));
 for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim()&&!m[0].startsWith('<script type="application/ld+json"'))new vm.Script(m[1]);
 const res=await worker.fetch(new Request('https://example.invalid/'),{});
 const page=await res.text();assert.equal(res.status,200);
 for(const marker of ['id="santino-fast-payment-style"','Pago sin completar','mpFastEnter .24s','DETALLES DE MI RESERVA','id="opiniones"','/api/mp/cancel','/api/mp/start'])assert.ok(page.includes(marker),marker);
});

test('checkout instructions show eight minutes, not twenty',()=>{
 const page=fastPaymentUX(html);
 assert(page.includes("Tenés 8 minutos para completar el pago en Mercado Pago."));
 assert(!page.includes("Tenés 20 minutos para completar el pago en Mercado Pago."));
});
