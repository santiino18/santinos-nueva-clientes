import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../client-reviews.html',import.meta.url),'utf8');
const script=html.match(/<script id="santino-reviews-js">([\s\S]*?)<\/script>/)[1];
function setup(hash=''){
 const nodes=new Map(), events=new Map();
 class Element{
  constructor(){this.hidden=false;this.value='';this.dataset={};this.style={setProperty(){}};this.classList={toggle(){}}}
  addEventListener(name,fn){events.set(this.id+':'+name,fn)}
  setAttribute(){} append(){} replaceChildren(){} focus(){this.focused=true}
  querySelector(){return null} reset(){} scrollIntoView(){}
 }
 const el=id=>{if(!nodes.has(id)){const n=new Element();n.id=id;nodes.set(id,n)}return nodes.get(id)};
 const document={getElementById:el,createElement:()=>new Element(),documentElement:{dataset:{}}};
 el('rv-form').hidden=true;
 const location={hash,origin:'https://client.example',pathname:'/',search:''};
 const context={document,location,URL,history:{replaceState(){}},window:{addEventListener(){}},matchMedia:()=>({matches:true}),fetch:async()=>({ok:true,json:async()=>({count:0,items:[],page:1})})};
 vm.runInNewContext(script,context);
 return {el,click:id=>events.get(id+':click')()};
}
test('personal link opens the form without typing a code',()=>{
 const h=setup('#opinar='+'a'.repeat(64));
 assert.equal(h.el('rv-access').hidden,true);
 assert.equal(h.el('rv-form').hidden,false);
 assert.equal(h.el('rv-details').open,true);
});
test('invalid input stays at the access step; full link opens the form',()=>{
 const h=setup();h.el('rv-code').value='hola';h.click('rv-continue');
 assert.equal(h.el('rv-access-status').hidden,false);
 assert.equal(h.el('rv-form').hidden,true);
 h.el('rv-code').value='https://client.example/#opinar='+'b'.repeat(64);h.click('rv-continue');
 assert.equal(h.el('rv-form').hidden,false);
 h.click('rv-change-link');assert.equal(h.el('rv-form').hidden,true);
});
test('rating card stays visible with no invented score or reviews',()=>{
 assert.match(script,/el\("rv-summary"\)\.hidden=false/);
 assert.match(script,/hasOpinions&&v\.average!==null\?format\(v\.average\):"—"/);
 assert.match(script,/stars\(el\("rv-avg-stars"\),hasOpinions\?v\.average\|\|0:0\)/);
 assert.match(script,/setDistribution\(v\)/);
});
