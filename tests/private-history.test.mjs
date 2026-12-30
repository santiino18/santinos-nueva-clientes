import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {register} from 'node:module';
import {privateHistoryUI} from '../private-history.js';
register('./html-loader.mjs',import.meta.url);
const {default:worker}=await import('../worker.js');
const response=await worker.fetch(new Request('https://fixture.invalid/'),{});
const page=await response.text();
const a='a'.repeat(64),b='b'.repeat(64),now=1_800_000_000_000;
const historyKey='santino-reservas-confirmadas-v1',storeKey='santino-reserva-v2',draftKey='santino-mp-draft',genKey='santino-privacidad-generacion-v1';
const row=(lookup,day,start)=>({lookup,day,start,savedAt:now});
const slice=(start,end)=>{const a=page.indexOf(start),b=page.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,start);return page.slice(a,b)};
const setup=slice('const MP_STORE_KEY=','const MP_MAPS_URL=');
const historySource=slice('const MP_HISTORY_KEY=','function mpStoreExpired(s)');
const clearSource=slice('function privateClearVisible(){','function mpResume(){');
const resumeSource=slice('function mpResume(){', 'document.querySelectorAll(\'input[name="pay-method"]\').forEach');
function harness({local=new Map(),session=new Map(),url='https://fixture.invalid/',confirm=true,busy=false}={}){
 const calls=[],map=new Map(),storage=m=>({getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
 const element=id=>({id,open:false,hidden:true,children:[],textContent:'',value:'',dataset:{},style:{},attrs:{},classList:{remove(){},add(){}},
    replaceChildren(...x){this.children=x;this.textContent='';},append(...x){this.children.push(...x);},addEventListener(name,fn){this[name]=fn;},removeAttribute(k){delete this.attrs[k]},querySelectorAll(){return []}});
 const el=id=>{if(!map.has(id))map.set(id,element(id));return map.get(id)};
 const ctx=vm.createContext({Date:{now:()=>now},Number,String,JSON,Set,URL,encodeURIComponent,
   localStorage:storage(local),sessionStorage:storage(session),crypto:{randomUUID:()=>'fixture-generation'},
   mpIsHex64:v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v),mpEl:el,
   mpLookup:'',mpCurrentData:null,mpLastPhase:'',mpLastLookup:'',mpStatusEpoch:0,mpStatusController:null,mpCancelExplicit:false,
   mpPollMode:'mp',mpMailAttempt:0,mpPollStart:0,mpReturnHint:'',retryRequest:null,
   enviando:busy,mpCancelling:false,mpRetrying:false,mpRedirecting:false,
   mpReadStore:()=>ctx.privateStillCurrent()?JSON.parse(local.get(storeKey)||session.get(storeKey)||'null'):null,
   mpReadDraft:()=>session.has(draftKey)?{}:null,
   mpClearStore:()=>{local.delete(storeKey);session.delete(storeKey);calls.push('store-clear')},
   mpStopTimers(){},mpClearCancelNotice(){},mpStopTravel(){},mpUpdateGuard(){},
   mpShow:r=>calls.push(['show',r.lookup]),mpCheck:()=>calls.push('check'),
   mpStoreExpired:()=>false,mpLongDate:x=>x,aHora:String,
   mpCalendarLinks:r=>({google:'https://example.invalid/',apple:'/api/calendar.ics?turno='+r.lookup}),
   mpCashAmount:()=>'$20.000',mpCashContact:()=>'/contact',
   api:async(path,body)=>{calls.push([path,body.lookup]);return {lookup:body.lookup,payment:'local_confirmed',mode:'local',booking:'booked',service:'Fixture',day:'2027-01-05',start:600,code:'TEST'}},
   irA(){},document:{createElement:element,body:{classList:{remove(){}}}},
   window:{confirm:()=>confirm,SantinoAIReset(){},prompt(){}},
   history:{replaceState:(_,__,v)=>calls.push(['replace-url',v])},
   location:{href:url,pathname:'/',origin:'https://fixture.invalid',replace:v=>calls.push(['reload',v])},
   resultadoWhatsapp:el('wa'),previewWhatsapp:el('wa-preview'),linkAbrirWhatsapp:el('wa-link'),mensajeYaGenerado:false
 });
 vm.runInContext(setup+'\n'+historySource+'\n'+clearSource+'\n'+resumeSource,ctx);
 return {ctx,local,session,calls,el};
}
test('integrated Worker renders status navigation, private device history, and valid scripts; no auth route required',()=>{
 assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
 for(const marker of ['santino-repeat-booking-style','santino-status-navigation-style','santino-private-history-style','mp-private-clear'])assert.equal(page.split('id="'+marker+'"').length,2,marker);
 assert.match(page,/Mis reservas en este dispositivo/);
 assert.match(page,/No es una cuenta ni se comparte con otros dispositivos/);
 assert.match(page,/no cancela ni elimina ningún turno o pago/);
 assert.equal(privateHistoryUI(page),page);
 assert.equal(privateHistoryUI('<html/>'),'<html/>');
 assert.doesNotMatch(page,/localStorage\.getItem\('santinos-nombre'\)|localStorage\.setItem\('santinos-nombre'/);
 for(const m of page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim()&&!m[0].startsWith('<script type="application/ld+json"'))new vm.Script(m[1]);
});
test('separate device contexts never mix local capabilities; closed list renders no dates and makes no request',()=>{
 const A=harness({local:new Map([[historyKey,JSON.stringify([row(a,'2027-01-05',600)])]])});
 const B=harness({local:new Map([[historyKey,JSON.stringify([row(b,'2027-01-06',700)])]])});
 for(const H of [A,B]){
  H.ctx.mpHistoryRender();
  assert.equal(H.el('mp-history-summary').textContent,'Abrir mis reservas');
  assert.equal(H.el('mp-history-list').children.length,0);
  assert.deepEqual(H.calls,[]);
  H.el('mp-history-listbox').open=true;H.ctx.mpHistoryRender();
  assert.equal(H.el('mp-history-list').children.length,1);
 }
 assert.equal(A.el('mp-history-list').children[0].children[0].textContent,'2027-01-05 · 600 hs');
 assert.equal(B.el('mp-history-list').children[0].children[0].textContent,'2027-01-06 · 700 hs');
 assert.equal(A.ctx.mpHistoryRead()[0].lookup,a);assert.equal(B.ctx.mpHistoryRead()[0].lookup,b);
 A.el('mp-history-listbox').open=false;A.ctx.mpHistoryRender();assert.equal(A.el('mp-history-list').children.length,0);
 assert.deepEqual(A.calls,[]);assert.deepEqual(B.calls,[]);
});
test('generic revisit archives old single receipt without auto querying; callback, direct link and pending still resume',()=>{
 const H=harness({local:new Map([[storeKey,JSON.stringify({lookup:a,mode:'local',state:'local_confirmed',day:'2027-01-05',start:600,updatedAt:now})]])});
 H.ctx.mpResume();assert.equal(H.ctx.mpHistoryRead()[0].lookup,a);assert.equal(H.local.has(storeKey),true);assert.deepEqual(H.calls,[]);
 for(const state of ['checkout','processing','local_pending','verifying']){
  const P=harness({local:new Map([[storeKey,JSON.stringify({lookup:a,mode:'live',state,updatedAt:now})]])});
  P.ctx.mpResume();assert.deepEqual(P.calls,[['show',a],'check']);
 }
 for(const key of ['turno','payment']){
  const P=harness({url:'https://fixture.invalid/?'+key+'='+b});
  P.ctx.mpResume();assert.deepEqual(P.calls,[['replace-url','https://fixture.invalid/'],['show',b],'check']);
 }
});
test('clear only approved local keys, preserves unrelated settings, and never calls booking/cancellation API',()=>{
 const local=new Map([[historyKey,JSON.stringify([row(a,'2027-01-05',600)])],[storeKey,JSON.stringify({lookup:a,state:'local_confirmed'})],['santinos-nombre','Fixture ALFA'],['santinos-guia-reserva-v1','seen'],['unrelated','keep']]);
 const session=new Map([[draftKey,'sensitive synthetic draft'],[storeKey,'fixture']]);
 const H=harness({local,session}),stale=harness({local,session:new Map([[storeKey,'fixture']])});
 H.ctx.privateClearDevice();
 assert.equal(local.has(historyKey),false);assert.equal(local.has(storeKey),false);assert.equal(local.has('santinos-nombre'),false);
 assert.equal(session.has(draftKey),false);assert.equal(session.has(storeKey),false);
 assert.equal(local.get('unrelated'),'keep');assert.equal(local.get('santinos-guia-reserva-v1'),'seen');assert.equal(local.get(genKey),'fixture-generation');
 assert.deepEqual(H.calls,[['replace-url','/'],['reload','/']]);
 assert.equal(stale.ctx.privateStillCurrent(),false);assert.equal(stale.ctx.mpHistoryRead().length,0);
 assert.equal(stale.ctx.mpHistoryRemember({lookup:a,payment:'local_confirmed',mode:'local',booking:'booked'}),false);
 assert.equal(local.has(historyKey),false);
 stale.ctx.privateCheckGeneration();assert.deepEqual(stale.calls,[['replace-url','/'],['reload','/']]);
});
test('clear declined or busy does not delete stored receipts',()=>{
 for(const options of [{confirm:false},{busy:true}]){
  const H=harness({...options,local:new Map([[historyKey,JSON.stringify([row(a,'2027-01-05',600)])]])});
  H.ctx.privateClearDevice();assert.equal(H.local.has(historyKey),true);assert.deepEqual(H.calls,[]);
 }
});
test('stale profile generation clears older tab session on bootstrap, never local unrelated data',()=>{
 const local=new Map([[genKey,'new-generation'],['unrelated','keep']]);
 const session=new Map([['santino-privacidad-generacion-tab-v1','old-generation'],[storeKey,'old token'],[draftKey,'old contact'],['unrelated','keep']]);
 harness({local,session});
 assert.equal(session.has(storeKey),false);assert.equal(session.has(draftKey),false);assert.equal(session.get('unrelated'),'keep');assert.equal(local.get('unrelated'),'keep');
});

test('empty state has one direct CTA, no irrelevant history disclosure, and no mutation',()=>{
 const H=harness();H.ctx.mpHistoryRender();
 assert.equal(H.el('mp-history-new').textContent,'Reservar turno');
 assert.equal(H.el('mp-history-new').hidden,false);
 assert.equal(H.el('mp-history-empty').hidden,false);
 assert.match(H.el('mp-history-empty').textContent,/Todavía no tenés reservas guardadas/);
 assert.equal(H.el('mp-history-listbox').hidden,true);
 assert.equal(H.el('mp-private-actions').hidden,true);
 assert.deepEqual(H.calls,[]);assert.equal(H.local.size,0);
 H.ctx.mpHistoryRemember({lookup:a,payment:'local_confirmed',mode:'local',booking:'booked',day:'2027-01-05',start:600});
 H.ctx.mpHistoryRender();
 assert.equal(H.el('mp-history-new').textContent,'Hacer otra reserva');
 assert.equal(H.el('mp-history-empty').hidden,true);
 assert.equal(H.el('mp-history-listbox').hidden,false);
 assert.equal(H.el('mp-private-actions').hidden,false);
 assert.deepEqual(H.calls,[]);
});
test('pending payment and private draft remain visible to the correct owner without booking again',()=>{
 const P=harness({local:new Map([[storeKey,JSON.stringify({lookup:a,state:'checkout',mode:'live'})]])});
 P.ctx.mpHistoryRender();
 assert.equal(P.el('mp-history-new').hidden,true);
 assert.match(P.el('mp-history-empty').textContent,/reserva en proceso/);
 assert.equal(P.el('mp-private-actions').hidden,false);assert.deepEqual(P.calls,[]);
 const D=harness({session:new Map([[draftKey,'fixture']])});D.ctx.mpHistoryRender();
 assert.equal(D.el('mp-private-actions').hidden,false);
 assert.equal(D.el('mp-history-new').textContent,'Reservar turno');
});
