import assert from 'node:assert/strict';
import vm from 'node:vm';
import {test} from 'node:test';
import {register} from 'node:module';
import {repeatBookingUI} from '../repeat-booking.js';
register('./html-loader.mjs',import.meta.url);
const {default:worker}=await import('../worker.js');
const page=await (await worker.fetch(new Request('https://client.example/'),{})).text();
const lookup='a'.repeat(64),second='b'.repeat(64);
const paid={lookup,payment:'paid',booking:'booked',mode:'live',day:'2027-01-05',start:660,customer:'Synthetic',email:'repeat@example.invalid',phone:'000',code:'DEMO-1',service:'Demo'};
const local={...paid,lookup:second,payment:'local_confirmed',mode:'local',start:700};
const firstSource=page.slice(page.indexOf('      const MP_HISTORY_KEY='),page.indexOf('      function mpStoreExpired(s)'));
const resetSource=page.slice(page.indexOf('      function mpResetToBook()'),page.indexOf('      function mpResume()'));
function harness(){
 const map=new Map(),store=new Map(),session=new Map(),calls=[],errors=[],timers=[];
 let now=1_800_000_000_000,current=null,reply=paid,clearCount=0,stopCount=0,checks=0,refresh=0;
 function storage(m){return{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
 function element(id){
  const classes=new Set(['is-visible','is-active']);
  return {id,hidden:true,textContent:'',children:[],dataset:{waMessage:'old'},style:{},attrs:{},classList:{remove:(...args)=>args.forEach(c=>classes.delete(c)),add:(...args)=>args.forEach(c=>classes.add(c)),contains:c=>classes.has(c)},replaceChildren(...c){this.children=c;this.textContent=''},append(...c){this.children.push(...c)},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},addEventListener(){},querySelectorAll(){return [el('slot')]}}
 }
 function el(id){if(!map.has(id))map.set(id,element(id));return map.get(id)}
 const ctx=vm.createContext({privateStillCurrent:()=>true,Date:{now:()=>now},Number,String,JSON,Set,localStorage:storage(store),sessionStorage:storage(session),mpIsHex64:v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v),mpEl:el,mpReadStore:()=>current,mpClearStore(){current=null;clearCount++},mpStopTimers(){stopCount++},mpClearCancelNotice(){},mpCheck(){checks++},mpLookup:lookup,mpCurrentData:paid,mpLastPhase:'success',mpLastLookup:lookup,mpMailAttempt:0,mpPollStart:0,mpReturnHint:'',mpStatusEpoch:2,mpStatusController:{abort(){calls.push('abort')}},mpPollMode:'mp',
  mpReadDraft(){return null},mpCalendarLinks:r=>({google:'https://calendar.google.com/example',apple:'/api/calendar.ics?turno='+r.lookup}),mpUpdateGuard(){},mpLongDate:d=>d,aHora:n=>String(n),api:async(path,body)=>{calls.push({path,body});return reply},document:{createElement:element,getElementById:el},irA(){},mostrarError:x=>errors.push(x),
  enviando:false,mpCancelling:false,mpRedirecting:false,mpRetrying:false,retryRequest:{id:'old'},horaSeleccionada:'11:00',consulta:0,llaveHoras:'old',horasRemotas:['11:00'],MP_DRAFT_KEY:'draft',mensajeYaGenerado:true,resultadoWhatsapp:el('wa-result'),previewWhatsapp:el('wa-preview'),linkAbrirWhatsapp:el('wa-link'),mensajeError:el('error'),avisoCambio:el('warning'),contenedorHoras:el('slots'),actualizarBarraInferior(){},datosAgenda:true,renderizarGrillaHoras(){refresh++},parsearISO:x=>x,campoDia:{value:paid.day},setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.at(-1)},clearTimeout(){},mpMailTimer:null,mpPolling:0,mpShow:r=>calls.push({show:r.lookup})});
 vm.runInContext(firstSource+'\n'+resetSource,ctx);
 return {ctx,el,store,session,calls,errors,timers,setCurrent:s=>{current=s},setReply:r=>{reply=r},current:()=>current,now:x=>{now=x},get clearCount(){return clearCount},get stopCount(){return stopCount},get checks(){return checks},get refresh(){return refresh}};
}

test('composed response contains one history/repeat UI and all scripts compile',()=>{
 for(const marker of ['id="santino-repeat-booking-style"','id="mp-history"','id="mp-history-new"','id="mp-compact-new"','function mpHistoryRemember(','function mpFreshSelection('])
  assert.equal(page.split(marker).length,2,marker);
 assert.equal(repeatBookingUI(page),page);
 assert.equal(repeatBookingUI('<html/>'),'<html/>');
 for(const m of page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim()&&!m[0].startsWith('<script type="application/ld+json"'))new vm.Script(m[1]);
});

test('archive only real confirmed states, retains two distinct lookups, minimal data and bounded history',()=>{
 const h=harness(),c=h.ctx;
 for(const r of [{...paid,mode:'test'},{...paid,payment:'test_paid'},{...paid,booking:'pending'},{...paid,payment:'processing'},{...local,payment:'local_pending',booking:'pending'}])
  assert.equal(c.mpHistoryRemember(r),false);
 assert.equal(c.mpHistoryRead().length,0);
 assert.equal(c.mpHistoryRemember(paid),true);
 assert.equal(c.mpHistoryRemember(local),true);
 assert.equal(c.mpHistoryRemember(paid),false);
 const saved=JSON.parse(h.store.get('santino-reservas-confirmadas-v1'));
 assert.deepEqual(new Set(saved.map(i=>i.lookup)),new Set([lookup,second]));
 for(const row of saved)assert.deepEqual(Object.keys(row).sort(),['day','lookup','savedAt','start']);
 assert.doesNotMatch(JSON.stringify(saved),/repeat@example|Synthetic|phone/);
 for(let i=1;i<=22;i++)c.mpHistoryRemember({...paid,lookup:i.toString(16).padStart(64,'0')});
 assert.equal(c.mpHistoryRead().length,12);
 h.now(1_800_000_000_000+91*86400000);assert.equal(c.mpHistoryRead().length,0);
});

