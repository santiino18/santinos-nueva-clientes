import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const { allowedRoute } = await import(new URL("../routing.js", import.meta.url));
const { serveAsset } = await import(new URL("../assets.js", import.meta.url));

const html = readFileSync(new URL("../clientes-horarios.html", import.meta.url), "utf8");
const routingSrc = readFileSync(new URL("../routing.js", import.meta.url), "utf8");
const wranglerRaw = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");

// 1. wrangler.jsonc invariants & secret check
{
  const stripJsonc = (s) => s.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  const cfg = JSON.parse(stripJsonc(wranglerRaw));
  assert.ok(cfg.compatibility_flags?.includes("fetch_redirect_error"), "Missing fetch_redirect_error");
  assert.equal(cfg.keep_vars, true, "Missing keep_vars: true");
  assert.ok(!/APP_USR-|xkeysib-|BEGIN PRIVATE KEY/i.test(wranglerRaw), "Secret leaked in wrangler.jsonc");
  console.log("PASS: wrangler.jsonc invariants");
}

// 2. Routing, CSP and brand assets
{
  assert.equal(allowedRoute("client", "/api/mp/cancel", "POST"), true);
  assert.equal(allowedRoute("client", "/api/booking", "POST"), true);
  assert.equal(allowedRoute("client", "/api/calendar.ics", "GET"), true);
  assert.equal(allowedRoute("client", "/api/mp/webhook", "POST"), false);
  assert.ok(routingSrc.includes("Content-Security-Policy"), "Missing CSP header");
  assert.ok(!routingSrc.includes("unsafe-eval"), "CSP must not allow unsafe-eval");

  for (const path of ["/assets/logo.jpg", "/assets/salon.jpg"]) {
    const res = serveAsset(path, "GET");
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("Content-Type"), "image/jpeg");
    const buf = new Uint8Array(await res.arrayBuffer());
    assert.equal(buf[0], 0xff);
    assert.equal(buf[1], 0xd8);
  }
  console.log("PASS: routing, CSP and assets");
}

// 3. Static checks on clientes-horarios.html
{
  assert.ok(!/APP_USR-|xkeysib-|BEGIN PRIVATE KEY/i.test(html), "Secret leaked in clientes-horarios.html");
  assert.ok(html.includes('id="mp-cal-apple"') && html.includes('id="mp-cal-google"'), "Calendar options must include Apple & Google");
  assert.ok(!/outlook|yahoo\s*calendar/i.test(html), "Only Apple & Google Calendar should be offered");
  assert.ok(html.includes("prefers-reduced-motion"), "Must respect prefers-reduced-motion");
  console.log("PASS: HTML integrity & reduced motion");
}

// 3b. Sobre nosotros editorial section checks
{
  assert.ok(html.includes('id="nosotros"'), "Missing #nosotros section");
  assert.ok(html.includes('id="btn-ir-nosotros"'), "Missing hero anchor #btn-ir-nosotros");
  assert.ok(html.includes('id="btn-nosotros-reservar"'), "Missing #btn-nosotros-reservar CTA");
  assert.ok(html.includes('src="/assets/logo.jpg"'), "Missing official logo /assets/logo.jpg");
  assert.ok(html.includes('src="/assets/salon.jpg"'), "Missing salon photo /assets/salon.jpg");
  assert.ok(
    html.includes("En Santino’s creemos que un corte es parte de tu identidad. Combinamos precisión, estilo y atención personalizada para que encuentres el look que va con vos."),
    "Missing exact base copy paragraph 1"
  );
  assert.ok(
    html.includes("Desde fades y mullets hasta barba y mechas, elegí tu servicio y reservá con nuestro equipo en Av. Pellegrini 1648, Rosario."),
    "Missing exact base copy paragraph 2"
  );
  const aboutStart = html.indexOf('id="nosotros"');
  const aboutEnd = html.indexOf('id="servicios"', aboutStart);
  assert.ok(aboutStart > 0 && aboutEnd > aboutStart, "Could not bound #nosotros section");
  const aboutSlice = html.slice(aboutStart, aboutEnd);
  assert.ok(!/premiad|galardon|\+\d+\s*clientes|\d+\s*a[ñn]os de experiencia|desde 20\d{2}/i.test(aboutSlice), "No invented awards, years, or client counts allowed");
  for (const sid of ["taper", "mullet", "barba", "mechas"]) {
    assert.ok(aboutSlice.includes(`data-about-service="${sid}"`), `Missing lookbook tile for ${sid}`);
  }
  assert.ok(html.includes('id="sobre-nosotros-style"') && html.includes('id="sobre-nosotros-js"'), "Missing scoped style/script for #nosotros");
  assert.ok(!/2756955|275-6955|275\s+6955/.test(html), "Old WhatsApp number must not appear in clientes-horarios.html");
  console.log("PASS: Sobre nosotros section integrity, exact copy, and zero old phone refs");
}

