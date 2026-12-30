// Runs the actual composed Worker response in local Chromium, with every
// network request intercepted and an isolated in-memory Agenda fixture.
// Never calls production, Mercado Pago, WhatsApp or email.
import assert from 'node:assert/strict';
import {register,createRequire} from 'node:module';
register('./html-loader.mjs',import.meta.url);
const {default:worker}=await import('../worker.js');
const {chromium}=createRequire(import.meta.url)('playwright');
const origin='https://second-booking.invalid';
const first='a'.repeat(64),second='b'.repeat(64);
const today='2026-12-29',day='2027-01-05';
const team={barbers:[{id:'sample',name:'Barbero demo',days:'2,3,4,5,6',opening:660,closing:1200,sat_opening:690,saturday:1290,service_ids:'corte,taper,mullet,barba,combo,mechas,crop,buzz'}],today,maxDate:'2027-02-01',payments:{enabled:true,mode:'live'},email:{enabled:false}};
const fixtures={
 first:{mode:'live',lookup:first,reference:'synthetic-first',code:'DEMO-1',service:'Corte clásico',barber:'Barbero demo',day,start:660,min:40,price:20000,amount:20000,customer:'Prueba',has_email:true,email_sent:true},
 second:{mode:'local',lookup:second,reference:'synthetic-second',code:'DEMO-2',service:'Corte clásico',barber:'Barbero demo',day,start:700,min:40,price:20000,amount:20000,customer:'Prueba',has_email:true,email_sent:true}
};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
try{
 for(const immediateCash of [false,true])for(const screen of [
  {name:'iPhone 390',viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Version/18.2 Mobile/15E148 Safari/604.1'},
  {name:'Android 320',viewport:{width:320,height:650},isMobile:true,hasTouch:true}
 ]){
  const {name,...opts}=screen;
  if(process.env.PRIVATE_CLEAR_ONLY&&(!immediateCash||!name.startsWith('iPhone')))continue;
  const ctx=await browser.newContext({...opts,reducedMotion:'reduce'});
  const page=await ctx.newPage();
  await page.addInitScript(()=>{localStorage.setItem('santinos-guia-reserva-v1','seen');localStorage.setItem('santinos-nombre','PREVIOUS PERSON TEST')});
  const posts=[],errors=[],mutations=[];let confirmed1=false,confirmed2=false;
  const view=(lookup)=>{
   if(lookup===first)return {...fixtures.first,payment:confirmed1?'paid':'processing',booking:confirmed1?'booked':'pending',email_sent:confirmed1};
   if(lookup===second)return {...fixtures.second,payment:confirmed2?'local_confirmed':'local_pending',booking:confirmed2?'booked':'pending',email_sent:confirmed2};
   return null;
  };
  const env={AGENDA:{idFromName:x=>x,get:()=>({fetch:async req=>{
   const u=new URL(req.url);
   if(u.pathname==='/api/public')return Response.json(team);
   if(u.pathname==='/api/slots')return Response.json({slots:[660,700,740]});
   if(req.method!=='POST')return Response.json({error:'Synthetic unavailable'},{status:404});
   const b=await req.json();posts.push({path:u.pathname,body:b});
   if(u.pathname==='/api/mp/start'){mutations.push({type:'mp',...b});return Response.json(view(first))}
   if(u.pathname==='/api/request'){mutations.push({type:'local',...b});if(immediateCash){confirmed2=true;return Response.json({...view(second),status:'booked',email_sent:false,email_state:'queued'})}return Response.json({...fixtures.second,status:'pending',email_sent:false})}
   if(['/api/mp/status','/api/booking'].includes(u.pathname))return view(b.lookup)?Response.json(view(b.lookup)):Response.json({error:'Not found'},{status:404});
   if(u.pathname==='/api/mp/cancel'){mutations.push({type:'cancel',...b});return Response.json({error:'Unexpected cancellation'},{status:400})}
   return Response.json({error:'Unexpected POST'},{status:400});
  }})},REVIEWS:{idFromName:x=>x,get:()=>({fetch:async()=>Response.json({reviews:[]})})}};
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.origin!==origin)return route.abort();
   const body=req.postData()||undefined,headers=new Headers(req.headers());
   if(req.method()==='POST'){headers.set('origin',origin);headers.set('content-type','application/json')}
   const response=await worker.fetch(new Request(req.url(),{method:req.method(),headers,body}),env);
   return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
  });
  if(page.routeWebSocket)await page.routeWebSocket('**/*',ws=>ws.close());
  await page.goto(origin+'/');
  assert.ok(await page.locator('#santino-repeat-booking-style').count());
  assert.ok(await page.locator('#santino-private-history-style').count());
  assert.equal(await page.locator('#mp-history-listbox').evaluate(e=>e.open),false);
  assert.equal(await page.locator('#mp-history-list button').count(),0);
  assert.equal(await page.locator('#campo-nombre').inputValue(),'');
  const atBanner=()=>page.waitForFunction(()=>{const card=document.querySelector('#mp-result'),r=card.getBoundingClientRect(),top=window.visualViewport?.offsetTop||0;return !card.hidden&&Math.abs(r.top-top-20)<=8},{timeout:6000});
  await page.waitForFunction(()=>document.querySelector('#campo-barbero option[value="sample"]'));
  await page.evaluate(()=>{const b=document.getElementById('campo-barbero');b.value='sample';b.dispatchEvent(new Event('change',{bubbles:true}));const d=document.getElementById('campo-dia');d.value='2027-01-05';d.dispatchEvent(new Event('change',{bubbles:true}))});
  await page.locator('.slot-btn').first().waitFor();
  await page.locator('.slot-btn').nth(0).click();
  await page.locator('#campo-nombre').fill('Prueba');
  await page.locator('#campo-telefono').fill('3411234567');
  await page.locator('#mp-email').fill('repeat@example.invalid');
  await page.locator('input[name="pay-method"][value="mp"]').check();
  const submit=()=>page.evaluate(()=>document.querySelector('#form-reserva').requestSubmit());
  await submit();
  await page.waitForFunction(()=>document.querySelector('#mp-title').textContent==='Pago en procesamiento');
  assert.equal(mutations.length,1);
  assert.equal(await page.locator('#mp-new-btn').isVisible(),false);
  await page.locator('.slot-btn').first().waitFor();
  await page.locator('.slot-btn').nth(1).click();
  await page.locator('input[name="pay-method"][value="local"]').check();
  await submit();await page.waitForTimeout(150);
  assert.equal(mutations.length,1,'pending MP must also block local submit');
  confirmed1=true;
  await page.waitForFunction(()=>document.querySelector('#mp-title').textContent.includes('CONFIRMADO'),{timeout:10000});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('santino-reservas-confirmadas-v1')||'[]').length===1);
  assert.equal(await page.locator('.slot-btn.is-active').count(),0);
  await page.locator('#mp-new-btn').click();
  await page.waitForFunction(()=>!localStorage.getItem('santino-reserva-v2'));
  assert.equal(mutations.length,1,'new button is not a create/cancel');
  assert.equal(await page.locator('#mp-email').inputValue(),'repeat@example.invalid');
  await page.locator('.slot-btn').nth(1).waitFor();await page.locator('.slot-btn').nth(1).click();
  await page.locator('input[name="pay-method"][value="local"]').check();await submit();
  if(immediateCash){
   await page.waitForFunction(()=>document.querySelector('#mp-message').textContent.includes('Pagá en efectivo'));
   assert.equal(await page.locator('#mp-mail-pill').isVisible(),false);
   assert.ok((await page.locator('#mp-message').textContent()).includes('Pagá en efectivo'));
   assert.ok((await page.locator('#mp-detail').textContent()).includes('Importe a pagar'));
   assert.ok((await page.locator('#mp-detail').textContent()).includes('$20.000'));
   assert.ok(await page.locator('#mp-wa-btn').isVisible());
   assert.match(decodeURIComponent(await page.locator('#mp-wa-btn').getAttribute('href')),/wa.me\/5493416806705.*modificar mi reserva DEMO-2/);
   assert.equal(await page.locator('#resultado-whatsapp').isVisible(),false);
   await atBanner();
   assert.equal(await page.locator('#mp-history-listbox').evaluate(e=>e.open),false);
   assert.equal(await page.locator('#mp-history-list button').count(),0);
   await page.locator('#mp-history-summary').click();
   await page.locator('#mp-history-list button').first().click();
   await page.waitForFunction(()=>document.querySelector('#mp-history-detail').textContent.includes('DEMO-2'));
   assert.ok((await page.locator('#mp-history-detail').textContent()).includes('Efectivo en el local · Importe a pagar: $20.000'));
   assert.equal(mutations.length,2);
   await page.locator('#mp-history-summary').click();
   await page.waitForFunction(()=>document.querySelector('#mp-history-detail').hidden&&document.querySelector('#mp-history-detail').textContent===''&&document.querySelector('#mp-history-list').children.length===0);
   await page.locator('#mp-mail-pill').waitFor({timeout:10000});
   assert.ok(posts.some(x=>x.path==='/api/booking'&&x.body.lookup===second));
  }else{
  await page.waitForFunction(()=>document.querySelector('#mp-title').textContent==='Tu solicitud está pendiente');
  assert.equal(mutations.length,2);
  assert.equal(mutations[0].start,660);assert.equal(mutations[1].start,700);
  assert.notEqual(mutations[0].request_id,mutations[1].request_id);
  assert.equal(mutations[0].email,mutations[1].email);
  // Opening an earlier reservation while the new local one is still pending
  // must not replace the active lookup nor create, cancel, or re-submit.
  await page.locator('#mp-history-summary').click();
  await page.locator('#mp-history-list button').first().click();
  await page.waitForFunction(()=>document.querySelector('#mp-history-detail').textContent.includes('DEMO-1'));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('santino-reserva-v2')).lookup),second);
  assert.equal(mutations.length,2);
  await page.locator('.slot-btn').nth(2).waitFor();await page.locator('.slot-btn').nth(2).click();
  await page.locator('input[name="pay-method"][value="mp"]').check();await submit();await page.waitForTimeout(150);
  assert.equal(mutations.length,2,'pending local blocks new MP submit');
  confirmed2=true;
  }
  await page.waitForFunction(()=>document.querySelector('#mp-title').textContent.includes('CONFIRMADO'),{timeout:10000});
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('santino-reservas-confirmadas-v1')));
  assert.deepEqual(new Set(saved.map(i=>i.lookup)),new Set([first,second]));
  for(const item of saved)assert.deepEqual(Object.keys(item).sort(),['day','lookup','savedAt','start']);
  assert.equal(await page.locator('#mp-new-btn').isVisible(),true);
  assert.equal(await page.locator('.slot-btn.is-active').count(),0);
  assert.equal(mutations.filter(x=>x.type==='cancel').length,0);
  const layout=await page.locator('#mp-history').evaluate(el=>({w:el.getBoundingClientRect().width,view:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(layout.w<=layout.view&&layout.scroll<=layout.view+2,JSON.stringify(layout));
  // A generic reload must retain both lookup tokens but not show or query
  // the previous person's information until the disclosure is opened.
  const beforeReload=posts.length;
  await page.reload();await page.waitForTimeout(600);
  assert.equal(await page.locator('#mp-result').isVisible(),false);
  assert.equal(await page.locator('#mp-history-listbox').evaluate(e=>e.open),false);
  assert.equal(await page.locator('#mp-history-list button').count(),0);
  assert.ok(!posts.slice(beforeReload).some(x=>['/api/booking','/api/mp/status'].includes(x.path)));
  await page.locator('#mp-history-summary').click();
  await page.waitForFunction(()=>document.querySelectorAll('#mp-history-list button').length===2);
  await page.locator('#mp-history-list button').first().click();
  await page.waitForFunction(()=>document.querySelector('#mp-history-detail').textContent.includes('DEMO-2'));
  await page.locator('#mp-history-summary').click();
  await page.waitForFunction(()=>document.querySelector('#mp-history-detail').hidden&&!document.querySelector('#mp-history-detail').textContent&&document.querySelector('#mp-history-list').children.length===0);
  // Clean second browser with same backend fixture cannot see the first's history.
  const independent=await browser.newContext({...opts,reducedMotion:'reduce'});
  const other=await independent.newPage();
  await other.addInitScript(()=>localStorage.setItem('santinos-guia-reserva-v1','seen'));
  await other.route('**/*',async route=>{
   const req=route.request();if(new URL(req.url()).origin!==origin)return route.abort();
   const hdr=new Headers(req.headers());if(req.method()==='POST'){hdr.set('origin',origin);hdr.set('content-type','application/json')}
   const res=await worker.fetch(new Request(req.url(),{method:req.method(),headers:hdr,body:req.postData()||undefined}),env);
   return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
  });
  if(other.routeWebSocket)await other.routeWebSocket('**/*',ws=>ws.close());
  await other.goto(origin+'/');await other.locator('#mp-history-summary').click();
  assert.equal(await other.locator('#mp-history-list button').count(),0);
  await other.waitForFunction(()=>document.querySelector('#mp-history-list').textContent.includes('No hay reservas guardadas'));
  assert.equal(await other.locator('#mp-result').isVisible(),false);
  await independent.close();
  if(immediateCash&&name.startsWith('iPhone')){
   // Another tab on the SAME browser may see local history. A confirmed device
   // clear must remove it from all tabs without affecting the actual booking.
   const sibling=await ctx.newPage();
   await sibling.addInitScript(()=>localStorage.setItem('santinos-guia-reserva-v1','seen'));
   await sibling.route('**/*',async route=>{
    const req=route.request();if(new URL(req.url()).origin!==origin)return route.abort();
    const hdr=new Headers(req.headers());if(req.method()==='POST'){hdr.set('origin',origin);hdr.set('content-type','application/json')}
    const res=await worker.fetch(new Request(req.url(),{method:req.method(),headers:hdr,body:req.postData()||undefined}),env);
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
   });
   if(sibling.routeWebSocket)await sibling.routeWebSocket('**/*',ws=>ws.close());
   await sibling.goto(origin+'/');await sibling.locator('#mp-history-summary').click();
   await sibling.waitForFunction(()=>document.querySelectorAll('#mp-history-list button').length===2);
   await sibling.locator('#mp-history-list button').first().click();
   await sibling.waitForFunction(()=>document.querySelector('#mp-history-detail').textContent.includes('DEMO-2'));
   await page.evaluate(()=>localStorage.setItem('unrelated-fixture','preserve-me'));
   page.once('dialog',async dialog=>{assert.equal(dialog.type(),'confirm');await dialog.accept()});
   await page.locator('#mp-private-clear').click();
   for(const target of [page,sibling]){
    await target.waitForFunction(()=>!localStorage.getItem('santino-reservas-confirmadas-v1')&&!localStorage.getItem('santino-reserva-v2')&&document.querySelector('#mp-history-detail')?.hidden&&document.querySelector('#mp-history-listbox')?.open===false);
    assert.equal(await target.locator('#mp-history-list button').count(),0);
    assert.equal(await target.locator('#mp-result').isVisible(),false);
   }
   assert.equal(await page.evaluate(()=>localStorage.getItem('unrelated-fixture')),'preserve-me');
   assert.equal(mutations.length,2);
   await sibling.close();
   console.log('PASS shared browser clear removes history in both actual tabs, preserves unrelated keys and server fixtures');
  }

  assert.equal(mutations.length,2);
  assert.deepEqual(errors,[]);
  console.log('PASS '+name+(immediateCash?' — immediate cash booked, email status, due amount and contact, two receipts.':' — legacy pending guards both directions, two persisted receipts, prior receipt lookup during pending.')+' No accidental cancellation or extra create, no horizontal overflow.');
  await ctx.close();
 }
}finally{await browser.close()}
