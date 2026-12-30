import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
import {CATALOG_ORDER,prioritizeCatalog} from '../catalog-order.js';
register('./html-loader.mjs',import.meta.url);
const {default:worker}=await import('../worker.js');
const html=readFileSync(new URL('../clientes-horarios.html',import.meta.url),'utf8');
const ordered=prioritizeCatalog(html);
const labels=s=>[...s.matchAll(/<label class="visual-service-card" for="opcion-([a-z]+)"[\s\S]*?<\/label>/g)];
const inputs=s=>[...s.matchAll(/<input class="service-choice" type="radio" name="servicio" id="opcion-([a-z]+)" value="\1"(?: checked)? \/>/g)];
test('Youth styles first, barba next-to-last and clásico last, with correct radio pairing',()=>{
 assert.deepEqual(CATALOG_ORDER,['mullet','taper','crop','buzz','mechas','combo','barba','corte']);
 assert.deepEqual(labels(ordered).map(m=>m[1]),CATALOG_ORDER);
 assert.deepEqual(inputs(ordered).map(m=>m[1]),CATALOG_ORDER);
 assert.equal(inputs(ordered).filter(m=>m[0].includes(' checked')).length,1);
 assert.match(inputs(ordered)[0][0],/opcion-mullet[^>]* checked/);
 for(const original of labels(html))assert.equal(labels(ordered).find(m=>m[1]===original[1])[0],original[0]);
});
test('Default selection, price and duration are consistent without changing checkout/draft flow',()=>{
 assert.match(ordered,/id="barra-servicio">Mullet Moderno<\/span>/);
 assert.match(ordered,/id="resumen-servicio">Mullet Moderno<\/strong>/);
 assert.match(ordered,/id="resumen-duracion">50 min<\/span>/);
 assert.match(ordered,/id="resumen-precio">\$ 24\.000<\/span>/);
 assert.match(ordered,/seleccionarServicio\(inicial \? inicial.value : 'mullet', false\)/);
 assert.match(ordered,/let servicioSeleccionado = 'mullet';/);
 const oldFlow=html.slice(html.indexOf('const MP_STORE_KEY'),html.indexOf('function seleccionarServicio('));
 const newFlow=ordered.slice(ordered.indexOf('const MP_STORE_KEY'),ordered.indexOf('function seleccionarServicio('));
 assert.equal(newFlow.replace("let servicioSeleccionado = 'mullet';","let servicioSeleccionado = 'corte';"),oldFlow);
});
test('Unknown markup fails open and second pass is safe',()=>{
 assert.equal(prioritizeCatalog('<html></html>'),'<html></html>');
 assert.equal(prioritizeCatalog(ordered),ordered);
 const changed=html.replace('id="opcion-mullet"','id="opcion-x"');
 assert.equal(prioritizeCatalog(changed),changed);
});
test('Actual Worker returns priorities alongside reviews without guide',async()=>{
 const r=await worker.fetch(new Request('https://client.example/'),{});
 assert.equal(r.status,200);
 const page=await r.text();
 assert.deepEqual(labels(page).map(m=>m[1]),CATALOG_ORDER);
 assert.doesNotMatch(page,/id="sg-dialog"/);assert.match(page,/id="opiniones"/);
});
