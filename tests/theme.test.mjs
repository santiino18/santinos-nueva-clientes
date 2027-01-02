import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {register} from 'node:module';
import {customerThemeUI} from '../theme.js';
register('./html-loader.mjs',import.meta.url);
const {default:worker}=await import('../worker.js');
const page=await (await worker.fetch(new Request('https://fixture.invalid/'),{})).text();
const script=page.match(/<script id="santino-theme-js">([\s\S]*?)<\/script>/)[1];
function harness({systemLight=false,saved='auto',blocked=false}={}){
 const docListeners={},winListeners={},mediaListeners={},selectListeners={},stored=new Map();
 if(saved)stored.set('santino-client-theme-v2',saved);
 const root={setAttribute:(k,v)=>root[k]=v},meta={setAttribute:(k,v)=>meta[k]=v};
 const select={value:'',addEventListener:(k,fn)=>selectListeners[k]=fn};
 let ready=false;
 const media={matches:systemLight,addEventListener:(k,fn)=>mediaListeners[k]=fn};
 const document={documentElement:root,querySelector:()=>meta,getElementById:()=>ready?select:null,addEventListener:(k,fn)=>docListeners[k]=fn};
 const window={matchMedia:()=>media,addEventListener:(k,fn)=>winListeners[k]=fn};
 const localStorage={getItem:k=>{if(blocked)throw Error('denied');return stored.get(k)},setItem:(k,v)=>{if(blocked)throw Error('denied');stored.set(k,v)}};
 vm.runInNewContext(script,{document,window,localStorage});ready=true;docListeners.DOMContentLoaded();
 return {root,meta,select,stored,change:v=>{select.value=v;selectListeners.change()},system:v=>{media.matches=v;mediaListeners.change()},storage:v=>winListeners.storage({key:'santino-client-theme-v2',newValue:v})};
}
test('published customer page includes theme once, all customer controls and no AI/tutorial',()=>{
 for(const id of ['santino-theme-style','santino-theme-js','mp-history-empty','form-reserva','btn-reservar','opiniones','mp-result'])assert.equal(page.split('id="'+id+'"').length,2,id);
 for(const id of ['santino-ai','sg-dialog','btn-ir-nosotros'])assert.ok(!page.includes('id="'+id+'"'));
 const drawer=page.match(/<dialog id="santino-options"[\s\S]*?<\/dialog>/)?.[0]||'';
 assert.equal(page.split('id="santino-theme-select"').length,2);
 assert.match(drawer,/<select id="santino-theme-select"[^>]*>[\s\S]*?<\/select>/);
 for(const [value,label] of [['light','Claro'],['dark','Oscuro'],['auto','Automático']])
   assert.ok(drawer.includes('<option value="'+value+'">'+label+'</option>'));
 assert.equal(customerThemeUI(page),page);
 assert.equal(customerThemeUI('<html/>'),'<html/>');
 assert.doesNotMatch(script,/\bfetch\s*\(|\/api\/|clear\(|removeItem\(/);
});
test('auto follows system while explicit light and dark persist, without changing storage beyond preference',()=>{
 const h=harness({systemLight:true});
 assert.equal(h.root['data-santino-theme'],'light');assert.equal(h.meta.content,'#d9dddf');assert.equal(h.select.value,'auto');
 h.system(false);assert.equal(h.root['data-santino-theme'],'dark');
 h.change('light');h.system(false);assert.equal(h.root['data-santino-theme'],'light');assert.equal(h.stored.get('santino-client-theme-v2'),'light');
 h.change('dark');h.system(true);assert.equal(h.root['data-santino-theme'],'dark');
 h.storage('auto');assert.equal(h.root['data-santino-theme'],'light');assert.equal(h.select.value,'auto');
 const next=harness({saved:'dark',systemLight:true});assert.equal(next.root['data-santino-theme'],'dark');
});
test('disabled storage still defaults dark and accepts manual selection',()=>{
 const h=harness({blocked:true,systemLight:true});assert.equal(h.root['data-santino-theme'],'dark');h.change('light');assert.equal(h.root['data-santino-theme'],'light');
});

test('first visit defaults to dark regardless of device; explicit preferences persist',()=>{
 const h=harness({saved:null,systemLight:true});
 assert.equal(h.root['data-santino-theme'],'dark');assert.equal(h.meta.content,'#100c09');
 assert.equal(h.select.value,'dark');h.system(false);assert.equal(h.root['data-santino-theme'],'dark');
 h.change('light');assert.equal(h.stored.get('santino-client-theme-v2'),'light');
 assert.equal(harness({saved:'light',systemLight:false}).root['data-santino-theme'],'light');
 h.change('auto');assert.equal(h.root['data-santino-theme'],'dark');h.system(true);
 assert.equal(h.root['data-santino-theme'],'light');
 h.storage(null);assert.equal(h.root['data-santino-theme'],'dark');
});

test('about content is first, with booking sections and links intact',()=>{
 const service=page.indexOf('<section id="servicios"'), booking=page.indexOf('<section id="reservar"'),
 about=page.indexOf('<section id="nosotros"'), location=page.indexOf('<section id="ubicacion"');
 const history=page.indexOf('<section id="mp-history"');
 assert.ok(about>=0&&history>about&&service>history&&booking>service&&location>booking);
 assert.match(page,/<span>Reservar turno<\/span>/);
 for(const id of ['form-reserva','btn-reservar','btn-ir-agenda','btn-ir-ubicacion'])assert.ok(page.includes('id="'+id+'"'),id);
});

test('critical light text and action colors meet contrast targets',()=>{
 const css=page.match(/<style id="santino-theme-style">([\s\S]*?)<\/style>/)[1];
 const luminance=hex=>{let v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4);return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2]};
 const ratio=(a,b)=>{let [x,y]=[luminance(a),luminance(b)].sort((a,b)=>a-b);return (y+0.05)/(x+0.05)};
 for(const bg of ['#d9dddf','#e5e8ea','#dfe3e5','#eaf5d1'])assert.ok(ratio('#365600',bg)>=4.5);
 assert.ok(ratio('#111111','#b5e928')>=4.5);
 assert.ok(ratio('#687277','#d9dddf')>=3);
 assert.ok(css.includes('#234b91'));
 assert.ok(css.includes('2px solid #111'));
});