test('history lookup fetches read-only status without overwriting an unrelated pending or cancelled booking',async()=>{
 const h=harness(),c=h.ctx;
 h.setCurrent({lookup:second,mode:'local',state:'local_pending'});c.mpLookup=second;
 c.mpHistoryRemember(paid);h.setReply(paid);
 await c.mpHistoryOpen(lookup);
 assert.deepEqual(h.calls.map(x=>x.path),['/api/booking']);
 assert.equal(h.calls[0].body.lookup,lookup);
 assert.equal(h.current().lookup,second);assert.equal(c.mpLookup,second);
 assert.equal(h.el('mp-history-detail').hidden,false);
 assert.equal(h.clearCount,0);
});

test('fresh booking from confirmation retains receipt and customer fields, clears stale selection and draft with no create/cancel',()=>{
 const h=harness(),c=h.ctx;
 h.setCurrent({lookup,mode:'live',state:'paid'});h.session.set('draft','old private draft');
 c.mpResetToBook();
 assert.equal(h.clearCount,1);assert.equal(h.stopCount,1);assert.equal(h.refresh,1);
 assert.equal(h.current(),null);assert.equal(c.mpLookup,'');assert.equal(c.horaSeleccionada,'');
 assert.equal(c.retryRequest,null);assert.equal(h.session.has('draft'),false);
 assert.equal(c.mpHistoryRead().length,1);assert.equal(c.mpHistoryRead()[0].lookup,lookup);
 assert.deepEqual(h.calls,['abort']);assert.equal(c.mpStatusEpoch,3);
});
test('all unresolved states block reset/new booking without clearing active lookup, and terminal states allow it',()=>{
 for(const state of ['checkout','processing','creating','local_pending','verifying']){
  const h=harness(),c=h.ctx;h.setCurrent({lookup:second,mode:state==='local_pending'?'local':'mp',state});
  c.mpResetToBook();assert.equal(h.clearCount,0,state);assert.equal(h.current().lookup,second,state);
  assert.equal(h.checks,1,state);assert.equal(h.errors.length,1,state);
 }
 for(const state of ['paid','local_confirmed','expired','cancelled','test_paid']){
  const h=harness();h.setCurrent({lookup,state,mode:'mp'});
  h.ctx.mpResetToBook();assert.equal(h.clearCount,1,state);
 }
 // Both online and local methods use the same active guard; only an exact
 // idempotent retry of the same request retains the existing retry path.
 assert.ok(page.includes('if(mpPendingStore(existingStore)&&!(retryRequest&&retryRequest.signature===attemptSignature&&existingStore.lookup===mpLookup))'));
 assert.ok(page.includes('if(stored&&(!mpStoreExpired(stored)||mpPendingStore(stored)))'));
 assert.ok(page.includes('payment:localStatus,booking,mode:"local",amount:r.price??r.amount'));
});
test('stale email-status reply is discarded after resetting to a new reservation',async()=>{
 const h=harness(),c=h.ctx;
 const source=page.slice(page.indexOf('      function mpScheduleEmailCheck('),page.indexOf('      function mpRenderTicket('));
 vm.runInContext(source,c);
 let resolve;c.api=()=>new Promise(r=>resolve=r);
 c.mpScheduleEmailCheck({...paid,email_sent:false,has_email:true});
 const pending=h.timers[0].fn();
 c.mpLookup=second;c.mpStatusEpoch++;
 resolve({...paid,email_sent:true});await pending;
 assert.deepEqual(h.calls,[]);
});


test('cash receipt uses server amount and code; access contains neither lookup token nor personal details',async()=>{
 const h=harness(),c=h.ctx;
 c.MP_WA_PHONE='5493416806705';
 const cashSource=page.slice(page.indexOf('      function mpCashAmount('),page.indexOf('      function mpRenderTicket('));
 vm.runInContext(cashSource,c);
 const r={...local,price:23000,amount:0,email_sent:false,has_email:true};
 assert.equal(c.mpCashAmount(r),'$23.000');
 assert.equal(c.mpCashAmount({...r,price:undefined,amount:20000}),'$20.000');
 assert.equal(c.mpCashAmount({...r,price:null,amount:undefined}),'Consultá por WhatsApp');
 const href=decodeURIComponent(c.mpCashContact(r));
 assert.match(href,/https:\/\/wa.me\/5493416806705.*modificar mi reserva DEMO-1/);
 assert.doesNotMatch(href,/Synthetic|repeat@example.invalid|a{64}|b{64}/);
 h.setReply(r);await c.mpHistoryOpen(second);
 const content=h.el('mp-history-detail').children;
 assert.ok(content.some(el=>el.textContent==='Efectivo en el local · Importe a pagar: $23.000'));
 assert.ok(content.some(el=>el.href&&decodeURIComponent(el.href)===href));
 assert.ok(page.includes('mpScheduleEmailCheck(localReceipt)'));
 assert.ok(page.includes('mailEl.hidden=!(confirmed&&r.email_sent===true)'));
 assert.ok(!page.includes('esperando confirmación por WhatsApp'));
 assert.ok(!page.includes('confirmalo por WhatsApp'));
});
