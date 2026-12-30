import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { injectTutorial } from '../tutorial.js';

const html=readFileSync(new URL('../clientes-horarios.html',import.meta.url),'utf8');
const worker=readFileSync(new URL('../worker.js',import.meta.url),'utf8');

test('Legacy tutorial injection remains isolated and is no longer used by the customer Worker',()=>{
  const out=injectTutorial(html);
  assert.ok(!worker.includes('injectTutorial('));
  assert.equal(out.match(/id="sg-dialog"/g).length,1);
  assert.equal(out.match(/id="santino-guide-js"/g).length,1);
  assert.equal(out.match(/id="santino-guide-style"/g).length,1);
  assert.equal(injectTutorial(out),out);
  const cleaned=out
    .replace(/\n<style id="santino-guide-style">[\s\S]*?<\/style>\n/,'')
    .replace(/\n<dialog id="sg-dialog"[\s\S]*?<\/dialog><script id="santino-guide-js">[\s\S]*?<\/script>\n/,'');
  // Injection adds only markup, CSS and script; it does not change one byte
  // of the business logic, reservations, payment or the existing HTML.
  assert.equal(cleaned===html,true,'Original HTML must remain byte-identical after removing the injection');
});

test('Malformed or already enhanced HTML is fail-safe',()=>{
  assert.equal(injectTutorial('no head or body'),'no head or body');
  assert.equal(injectTutorial('<head></head>'),'<head></head>');
  assert.equal(injectTutorial(null),null);
});

