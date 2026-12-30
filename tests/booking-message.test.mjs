import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {formatBookingMessage,useBookingMessage} from '../booking-message.js';
const html=readFileSync(new URL('../clientes-horarios.html',import.meta.url),'utf8');
const r={service:'Taper Fade',barber:'Lautaro',day:'2026-12-30',start:1050,price:20000,min:40,reference:'demo-reference'};
test('exact approved WhatsApp template, including blank lines and emojis',()=>{
  assert.equal(formatBookingMessage(r,'Santino'),[
    '¡Hola, Santino’s! 💈','Reservé un turno a través de la web.','','📋 *DETALLES DE MI RESERVA*','',
    'Cliente: Santino','Servicio: Taper Fade','Barbero: Lautaro','Fecha: miércoles 30 de diciembre','Horario: 17:30 hs',
    'Duración: 40 minutos','Importe a pagar en el local: $20.000','','Quisiera consultar el importe o modificar mi reserva. ¡Gracias! ✂️','','Referencia de reserva: demo-reference'
  ].join('\n'));
});
test('server response governs service, assigned barber, date, amount, duration and reference',()=>{
  const msg=formatBookingMessage({...r,customer:'Cliente de prueba',service:'Mullet Moderno',barber:'Nicolás',day:'2027-01-02',start:660,price:24000,min:50,reference:'another-demo'},'fallback');
  for(const expected of ['Cliente: Cliente de prueba','Servicio: Mullet Moderno','Barbero: Nicolás','Fecha: sábado 2 de enero','Horario: 11:00 hs','Duración: 50 minutos','Importe a pagar en el local: $24.000','Referencia de reserva: another-demo'])assert.ok(msg.includes(expected),expected);
  assert.equal(decodeURIComponent(encodeURIComponent(msg)),msg);
  assert.ok(!msg.includes('demo-reference'));
});
test('only local-booking message is replaced; original payment and request calls are preserved',()=>{
  const out=useBookingMessage(html);
  assert.notEqual(out,html);assert.equal(useBookingMessage(out),out);
  assert.equal(useBookingMessage('<html/>'),'<html/>');
  assert.ok(!out.includes('Envié esta solicitud de turno:'));
  assert.ok(out.includes("const r=await api('/api/request',{...payload,request_id:retryRequest.id});retryRequest=null;"));
  assert.ok(out.includes("const r=await api('/api/mp/start',{...payload,request_id:retryRequest.id});"));
  assert.ok(out.includes("linkAbrirWhatsapp.href='https://wa.me/'+TELEFONO_BARBERIA+'?text='+encodeURIComponent(mensaje);"));
  assert.ok(out.includes('const texto = previewWhatsapp.dataset.waMessage || previewWhatsapp.textContent;'));
  // Verify all existing inline scripts still parse after the injection.
  for(const script of out.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)){
    if(script[1].trim()&&!script[0].startsWith('<script type="application/ld+json"'))assert.doesNotThrow(()=>new vm.Script(script[1]));
  }
  assert.ok(out.includes('turnLink.hidden=!mpIsHex64(r.lookup)'));
});
test('the served worker contains the new template and no legacy WhatsApp request',async()=>{
  const {register}=await import('node:module');
  register('./html-loader.mjs', import.meta.url);
  const {default:worker}=await import('../worker.js');
  const res=await worker.fetch(new Request('https://client.example/'),{});
  assert.equal(res.status,200);
  const page=await res.text();
  assert.ok(page.includes('📋 *DETALLES DE MI RESERVA*'));
  assert.ok(page.includes('Quisiera consultar el importe o modificar mi reserva. ¡Gracias! ✂️'));
  assert.ok(!page.includes('Envié esta solicitud de turno:'));
  assert.ok(!page.includes('id="sg-dialog"')&&page.includes('id="opiniones"'));
});
