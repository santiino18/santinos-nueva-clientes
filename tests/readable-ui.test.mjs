import assert from 'node:assert/strict';
import vm from 'node:vm';
import {test} from 'node:test';
import {register} from 'node:module';
import {readFileSync} from 'node:fs';
import {readableUI,readableStyle} from '../readable-ui.js';
register('./html-loader.mjs',import.meta.url);
const {default:worker}=await import('../worker.js');
const html=readFileSync(new URL('../clientes-horarios.html',import.meta.url),'utf8');
test('readability patch changes CSS only and preserves all original booking and payment code',()=>{
 const out=readableUI(html);
 assert.equal(out.replace(readableStyle+'\n',''),html);
 assert.equal(readableUI(out),out);
 assert.equal(readableUI('<html/>'),'<html/>');
 assert.match(out,/<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"/);
 assert.doesNotMatch(out,/user-scalable=no|maximum-scale=1(?:\.0)?(?:[,"\s])/);
});
test('relative font scale and readable controls cover catalog, agenda, payments, guide, AI and reviews',()=>{
 for(const selector of ['.section-desc','.visual-service-desc','.step-label','.day-pill','.slot-btn','.barber-card small','.dark-input','.mp-ticket-val','.mp-lead','.mp-btn','.whatsapp-bubble pre','#sg-copy','#sg-panel button','.sai-msg','.sai-send','.rv-card p','.rv-button','footer']){
  assert.ok(readableStyle.includes(selector),selector);
 }
 assert.match(readableStyle,/html\s*\{font-size:112\.5%/);
 assert.match(readableStyle,/html body\s*\{font-size:1rem/);
 assert.match(readableStyle,/min-height:46px/);
 assert.doesNotMatch(readableStyle,/zoom:|text-size-adjust:\s*none|overflow:\s*hidden/);
});
test('narrow screens reflow fields, price, reservation bar, payment ticket and guide actions',()=>{
 assert.match(readableStyle,/@media\(max-width:390px\)/);
 assert.match(readableStyle,/\.day-pills,\.slots-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(readableStyle,/\.mp-ticket-row\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
 assert.match(readableStyle,/#sg-controls\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(readableStyle,/\.fixed-bottom-bar\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
 assert.match(html,/new ResizeObserver\(sincronizarAlturaBarra\)/);
});
test('actual client worker returns readable UI with all previous improvements, scripts remain valid',async()=>{
 const r=await worker.fetch(new Request('https://client.example/'),{});
 const page=await r.text();
 assert.equal(r.status,200);
 assert.equal(page.match(/id="santino-readable-ui"/g).length,1);
 assert.ok(!page.includes('id="santino-guide-style"'));
 for(const marker of ['id="opiniones"','santino-fast-payment-style','DETALLES DE MI RESERVA','santinoAgendaInflight','/api/mp/start','/api/request','/api/mp/cancel'])assert.ok(page.includes(marker),marker);
 for(const id of ['sg-dialog','sg-help','santino-guide-js','santino-ai','sai-trigger','santino-ai-js'])assert.ok(!page.includes('id="'+id+'"'),id);
 assert.equal((await worker.fetch(new Request('https://client.example/api/ai',{method:'POST'}),{})).status,404);
 for(const m of page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim()&&!m[0].startsWith('<script type="application/ld+json"'))new vm.Script(m[1]);
});
