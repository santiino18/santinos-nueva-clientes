import assert from 'node:assert/strict';
import vm from 'node:vm';
import {test} from 'node:test';
import {register} from 'node:module';
import {readFileSync} from 'node:fs';
import {fastPaymentUX} from '../payment-ux.js';
import {reduceClientLoad} from '../client-load.js';
import {readableUI} from '../readable-ui.js';
import {paymentRedirectUI} from '../payment-redirect.js';
import {holidayClientUI} from '../holiday-client.js';
register('./html-loader.mjs',import.meta.url);
const {default:worker}=await import('../worker.js');
const source=readFileSync(new URL('../clientes-horarios.html',import.meta.url),'utf8');
const old=paymentRedirectUI(readableUI(reduceClientLoad(fastPaymentUX(source))));
const html=holidayClientUI(old);
const closures=[
 ['2026-12-31','Fin de año'],['2027-01-01','Año Nuevo'],['2027-01-02','Día posterior a Año Nuevo'],
 ['2027-01-06','Reyes'],['2027-01-07','Día posterior a Reyes']
].map(([day,reason])=>({day,reason}));
function make(){
 const elements=new Map(),pills=[];
 const mk=()=>({hidden:true,textContent:'',children:[],append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items}});
 const el=id=>{if(!elements.has(id))elements.set(id,mk());return elements.get(id)};
 const campoDia={value:'2026-12-31',dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}};
 const ctx=vm.createContext({datosAgenda:{today:'2026-12-31',maxDate:'2027-01-15',closures:[...closures]},campoDia,ultimaFechaProcesada:'',document:{getElementById:el,createElement:mk,createTextNode:s=>s},renderizarPildorasDias:days=>pills.push(days.map(d=>d.toISOString().slice(0,10))),sincronizarPildorasDias(){},formatearFechaLarga:d=>d.toISOString().slice(0,10),Date,JSON,Array,String});
 const begin=html.indexOf('function formatearISO('),end=html.indexOf('      function cierreBarra(',begin);
 assert.ok(begin>=0&&end>begin);
 vm.runInContext(html.slice(begin,end),ctx);
 return {ctx,el,campoDia,pills};
}
test('quick dates skip holidays, following days, and regular Sunday/Monday closures',()=>{
 const {ctx}=make();
 const open=ctx.obtenerProximosDiasAbiertos(3).map(d=>ctx.formatearISO(d));
 assert.deepEqual([...open],['2027-01-05','2027-01-08','2027-01-09']);
 for(const row of closures)assert.equal(ctx.esDiaAbierto(ctx.parsearISO(row.day)),false,row.day);
 assert.equal(ctx.esDiaAbierto(ctx.parsearISO('2027-01-03')),false);
 assert.equal(ctx.esDiaAbierto(ctx.parsearISO('2027-01-05')),true);
});
test('initial selection advances to open day, deliberate holiday selection stays marked and explained',()=>{
 const {ctx,el,campoDia,pills}=make();
 ctx.syncClosureCalendar(true);
 assert.equal(campoDia.value,'2027-01-05');
 assert.equal(el('closure-details').hidden,false);
 assert.equal(el('closure-list').children.length,closures.length);
 assert.equal(pills.length,1);
 campoDia.value='2027-01-06';campoDia.dataset.userChanged='1';ctx.syncClosureCalendar(true);assert.equal(campoDia.value,'2027-01-06');
 ctx.showSelectedClosure(ctx.parsearISO(campoDia.value));
 assert.equal(campoDia.attrs['aria-invalid'],'true');
 assert.match(el('closure-selected').textContent,/Reyes/);
 ctx.showSelectedClosure(ctx.parsearISO('2027-01-08'));
 assert.equal(el('closure-selected').hidden,true);assert.equal(campoDia.attrs['aria-invalid'],undefined);
});
test('new server closure supersedes stale calendar; all-closed horizon terminates normally',()=>{
 const {ctx}=make();
 assert.equal(ctx.registerServerClosure(ctx.parsearISO('2027-01-05'),'Cierre confirmado'),true);
 assert.equal(ctx.esDiaAbierto(ctx.parsearISO('2027-01-05')),false);
 ctx.datosAgenda.maxDate='2027-01-07';
 assert.equal(ctx.obtenerProximosDiasAbiertos(3).length,0);
});
test('actual worker retains all features, blocks fresh holiday submission and displays authoritative closures',async()=>{
 assert.notEqual(html,old);assert.equal(holidayClientUI(html),html);
 assert.equal(holidayClientUI('<html/>'),'<html/>');
 const response=await worker.fetch(new Request('https://client.example/'),{});
 assert.equal(response.status,200);
 const page=await response.text();
 for(const marker of ['santino-closure-style','closure-details','closure-selected','if(!esDiaAbierto(fecha)&&!retryRequest)','registerServerClosure','dateRangeChanged','santino-redirect-style','santino-readable-ui','santino-fast-payment-style','DETALLES DE MI RESERVA','id="opiniones"','/api/mp/start','/api/request'])assert.ok(page.includes(marker),marker);
 for(const m of page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim()&&!m[0].startsWith('<script type="application/ld+json"'))new vm.Script(m[1]);
});
