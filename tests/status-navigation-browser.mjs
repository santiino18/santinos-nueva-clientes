// Real composed Worker, simulated status read-only API. No external requests.
import assert from 'node:assert/strict';
import {register,createRequire} from 'node:module';
register('./html-loader.mjs',import.meta.url);
const {default:worker}=await import('../worker.js');
const {chromium}=createRequire(import.meta.url)('playwright');
const origin='https://status-scroll.invalid',lookup='a'.repeat(64);
const team={barbers:[],today:'2026-12-29',maxDate:'2027-02-01',payments:{enabled:true,mode:'live'}};
const receipt={lookup,mode:'live',code:'TEST-1',reference:'fixture',service:'Corte',barber:'Barbero demo',day:'2027-01-05',start:660,min:40,amount:20000,has_email:false};
const screens=[{name:'iPhone 390',viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Version/18.2 Mobile/15E148 Safari/604.1'},{name:'Android 320',viewport:{width:320,height:650},isMobile:true,hasTouch:true}];
const states=[
 ['paid','booked','success'],
 ['failed','pending','rejected'],
 ['cancelled','cancelled','cancelled'],
 ['expired','expired','expired'],
 ['review','pending','review'],
 ['refunded','booked','review'],
 ['charged_back','booked','review'],
 ['test_paid','booked','success'],
 ['checkout','pending','awaiting'],
 ['local_confirmed','booked','success']
];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
const tasks=[];
async function scenario(screen,[payment,booking,phase]){
 const {name,...opts}=screen,ctx=await browser.newContext({...opts,reducedMotion:name.startsWith('iPhone')?'no-preference':'reduce'});
 const page=await ctx.newPage();
 try{
  await page.addInitScript(()=>localStorage.setItem('santinos-guia-reserva-v1','seen'));
  const errors=[],requests=[];let current={...receipt,payment:'processing',booking:'pending'},missing=false;
  page.on('pageerror',e=>errors.push(String(e)));
  const env={AGENDA:{idFromName:x=>x,get:()=>({fetch:async req=>{
   const u=new URL(req.url);requests.push(u.pathname);
   if(u.pathname==='/api/public')return Response.json(team);
   if(u.pathname==='/api/slots')return Response.json({slots:[]});
   if(['/api/mp/status','/api/booking'].includes(u.pathname))return missing?Response.json({error:'Not found'},{status:404}):Response.json(current);
   return Response.json({error:'Unexpected request'},{status:404});
  }})},REVIEWS:{idFromName:x=>x,get:()=>({fetch:async()=>Response.json({reviews:[]})})}};
  await page.route('**/*',async route=>{
   const req=route.request();if(new URL(req.url()).origin!==origin)return route.abort();
   const headers=new Headers(req.headers());if(req.method()==='POST'){headers.set('origin',origin);headers.set('content-type','application/json')}
   const rsp=await worker.fetch(new Request(req.url(),{method:req.method(),headers,body:req.postData()||undefined}),env);
   await route.fulfill({status:rsp.status,headers:Object.fromEntries(rsp.headers),body:Buffer.from(await rsp.arrayBuffer())});
  });
  if(page.routeWebSocket)await page.routeWebSocket('**/*',ws=>ws.close());
  await page.goto(origin+'/?payment='+lookup);
  const atBanner=()=>page.waitForFunction(()=>{const card=document.querySelector('#mp-result'),title=document.querySelector('#mp-title'),v=window.visualViewport,top=v?.offsetTop||0;return !card.hidden&&Math.abs(card.getBoundingClientRect().top-top-20)<8&&title.getBoundingClientRect().bottom<(v?.height||innerHeight)+top&&!document.documentElement.classList.contains('mp-status-travel')},{},{timeout:8000});
  await page.waitForFunction(()=>document.querySelector('#mp-title').textContent==='Pago en procesamiento');
  await atBanner();
  // A repeated unchanged polling response must not drag the reader back.
  await page.evaluate(()=>window.scrollTo({top:document.querySelector('#reservar').offsetTop,behavior:'instant'}));
  await page.waitForTimeout(1700);
  assert.ok(await page.evaluate(()=>document.querySelector('#mp-result').getBoundingClientRect().top < -100));
  current={...receipt,payment,booking,mode:payment==='local_confirmed'?'local':payment==='test_paid'?'test':'live',...(payment==='checkout'?{checkout:'https://www.mercadopago.com.ar/checkout/demo'}:{})};
  await page.waitForFunction(({phase,payment})=>document.querySelector('#mp-result').dataset.phase===phase&&JSON.parse(localStorage.getItem('santino-reserva-v2')||'{}').state===payment,{phase,payment},{timeout:10000});
  await atBanner();
  // Checkout continues through existing full-screen handoff without scroll.
  if(payment==='checkout'){
   const before=await page.evaluate(()=>scrollY);
   await page.locator('#mp-open').evaluate(el=>el.click());
   await page.waitForFunction(()=>document.querySelector('#mp-result').dataset.phase==='redirecting');
   await page.waitForFunction(()=>Math.abs(document.querySelector('#mp-result').getBoundingClientRect().top)<1);
   assert.ok(Math.abs(await page.evaluate(()=>scrollY)-before)<60);
  }
  // For terminal phases other than test payments, the receipt remains private
  // on a generic reload; choosing the local history still retrieves it.
  if(!['checkout','test_paid'].includes(payment)){
   const beforePrivate=requests.length;
   await page.reload();await page.waitForTimeout(500);
   assert.equal(await page.locator('#mp-result').isVisible(),false);
   assert.equal(await page.locator('#mp-history-listbox').evaluate(e=>e.open),false);
   assert.equal(await page.locator('#mp-history-list button').count(),0);
   assert.ok(!requests.slice(beforePrivate).some(p=>p==='/api/booking'||p==='/api/mp/status'));
   await page.locator('#mp-history-summary').click();
   const previous=page.locator('#mp-history-list button').first();await previous.waitFor();await previous.click();
   await page.waitForFunction(()=>document.querySelector('#mp-history-detail').textContent.includes('TEST-1'));
   await page.locator('#mp-history-summary').click();
   await page.waitForFunction(()=>document.querySelector('#mp-history-detail').hidden&&!document.querySelector('#mp-history-detail').textContent&&document.querySelector('#mp-history-list').children.length===0);
  }
  assert.deepEqual(errors,[]);
  assert.ok(!requests.some(p=>p==='/api/mp/start'||p==='/api/request'||p==='/api/mp/cancel'));
  console.log('PASS',name,payment,'status centered at top, unchanged polling silent');
 }finally{await ctx.close()}
}
try{
 // Sequential batches limit synthetic browser memory while covering real transitions.
 for(const screen of screens)for(let i=0;i<states.length;i+=3)await Promise.all(states.slice(i,i+3).map(s=>scenario(screen,s)));
}finally{await browser.close()}
