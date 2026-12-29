// Browser regression test. Requires Playwright and a local Chromium binary.
// No calls leave the test browser: every URL is mocked at the network boundary.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {injectTutorial} from '../tutorial.js';
import {prioritizeCatalog} from '../catalog-order.js';
import {serve} from '../routing.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const original=readFileSync(new URL('../clientes-horarios.html',import.meta.url),'utf8');
const reviews=readFileSync(new URL('../client-reviews.html',import.meta.url),'utf8');
const html=injectTutorial(prioritizeCatalog(original).replace('</main>',reviews+'</main>'));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
const origin='https://local.santinos.invalid';
const mockOrigin=origin+'/';
const today='2026-12-29';
const team={barbers:[{id:'sample',name:'Barbero demo',days:'2,3,4,5,6',opening:660,closing:1200,sat_opening:690,saturday:1290}],today,maxDate:'2027-02-01',payments:{enabled:true,mode:'live'},email:{enabled:false}};
try{
for(const screen of [
  {name:'iPhone',viewport:{width:390,height:844},isMobile:true,hasTouch:true},
  {name:'Android pequeño',viewport:{width:320,height:650},isMobile:true,hasTouch:true},
  {name:'Desktop / teclado',viewport:{width:1366,height:768}}
]){
  const {name,...emulation}=screen;
  const context=await browser.newContext({...emulation,reducedMotion:'reduce'});
  const page=await context.newPage(),post=[];
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin!==origin)return route.abort();
    if(req.method()==='POST'){post.push(url.pathname);return route.fulfill({status:500,body:'No POST permitted in tour test'});}
    if(url.pathname==='/api/public')return route.fulfill({json:team});
    if(url.pathname==='/api/slots')return route.fulfill({json:{slots:[660,700]}});
    if(url.pathname.startsWith('/api/'))return route.fulfill({status:404,body:'Unavailable'});
    const response=await serve(new Request(req.url(),{method:req.method()}),{},'client',html);
    return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
  });
  if(page.routeWebSocket)await page.routeWebSocket('**/*',ws=>ws.close());
  await page.goto(mockOrigin);
  await page.locator('#sg-dialog[open]').waitFor();
  assert.equal(await page.locator('#sg-progress').getAttribute('aria-valuemax'),'5');
  assert.match(await page.locator('#sg-title-main').evaluate(el=>getComputedStyle(el).fontFamily),/Anton/);
  assert.match(await page.locator('#sg-title-accent').evaluate(el=>getComputedStyle(el).fontFamily),/Bodoni Moda/);
  assert.equal(await page.locator('#sg-hole').evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
  assert.equal(await page.locator('#sg-avatar svg').evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.match(await page.locator('#sg-title').textContent(),/Soy Santino IA/);
  assert.equal(await page.locator('#sg-title').evaluate(el=>el===document.activeElement),true);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'sg-skip');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.closest('#sg-dialog')!==null),true);
  await page.locator('#sg-skip').click();
  await page.locator('#sg-dialog').waitFor({state:'hidden'});
  await page.reload();
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#sg-dialog').isVisible(),false);
  await page.locator('#sg-help').click();
  await page.locator('#sg-next').click();
  assert.match(await page.locator('#sg-title').textContent(),/Elegí el corte/);
  assert.equal(await page.locator('#sg-progress').getAttribute('aria-valuenow'),'1');
  await page.locator('#sg-prev').click();
  assert.match(await page.locator('#sg-title').textContent(),/Soy Santino IA/);
  const snapshots=[];
  for(let i=1;i<=5;i++){
    await page.locator('#sg-next').click();
    assert.equal(await page.locator('#sg-progress').getAttribute('aria-valuenow'),String(i));
    assert.equal(await page.locator('#sg-title').evaluate(el=>el===document.activeElement),true);
    await page.waitForTimeout(80);
    const layout=await page.evaluate(()=>{
      const d=document.getElementById('sg-dialog'),p=document.getElementById('sg-panel').getBoundingClientRect();
      const h=document.getElementById('sg-hole').getBoundingClientRect();
      return {w:d.clientWidth,h:d.clientHeight,card:[p.left,p.top,p.right,p.bottom],spot:d.classList.contains('sg-spot'),hole:[h.left,h.top,h.right,h.bottom]};
    });
    assert.ok(layout.card[0]>=0&&layout.card[1]>=0&&layout.card[2]<=layout.w+1&&layout.card[3]<=layout.h+1,JSON.stringify(layout));
    if(layout.spot){
      assert.ok(layout.hole[3]+13<=layout.card[1]||layout.hole[1]-13>=layout.card[3],JSON.stringify(layout));
    }
    snapshots.push(layout.spot);
    if(process.env.TOUR_SCREEN_DIR&&i===1)await page.screenshot({path:process.env.TOUR_SCREEN_DIR+'/'+name.split(' ')[0]+'.png'});
  }
  assert.ok(snapshots.slice(0,4).filter(Boolean).length>=3,JSON.stringify(snapshots));
  assert.equal(await page.locator('#sg-next').textContent(),'Finalizar');
  await page.locator('#sg-next').click();
  await page.locator('#sg-dialog').waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>document.activeElement.id),'sg-help');
  assert.equal(await page.locator('#campo-nombre').inputValue(),'');
  assert.equal(await page.locator('#campo-telefono').inputValue(),'');
  assert.equal(await page.locator('#mp-email').inputValue(),'');
  assert.equal(await page.locator('#opcion-mullet').isChecked(),true);
  assert.equal(await page.locator('#sg-help').isVisible(),true);
  // Actual controls continue to respond after closing the tutorial.
  await page.locator('#card-foto-combo').click();
  assert.equal(await page.locator('#opcion-combo').isChecked(),true);
  await page.locator('#campo-nombre').fill('Cliente demo');
  await page.locator('#sg-help').click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#sg-dialog').isVisible(),false);
  assert.equal(await page.locator('#campo-nombre').inputValue(),'Cliente demo');
  assert.deepEqual(post,[]);
  // Simulate a fresh first-visit key with in-progress payment metadata: no auto modal.
  await page.evaluate(()=>{localStorage.removeItem('santinos-guia-reserva-v1');sessionStorage.setItem('santino-mp-draft','{}')});
  await page.reload();await page.waitForTimeout(500);
  assert.equal(await page.locator('#sg-dialog').isVisible(),false);
  console.log('PASS:',name,'(recorrido completo, foco, saltar/repetir, variables y ninguna operación POST)');
  await context.close();
}
}finally{await browser.close()}