// 4. Isolated execution of mpShow state rendering logic extracted from clientes-horarios.html
{
  const startMarker = "function mpShow(r,scroll=false,allowCelebrate=true){";
  const endMarker = "      async function mpCheck(";
  const i0 = html.indexOf(startMarker);
  const i1 = html.indexOf(endMarker, i0);
  assert.ok(i0 > 0 && i1 > i0, "Could not locate mpShow function in clientes-horarios.html");
  const mpShowCode = html.slice(i0, i1);

  const elements = new Map();
  const makeEl = (id) => {
    const classes = new Set();
    return {
      id,
      hidden: true,
      disabled: false,
      textContent: "",
      href: "",
      dataset: {},
      offsetWidth: 0,
      attrs: {},
      classList: {
        add: (...cs) => cs.forEach((c) => classes.add(c)),
        remove: (...cs) => cs.forEach((c) => classes.delete(c)),
        contains: (c) => classes.has(c)
      },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      removeAttribute(k) { delete this.attrs[k]; if (k === "href") this.href = ""; },
      scrollIntoView() {}
    };
  };
  const mpEl = (id) => {
    if (!elements.has(id)) elements.set(id, makeEl(id));
    return elements.get(id);
  };

  let storedState = null;
  const ctx = vm.createContext({
    mpCurrentData: null,
    mpLookup: "",
    mpLastPhase: "",
    mpLastLookup: "",
    mpPollMode: "mp",
    mpReturnHint: "",
    mpPollStart: Date.now(),
    mpCancelling: false,
    mpRevealTimer: null,
    MP_WA_PHONE: "5493416806705",
    movimiento: { matches: false },
    mpEl,
    mpIsHex64: (v) => typeof v === "string" && /^[a-f0-9]{64}$/.test(v),
    mpReadStore: () => storedState,
    mpWriteStore: (obj) => { storedState = obj; },
    mpSafeLink: (v) => (typeof v === "string" && v.startsWith("https://www.mercadopago.com.ar/checkout/") ? v : null),
    mpRenderTicket: () => {},
    mpReasonText: (d) => d || "rechazado",
    mpCalendarLinks: (r) => ({ google: "https://calendar.google.com/calendar/render?x=1", apple: "/api/calendar.ics?turno=" + r.lookup }),
    mpUpdateGuard: () => {},
    setTimeout: () => 0,
    encodeURIComponent,
    Date,
    String
  });
  vm.runInContext(mpShowCode, ctx);

  const lookup = "a".repeat(64);

  // Case A: Live confirmed booking -> "¡TU TURNO ESTÁ CONFIRMADO!", email pill only if email_sent === true
  ctx.mpShow({ payment: "paid", mode: "live", booking: "booked", lookup, customer: "Tomás", service: "Corte", email_sent: false }, false, true);
  assert.equal(mpEl("mp-result").dataset.phase, "success");
  assert.equal(mpEl("mp-title").textContent, "¡TU TURNO ESTÁ CONFIRMADO!");
  assert.equal(mpEl("mp-mail-pill").hidden, true, "Email pill must stay hidden when email_sent=false");
  assert.equal(mpEl("mp-cal-btn").hidden, false);
  assert.equal(mpEl("mp-view-btn").hidden, false);
  assert.equal(mpEl("mp-maps-btn").hidden, false);

  ctx.mpShow({ payment: "paid", mode: "live", booking: "booked", lookup, customer: "Tomás", service: "Corte", email_sent: true }, false, true);
  assert.equal(mpEl("mp-mail-pill").hidden, false, "Email pill must show when email_sent=true");

  // Case B: Isolated test_paid with booking="cancelled" -> sandbox banner, NO real turn or email claims, NOT review
  storedState = null;
  ctx.mpLastPhase = "";
  ctx.mpShow({ payment: "test_paid", mode: "test", booking: "cancelled", lookup, customer: "Tester", service: "Barba", email_sent: false }, false, true);
  assert.equal(mpEl("mp-result").dataset.phase, "success");
  assert.equal(mpEl("mp-title").textContent, "Simulación de pago aprobada");
  assert.equal(mpEl("mp-result-test").hidden, false);
  assert.equal(mpEl("mp-mail-pill").hidden, true);
  assert.equal(mpEl("mp-cal-btn").hidden, true);
  assert.equal(mpEl("mp-view-btn").hidden, true);
  assert.equal(mpEl("mp-maps-btn").hidden, true);
  assert.equal(mpEl("mp-secondary-row").hidden, true);
  assert.ok(mpEl("mp-message").textContent.includes("no se ocupó la agenda de producción"));

  // Case C: Late payment conflict / manual review
  storedState = null;
  ctx.mpLastPhase = "";
  ctx.mpShow({ payment: "review", mode: "live", booking: "expired", detail: "pago_tardio_horario_ocupado", lookup, service: "Corte" }, false, true);
  assert.equal(mpEl("mp-result").dataset.phase, "review");
  assert.equal(mpEl("mp-title").textContent, "Estamos revisando tu reserva");
  assert.ok(mpEl("mp-reason").textContent.includes("No se superpusieron turnos"));
  assert.equal(mpEl("mp-wa-btn").hidden, false);

  console.log("PASS: mpShow states (live confirmed, isolated test_paid, manual review)");
}

console.log("\nALL CLIENT TESTS PASSED!");
