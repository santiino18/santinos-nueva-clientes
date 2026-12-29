import assert from 'node:assert/strict';
import vm from 'node:vm';
import {test} from 'node:test';
import {register} from 'node:module';
import {readFileSync} from 'node:fs';
import {fastPaymentUX} from '../payment-ux.js';
import {reduceClientLoad} from '../client-load.js';
import {readableUI} from '../readable-ui.js';
import {paymentRedirectUI} from '../payment-redirect.js';
register('./html-loader.mjs',import.meta.url);
const {default:worker}=await import('../worker.js');
const source=readFileSync(new URL('../clientes-horarios.html',import.meta.url),'utf8');
const old=readableUI(reduceClientLoad(fastPaymentUX(source)));
const html=paymentRedirectUI(old);
const lookup='a'.repeat(64),checkout='https://www.mercadopago.com.ar/checkout/demo';
const r={payment:'checkout',lookup,checkout,booking:'pending',mode:'live',customer:'Demo',service:'Taper Fade',barber:'Barbero demo',day:'2027-01-05',start:1050,min:40};
function harness(){
 const elements=new Map(),timers=[],navigations=[],listeners=[];
 let stored=null;
 const el=id=>{if(!elements.has(id)){const classes=new Set();elements.set(id,{hidden:true,dataset:{},textContent:'',href:'',offsetWidth:0,classList:{add:(...a)=>a.forEach(x=>classes.add(x)),remove:(...a)=>a.forEach(x=>classes.delete(x))},setAttribute(){},removeAttribute(){},scrollIntoView(){}})}return elements.get(id)};
 const ctx=vm.createContext({
  mpCurrentData:null,mpLookup:'',mpLastPhase:'',mpLastLookup:'',mpPollMode:'mp',mpReturnHint:'',mpPollStart:0,mpCancelling:false,mpRevealTimer:null,mpPollTimer:null,mpPolling:0,
  MP_WA_PHONE:'5493416806705',movimiento:{matches:false},mpEl:el,mpIsHex64:v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v),mpReadStore:()=>stored,mpWriteStore:r=>{stored=r},
  mpSafeLink:v=>v===checkout?v:null,mpRenderTicket(){el('mp-detail').hidden=false},mpReasonText:d=>d||'rechazado',mpCalendarLinks:()=>null,mpUpdateGuard(){},mpScheduleEmailCheck(){},mpClearStore(){stored=null},mpStopTimers(){},
  setTimeout:(fn,ms)=>{const t={fn,ms,cancelled:false};timers.push(t);return t},clearTimeout:t=>{if(t)t.cancelled=true},Date,String,encodeURIComponent,AbortController,
  window:{addEventListener:(name,fn)=>listeners.push([name,fn])},document:{hidden:false,addEventListener:(name,fn)=>listeners.push([name,fn])},datosAgenda:false,
  location:{assign:url=>navigations.push(url)},api:async()=>({payment:'paid',booking:'booked',mode:'live',lookup})
 });
 const code=html.slice(html.indexOf('function mpShow(r,scroll'),html.indexOf('      async function mpCancel('));
 const poll=html.slice(html.indexOf('function mpNextDelay('),html.indexOf('      function mpScheduleEmailCheck('));
 vm.runInContext(code+'\n'+poll,ctx);
 return {ctx,el,timers,navigations,listeners,stored:()=>stored};
}
test('brand transition is rendered immediately; waits exactly three seconds then navigates exactly once',()=>{
 const {ctx,el,timers,navigations,stored}=harness();
 assert.equal(ctx.mpBeginRedirect({...r},checkout),true);
 assert.equal(el('mp-result').dataset.phase,'redirecting');
 assert.equal(el('mp-title').textContent,'Te llevamos a Mercado Pago');
 assert.equal(el('mp-detail').hidden,true);
 assert.equal(el('mp-open').hidden,true);
 assert.equal(el('mp-cancel-btn').hidden,true);
 assert.equal(stored().state,'checkout');
 assert.equal(navigations.length,0);
 assert.equal(ctx.mpBeginRedirect({...r},checkout),false);
 assert.equal(timers.length,1);assert.equal(timers[0].ms,3000);
 timers[0].fn();assert.deepEqual(navigations,[checkout]);
});
test('return from app returns to real verification with no added delay or false failure',async()=>{
 const {ctx,el,timers,navigations,listeners}=harness();
 ctx.mpBeginRedirect({...r},checkout);timers[0].fn();
 assert.equal(navigations.length,1);
 listeners.find(([name])=>name==='pagehide')[1]();
 ctx.mpFinishRedirect();
 assert.equal(el('mp-result').dataset.phase,'awaiting');
 assert.equal(el('mp-title').textContent,'Consultando tu pago');
 await ctx.mpCheck(false,true);
 assert.equal(el('mp-result').dataset.phase,'success');
 assert.equal(el('mp-title').textContent,'¡TU TURNO ESTÁ CONFIRMADO!');
 assert.equal(navigations.length,1);
});
test('when opener is blocked the transition offers a manual link rather than false rejection',()=>{
 const {ctx,el,timers}=harness();
 assert.equal(ctx.mpBeginRedirect({...r},'https://invalid.example/'),false);
 ctx.mpBeginRedirect({...r},checkout);
 timers[0].fn();assert.equal(timers[1].ms,5000);timers[1].fn();
 assert.equal(el('mp-title').textContent,'Te llevamos a Mercado Pago');
 assert.equal(el('mp-open').hidden,false);
 assert.equal(el('mp-open').href,checkout);
});
test('initial, retry and continue links use the transition; return and statuses retain logic',async()=>{
 assert.notEqual(old,html);
 assert.equal(paymentRedirectUI(html),html);
 assert.equal(paymentRedirectUI('<html/>'),'<html/>');
 assert.equal(html.match(/location\.assign\(/g).length,1);
 assert.ok(html.includes('if(link){retryRequest=null;mpBeginRedirect(r,link);return}'));
 assert.ok(html.includes('if(nextLink){mpBeginRedirect(r,nextLink);return}'));
 assert.ok(html.includes('mpEl("mp-open").addEventListener("click"'));
 assert.ok(html.includes('window.addEventListener("pageshow",e=>{if(e.persisted){mpFinishRedirect();mpRefreshOnReturn()}})'));
 assert.ok(html.includes('overflow-wrap:normal;white-space:normal'));
 const res=await worker.fetch(new Request('https://example.invalid/'),{});
 const page=await res.text();
 assert.equal(res.status,200);
 for(const marker of ['santino-redirect-style','mp-redirect-logo','Te llevamos a Mercado Pago','mpRedirectProgress 3s','santino-readable-ui','Pago sin completar','DETALLES DE MI RESERVA','id="opiniones"','/api/mp/status'])assert.ok(page.includes(marker),marker);
 for(const m of page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim()&&!m[0].startsWith('<script type="application/ld+json"'))new vm.Script(m[1]);
});