test('Tutorial JS compiles, is isolated, and targets real booking controls',()=>{
  const out=injectTutorial(html);
  const script=out.match(/<script id="santino-guide-js">([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(()=>new vm.Script(script));
  assert.doesNotMatch(script,/\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\.submit\s*\(|\.click\s*\(|dispatchEvent\s*\(/);
  for(const id of ['card-foto-mullet','titulo-servicios','barber-grid','campo-dia','label-paso-hora','campo-nombre','mp-choice-wrap','btn-reservar','barra-inferior','mp-view-btn','mp-result']){
    assert.ok(script.includes('#'+id));
    assert.ok(html.includes('id="'+id+'"'));
  }
  assert.match(script,/santino-reserva-v2/);
  const css=out.match(/<style id="santino-guide-style">([\s\S]*?)<\/style>/)[1];
  assert.match(css,/prefers-reduced-motion/);
  assert.match(css,/#sg-hole\{[^}]*border:0;/);
  assert.match(css,/#sg-title-main\{[^}]*font-family:Anton/);
  assert.match(css,/#sg-title-accent\{[^}]*Bodoni Moda/);
  assert.match(out,/aria-valuemax="5"/);
  assert.match(out,/Guía prearmada · No reserva ni cobra/);
  // The guide uses the same sparkle emblem (not a different bot), not the AI API.
  const ai=html.match(/<span class="sai-mark"[^>]*>(<svg[\s\S]*?<\/svg>)/)[1];
  const avatar=out.match(/<span id="sg-avatar"[^>]*>(<svg[\s\S]*?<\/svg>)/)[1];
  assert.equal(avatar,ai);
  assert.doesNotMatch(script,/\/api\/ai|sai-trigger/);
  assert.match(css,/@keyframes sg-speak/);
  assert.match(script,/gap=14/);
});

const browserCode=injectTutorial(html).match(/<script id="santino-guide-js">([\s\S]*?)<\/script>/)[1];
function fakeTour({seen=false,store={},session={},hash='',query='',review=false,denyStorage=false,modalFailure=false,iosGeometry=false}={}){
  const elements=new Map(),timers=[];
  let y=0;
  const targetBoxes={'#card-foto-mullet':[20,1100,350,90],'#barber-grid .barber-card':[24,2100,342,86],'#campo-nombre':[24,2600,342,42],'#mp-choice-wrap .mp-option':[24,3020,342,64]};
  const targets=new Map();
  const data=new Map(Object.entries(store)),ses=new Map(Object.entries(session));
  if(seen)data.set('santinos-guia-reserva-v1','seen');
  const storage=m=>({getItem(k){if(denyStorage)throw Error('storage blocked');return m.get(k)??null},setItem(k,v){if(denyStorage)throw Error('storage blocked');m.set(k,v)}});
  let doc=null;
  function make(id){
    const handlers=new Map();
    const el={id,hidden:false,open:false,style:{setProperty(name,value){this[name]=value}},dataset:{},attrs:{},isConnected:true,value:'',children:[],offsetWidth:100,offsetHeight:60,clientWidth:390,clientHeight:800,
      getBoundingClientRect(){return {left:0,top:0,right:390,bottom:800,width:390,height:800}},
      classList:{set:new Set(),add(...v){v.forEach(x=>this.set.add(x))},remove(...v){v.forEach(x=>this.set.delete(x))},contains(v){return this.set.has(v)},toggle(v,b){b?this.add(v):this.remove(v)}},
      addEventListener(n,cb){handlers.set(n,cb)},emit(n,e={}){handlers.get(n)?.(e)},setAttribute(n,v){this.attrs[n]=v},
      removeAttribute(n){delete this.attrs[n];if(n==='open')this.open=false},
      showModal(){if(modalFailure)throw Error('modal unavailable');this.open=true},
      close(){this.open=false;this.emit('close')},
      focus(){doc.activeElement=this},
      append(child){this.children.push(child);elements.set(child.id,child)},
      querySelector(){return this.progressChild||(this.progressChild={style:{}})}
    };
    if(id)elements.set(id,el);
    return el;
  }
  for(const id of ['sg-dialog','sg-panel','sg-title','sg-title-main','sg-title-accent','sg-copy','sg-sample','sg-direction','sg-hole','sg-next','sg-prev','sg-skip','sg-count','sg-progress','mp-result','mp-active-guard','campo-nombre','campo-telefono','mp-email'])make(id);
  elements.get('mp-result').hidden=true;elements.get('mp-active-guard').hidden=true;
  const body=make('body'),root=make('root'),hero=make('hero');
  if(iosGeometry){
    for(const [selector,[x,absoluteTop,width,height]] of Object.entries(targetBoxes)){
      const target=make(selector.slice(1));target.closest=()=>null;target.parentElement=body;
      target.getBoundingClientRect=()=>rect(x,absoluteTop-y,width,height);
      target.offsetWidth=width;target.offsetHeight=height;
      targets.set(selector,target);
    }
    // The panel follows the current visual viewport; the physical target uses
    // layout-viewport coordinates and moves only with scroll, like Safari.
    elements.get('sg-panel').getBoundingClientRect=()=>{
      const classes=elements.get('sg-dialog').classList;
      return rect(12,classes.contains('sg-center')?270:classes.contains('sg-top')?64:520,366,260);
    };
  }
  if(review)root.dataset.santinoReviewInvite='1';
  doc={activeElement:body,body,documentElement:root,visibilityState:'visible',
    getElementById:id=>elements.get(id),querySelector:sel=>sel==='.hero-badges'?hero:targets.get(sel)||null,
    createElement:()=>make(''),addEventListener(){}};
  const window={scrollX:0,get scrollY(){return y},scrollTo(o){y=o.top||0},scrollBy(o){y+=o.top||0},addEventListener(){}};
  if(iosGeometry)window.visualViewport={offsetLeft:0,offsetTop:52,width:390,height:740,scale:1,addEventListener(){}};
  const navigator={userAgent:iosGeometry?'iPhone AppleWebKit Safari':'Chrome desktop',platform:iosGeometry?'iPhone':'Linux',maxTouchPoints:iosGeometry?5:0};
  const getComputedStyle=()=>({visibility:'visible',display:'block',position:'static',borderTopLeftRadius:'14px',borderTopRightRadius:'14px',borderBottomRightRadius:'14px',borderBottomLeftRadius:'14px'});
  vm.runInNewContext(browserCode,{document:doc,window,navigator,getComputedStyle,localStorage:storage(data),sessionStorage:storage(ses),location:{hash,search:query},setTimeout(fn){timers.push(fn)},requestAnimationFrame(){return 1},cancelAnimationFrame(){}});
  return {elements,data,root,doc,targets,start(){timers.forEach(fn=>fn())},click(id){elements.get(id).emit('click')},get:id=>elements.get(id)};
}

test('First-visit guide advances, remembers skip/finish and restores manual focus',()=>{
  const t=fakeTour();t.start();
  assert.equal(t.get('sg-dialog').open,true);
  assert.equal(t.get('sg-title-main').textContent,'¡Hola!');
  assert.equal(t.get('sg-title-accent').textContent,'Soy Santino IA.');
  t.click('sg-next');assert.equal(t.get('sg-progress').attrs['aria-valuenow'],'1');
  t.click('sg-prev');assert.equal(t.get('sg-progress').attrs['aria-valuenow'],'0');
  t.click('sg-skip');
  assert.equal(t.get('sg-dialog').open,false);
  assert.equal(t.data.get('santinos-guia-reserva-v1'),'seen');
  assert.equal(t.root.classList.contains('sg-active'),false);
  t.click('sg-help');
  for(let i=1;i<=5;i++){t.click('sg-next');assert.equal(t.get('sg-progress').attrs['aria-valuenow'],String(i));}
  t.click('sg-next');
  assert.equal(t.get('sg-dialog').open,false);
  assert.equal(t.doc.activeElement.id,'sg-help');
  assert.equal(t.get('campo-nombre').value,'');
  assert.equal(t.get('campo-telefono').value,'');
  assert.equal(t.get('mp-email').value,'');
});

test('No auto-open on repeat visits, existing bookings, payment returns, review links or drafts',()=>{
  for(const options of [
    {seen:true},{query:'?payment=demo'},{hash:'#reservar'},{hash:'#opinar=demo'},{review:true},
    {store:{'santino-reserva-v2':'redacted'}},{session:{'santino-mp-draft':'redacted'}},
    {session:{'santino-mp-lookup':'redacted'}}
  ]){
    const t=fakeTour(options);t.start();
    assert.equal(t.get('sg-dialog').open,false,JSON.stringify(options));
    t.click('sg-help');assert.equal(t.get('sg-dialog').open,true);
    t.get('sg-dialog').emit('cancel',{preventDefault(){}});
    assert.equal(t.get('sg-dialog').open,false);
    assert.equal(t.root.classList.contains('sg-active'),false);
  }
});

test('Blocked storage or failed modal never blocks the original reservation UI',()=>{
  let t=fakeTour({denyStorage:true});t.start();assert.equal(t.get('sg-dialog').open,false);
  t.click('sg-help');assert.equal(t.get('sg-dialog').open,true);
  t.click('sg-skip');assert.equal(t.get('sg-dialog').open,false);
  t=fakeTour({modalFailure:true});t.start();assert.equal(t.get('sg-dialog').open,false);assert.equal(t.root.classList.contains('sg-active'),false);
});

// Exercise the same geometry functions included in the emitted browser code.
const geometrySource=browserCode.split('// geometry helpers begin')[1].split('// geometry helpers end')[0];
const geometry=vm.runInNewContext(geometrySource+'\n;({viewportGeometry,spotlightGeometry,contextVisible,sameRect,cutoutAllowed,cornerStyle});');
const rect=(left,top,width,height)=>({left,top,right:left+width,bottom:top+height,width,height});
const plain=x=>JSON.parse(JSON.stringify(x));

test('Spotlight coordinates are exact relative to the actual offset dialog: no padding or clipping',()=>{
  const overlay=rect(12,24,390,800),card=rect(20,500,370,260),target=rect(33.5,143.25,300.5,96);
  const viewport=geometry.viewportGeometry(overlay,390,800,null);
  assert.deepEqual(plain(geometry.spotlightGeometry(target,viewport,card)),{left:21.5,top:119.25,width:300.5,height:96});
  // Scroll changes the real viewport rect, and must change the hole by exactly that amount.
  const scrolled=rect(33.5,103.25,300.5,96);
  assert.deepEqual(plain(geometry.spotlightGeometry(scrolled,viewport,card)),{left:21.5,top:79.25,width:300.5,height:96});
  assert.equal(geometry.sameRect(target,scrolled),false);
  assert.equal(geometry.sameRect(target,rect(33.75,143.65,300.5,96)),true);
  assert.equal(geometry.sameRect(target,rect(33.5,157.25,300.5,96)),false);
  // Controls partially outside the overlay, or near the panel, are never cut.
  for(const invalid of [rect(10,100,300,80),rect(33,15,300,70),rect(33,450,300,40),rect(33,470,300,50),rect(33,790,300,70)]){
    assert.equal(geometry.spotlightGeometry(invalid,viewport,card),null);
  }
  assert.ok(geometry.spotlightGeometry(rect(33,420,300,66),viewport,card));
  // At the screen edge retain orientation without an artificial cut-out only if readable.
  const barelyClipped=rect(33,22,300,70);
  assert.equal(geometry.spotlightGeometry(barelyClipped,viewport,card),null);
  assert.equal(geometry.contextVisible(barelyClipped,viewport,card),true);
  assert.equal(geometry.contextVisible(rect(33,10,300,70),viewport,card),false);
  assert.equal(geometry.contextVisible(rect(33,470,300,50),viewport,card),false);
});

test('iOS dynamic visual viewport, browser chrome, offsets and zoom select a mask-free safe mode',()=>{
  const overlay=rect(0,0,390,840);
  const vv={offsetLeft:0,offsetTop:56,width:390,height:690,scale:1};
  const v=geometry.viewportGeometry(overlay,390,840,vv);
  assert.deepEqual(plain(v.visible),rect(0,56,390,690));
  const card=rect(12,470,366,260);
  assert.equal(geometry.spotlightGeometry(rect(30,38,330,50),v,card),null);
  assert.ok(geometry.spotlightGeometry(rect(30,90,330,70),v,card));
  assert.equal(geometry.cutoutAllowed(false,v,vv),false);
  assert.equal(geometry.cutoutAllowed(true,v,null),false);
  const vvNormal={offsetLeft:0,offsetTop:0,width:390,height:840,scale:1};
  assert.equal(geometry.cutoutAllowed(true,v,vvNormal),false);
  assert.equal(geometry.cutoutAllowed(false,v,vvNormal),true);
  assert.equal(geometry.cutoutAllowed(false,v,{...vvNormal,scale:1.25}),false);
  assert.equal(geometry.cutoutAllowed(false,geometry.viewportGeometry(rect(0,0,420,840),390,840,null),null),false);
  assert.equal(geometry.viewportGeometry(overlay,390,840,{offsetLeft:900,offsetTop:0,width:390,height:800,scale:1}),null);
});

test('Each corner radius matches the real control, including asymmetric and percentage radii',()=>{
  for(const corners of [
    {borderTopLeftRadius:'0px',borderTopRightRadius:'0px',borderBottomRightRadius:'0px',borderBottomLeftRadius:'0px'},
    {borderTopLeftRadius:'12px',borderTopRightRadius:'12px',borderBottomRightRadius:'12px',borderBottomLeftRadius:'12px'},
    {borderTopLeftRadius:'14px 18px',borderTopRightRadius:'50%',borderBottomRightRadius:'8px',borderBottomLeftRadius:'6px'}
  ])assert.deepEqual(plain(geometry.cornerStyle(corners)),corners);
});

test('iPhone guide actually uses a uniform contextual veil and never a spotlight on four real targets',()=>{
  const t=fakeTour({iosGeometry:true});t.start();
  const d=t.get('sg-dialog'),panel=t.get('sg-panel');
  assert.equal(d.open,true);
  const selectors=[...t.targets.keys()];
  for(let i=1;i<=4;i++){
    t.click('sg-next');
    assert.equal(d.classList.contains('sg-spot'),false);
    assert.equal(d.classList.contains('sg-context'),true);
    assert.equal(t.get('sg-direction').hidden,false);
    const r=t.targets.get(selectors[i-1]).getBoundingClientRect(),p=panel.getBoundingClientRect();
    assert.ok(r.top>=52&&r.bottom+14<=p.top);
  }
  t.click('sg-next');
  assert.equal(d.classList.contains('sg-spot'),false);
  assert.equal(d.classList.contains('sg-center'),true);
  assert.equal(t.get('sg-direction').hidden,true);
});
