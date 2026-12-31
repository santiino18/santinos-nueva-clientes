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
 for(const id of ['santino-theme-style','santino-theme-js','santino-theme-select','mp-history-empty','form-reserva','btn-reservar','opiniones','mp-result'])assert.equal(page.split('id="'+id+'"').length,2,id);
 for(const id of ['santino-ai','sg-dialog'])assert.ok(!page.includes('id="'+id+'"'));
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
test('disabled storage still follows system and accepts manual selection',()=>{
 const h=harness({blocked:true,systemLight:true});assert.equal(h.root['data-santino-theme'],'light');h.change('dark');assert.equal(h.root['data-santino-theme'],'dark');
});

test('first visit defaults to light even when the device uses dark mode',()=>{
 const h=harness({saved:null,systemLight:false});
 assert.equal(h.root['data-santino-theme'],'light');
 assert.equal(h.select.value,'light');
 h.system(false);assert.equal(h.root['data-santino-theme'],'light');
 h.change('dark');assert.equal(h.root['data-santino-theme'],'dark');
 h.change('auto');assert.equal(h.root['data-santino-theme'],'dark');
});

test('booking is prominent before optional about content, with all sections and links intact',()=>{
 const service=page.indexOf('<section id="servicios"'), booking=page.indexOf('<section id="reservar"'),
 about=page.indexOf('<section id="nosotros"'), location=page.indexOf('<section id="ubicacion"');
 assert.ok(service>=0&&booking>service&&about>booking&&location>about);
 assert.match(page,/<span>Reservar turno<\/span>/);
 for(const id of ['form-reserva','btn-reservar','btn-ir-nosotros','btn-ir-ubicacion'])assert.ok(page.includes('id="'+id+'"'),id);
});
