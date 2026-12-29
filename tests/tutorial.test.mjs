import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { injectTutorial } from '../tutorial.js';

const html=readFileSync(new URL('../clientes-horarios.html',import.meta.url),'utf8');
const worker=readFileSync(new URL('../worker.js',import.meta.url),'utf8');

test('Worker injects a single tutorial while preserving the entire booking page',()=>{
  const out=injectTutorial(html);
  assert.ok(worker.includes('injectTutorial('));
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
function fakeTour({seen=false,store={},session={},hash='',query='',review=false,denyStorage=false,modalFailure=false}={}){
  const elements=new Map(),timers=[];
  const data=new Map(Object.entries(store)),ses=new Map(Object.entries(session));
  if(seen)data.set('santinos-guia-reserva-v1','seen');
  const storage=m=>({getItem(k){if(denyStorage)throw Error('storage blocked');return m.get(k)??null},setItem(k,v){if(denyStorage)throw Error('storage blocked');m.set(k,v)}});
  let doc=null;
  function make(id){
    const handlers=new Map();
    const el={id,hidden:false,open:false,style:{},dataset:{},attrs:{},isConnected:true,value:'',children:[],offsetWidth:100,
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
  for(const id of ['sg-dialog','sg-panel','sg-title','sg-title-main','sg-title-accent','sg-copy','sg-sample','sg-hole','sg-next','sg-prev','sg-skip','sg-count','sg-progress','mp-result','mp-active-guard','campo-nombre','campo-telefono','mp-email'])make(id);
  elements.get('mp-result').hidden=true;elements.get('mp-active-guard').hidden=true;
  const body=make('body'),root=make('root'),hero=make('hero');
  if(review)root.dataset.santinoReviewInvite='1';
  doc={activeElement:body,body,documentElement:root,visibilityState:'visible',
    getElementById:id=>elements.get(id),querySelector:sel=>sel==='.hero-badges'?hero:null,
    createElement:()=>make(''),addEventListener(){}};
  const window={scrollX:0,scrollY:0,scrollTo(){},addEventListener(){}};
  vm.runInNewContext(browserCode,{document:doc,window,localStorage:storage(data),sessionStorage:storage(ses),location:{hash,search:query},setTimeout(fn){timers.push(fn)},requestAnimationFrame(){return 1},cancelAnimationFrame(){}});
  return {elements,data,root,doc,start(){timers.forEach(fn=>fn())},click(id){elements.get(id).emit('click')},get:id=>elements.get(id)};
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
