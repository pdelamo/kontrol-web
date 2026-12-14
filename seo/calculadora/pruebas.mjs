// Las cuentas de la calculadora de escandallo. Desde la raíz del repo:  node seo/calculadora/pruebas.mjs
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

const C = createRequire(import.meta.url)("../../web/calculadora-escandallo/cuentas.js");
const aqui = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const n = (t) => C.leer(t).v;
const coste = (cant, u, precio) => C.costeIngrediente(n(cant), u, n(precio));
const ing = (cantidad, unidad, precio, nombre = "x") => ({ nombre, cantidad, unidad, precio });
const plato = (extra) => ({ ...C.vacio(), raciones: "1", lineas: [], ...extra });
const llano = (t) => t.replace(/ /g, " ");

test("lee los números como se escriben aquí", () => {
  const casos = { "9,50": 9500000n, "9.50": 9500000n, "1.250,50": 1250500000n, "1,250.50": 1250500000n, "2.950": 2950000000n,
    "0.500": 500000n, ",5": 500000n, "12 €": 12000000n, "10%": 10000000n, " 3 ": 3000000n, "1 250,5": 1250500000n, "0": 0n, "0,0005": 500n };
  for (const [t, v] of Object.entries(casos)) assert.equal(C.leer(t).v, v, t);
  for (const t of ["a", "1/2", "-3", "1,2,3", "3 kg", ".", "1e3", "12345678901"]) assert.equal(C.leer(t).estado, "malo", t);
  for (const t of ["", "  ", null, undefined, "€"]) assert.equal(C.leer(t).estado, "vacio");
});

test("convierte las unidades", () => {
  assert.equal(coste("360", "g", "2,50"), 90n);
  assert.equal(coste("0,36", "kg", "2,50"), 90n);
  assert.equal(coste("100", "ml", "8"), 80n);
  assert.equal(coste("0,1", "l", "8"), 80n);
  assert.equal(coste("3", "ud", "0,25"), 75n);
  assert.deepEqual(C.hermanas("ml"), ["l", "ml"]);
});

test("al céntimo, sin restos de coma flotante", () => {
  assert.equal(coste("1", "ud", "1,005"), 101n);            // en coma flotante, Math.round(1.005 * 100) da 100
  assert.equal(coste("3", "ud", "0,1"), 30n);               // 0.1 * 3 = 0.30000000000000004
  assert.equal(coste("1,1", "kg", "1,1"), 121n);
  assert.equal(coste("35", "g", "0,29"), 1n);
  const r = C.calcular(plato({ lineas: Array.from({ length: 10 }, () => ing("1", "ud", "0,10")) }));
  assert.equal(r.plato.total, 100n);
});

test("las unidades grandes y las pequeñas dan siempre lo mismo", () => {
  for (let g = 1; g < 4000; g += 37) for (const p of ["0,99", "2,5", "18", "47,35"]) {
    const kg = String(g / 1000).replace(".", ",");
    assert.equal(coste(String(g), "g", p), coste(kg, "kg", p), `${g} g a ${p}`);
    assert.equal(coste(String(g), "ml", p), coste(kg, "l", p), `${g} ml a ${p}`);
  }
});

test("el ejemplo sale redondo", () => {
  const r = C.calcular(C.ejemplo());
  assert.equal(r.bases.b1.total, 540n);
  assert.equal(r.bases.b1.precio, 180n);
  assert.deepEqual(r.plato.lineas.map((l) => l.coste), [90n, 720n, 270n, 80n, 40n]);
  assert.equal(r.plato.total, 1200n);
  assert.equal(r.racion, 300n);
  assert.deepEqual(r.venta, { conIva: 1100n, sinIva: 1000n, iva: 100n, deja: 700n, margen: 7000n });
  assert.deepEqual(r.recomendado, { conIva: 1320n, sinIva: 1200n });
});

test("el texto de «Cómo hacer un escandallo» dice los mismos números que el ejemplo", () => {
  const e = C.ejemplo(), r = C.calcular(e), t = aqui("./textos.md");
  const cifras = [r.bases.b1.total, r.bases.b1.precio, r.plato.lineas[2].coste, r.plato.total, r.racion, r.venta.conIva, r.venta.sinIva, r.venta.deja]
    .map((x) => llano(C.euros(x))).concat(llano(C.tanto(r.venta.margen)), e.raciones + " raciones", "360 g de arroz", "400 g de gambas", "100 ml de aceite", "un limón", "1,5 litros", "salen 3 litros");
  for (const c of cifras) assert.ok(t.includes(c), "no sale «" + c + "»");
});

test("una base pasa su coste al plato, en su unidad o en la pequeña", () => {
  const b = { id: "b1", nombre: "Salsa", salen: "750", unidad: "ml", lineas: [ing("1", "l", "7,50")] };
  const con = (cantidad, unidad) => C.calcular(plato({ bases: [b], lineas: [{ base: "b1", cantidad, unidad }] }));
  assert.equal(con("750", "ml").plato.total, 750n);
  assert.equal(con("0,75", "l").plato.total, 750n);
  assert.equal(con("50", "ml").plato.total, 50n);
  assert.equal(con("50", "ml").bases.b1.precio, 1000n);     // 10,00 € el litro
  // Con toda la base en el plato, el coste es el de la base entera, aunque el precio por litro no sea exacto
  const tres = { ...b, salen: "3", unidad: "l", lineas: [ing("1", "ud", "1")] };
  assert.equal(C.calcular(plato({ bases: [tres], lineas: [{ base: "b1", cantidad: "3", unidad: "l" }] })).plato.total, 100n);
});

test("si sube un ingrediente del fondo, sube el plato", () => {
  const e = C.ejemplo();
  e.bases[0].lineas[0].precio = "7,50";                     // +3,00 € en el fondo; el plato lleva la mitad
  const r = C.calcular(e);
  assert.equal(r.plato.total, 1350n);
  assert.equal(r.racion, 338n);
});

test("con algo por poner no se enseña un margen que no es", () => {
  const falta = (cambio) => { const e = C.ejemplo(); cambio(e); return C.calcular(e); };
  for (const r of [falta((e) => { e.lineas[1].precio = ""; }), falta((e) => { e.lineas[1].cantidad = "0"; }), falta((e) => { e.bases[0].salen = ""; }),
    falta((e) => { e.bases[0].lineas[0].precio = "x"; }), falta((e) => { e.raciones = "0"; }), falta((e) => { e.raciones = ""; }), falta((e) => { e.iva = ""; })]) {
    assert.equal(r.venta, undefined); assert.equal(r.recomendado, undefined);
  }
  assert.equal(falta((e) => { e.lineas[1].precio = ""; }).racion, 120n);      // lo que hay, «de momento»
  assert.ok(falta((e) => { e.lineas.push(ing("", "g", "", "")); }).venta);     // una línea vacía no estorba
  assert.ok(falta((e) => { e.lineas.push(ing("1", "ud", "0", "Agua")); }).venta); // gratis vale: cero no es vacío
  const v = C.calcular(C.vacio()); assert.equal(v.racion, null); assert.equal(v.venta, undefined);
});

test("si se vende por debajo de lo que cuesta, lo dice en negativo", () => {
  const e = C.ejemplo(); e.carta = "2,20";
  const r = C.calcular(e);
  assert.equal(r.venta.sinIva, 200n); assert.equal(r.venta.deja, -100n); assert.equal(r.venta.margen, -5000n);
});

test("IVA y margen raros", () => {
  const con = (x) => C.calcular({ ...C.ejemplo(), ...x });
  assert.equal(con({ iva: "0" }).venta.sinIva, 1100n);
  assert.equal(con({ iva: "21", carta: "12,10" }).venta.sinIva, 1000n);
  assert.equal(con({ iva: "150" }).iva, "malo");
  assert.equal(con({ objetivo: "100" }).recomendado, undefined);
  assert.equal(con({ objetivo: "0" }).recomendado.sinIva, 300n);
  assert.equal(con({ objetivo: "72,5" }).recomendado.conIva, 1200n);
});

test("el precio recomendado deja siempre ese margen, y con un céntimo menos no", () => {
  for (let c = 1n; c < 3000n; c += 13n) for (const m of ["0", "50", "65", "70", "72,5", "80", "95"]) for (const iva of ["0", "4", "10", "21"]) {
    const o = n(m), i = n(iva), p = C.precioPara(c, o, i);
    const llega = (neto) => neto > 0n && (neto - c) * 100000000n >= o * neto;
    assert.ok(llega(p.sinIva), `${c} ${m} ${iva}`);
    assert.ok(!llega(C.sinIva(p.conIva - 1n, i)), `sobra: ${c} ${m} ${iva}`);
  }
});

test("los números se escriben como aquí", () => {
  assert.equal(llano(C.euros(123456789n)), "1.234.567,89 €");
  assert.equal(llano(C.euros(5n)), "0,05 €");
  assert.equal(llano(C.euros(-105n)), "−1,05 €");
  assert.equal(llano(C.tanto(7000n)), "70 %");
  assert.equal(llano(C.tanto(7273n)), "72,73 %");
});

test("la página no manda nada a ningún sitio", () => {
  for (const f of ["cuentas.js", "calculadora.js"])
    assert.doesNotMatch(aqui("../../web/calculadora-escandallo/" + f), /fetch\(|XMLHttp|sendBeacon|WebSocket|new Image|https?:\/\/(?!www\.w3\.org)/, f);
  assert.doesNotMatch(aqui("./herramienta.html"), /<form|type="email"|https?:\/\//);
});

test("la página construida está al día y en el sitemap", () => {
  const p = aqui("../../web/calculadora-escandallo/index.html");
  assert.ok(p.replace(/\r/g, "").includes(aqui("./herramienta.html").replace(/\r/g, "").trim()), "vuelve a pasar seo/construir.py");
  assert.ok(aqui("../../web/sitemap.xml").includes("https://kontrolapp.es/calculadora-escandallo/"));
  const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(p)[1])["@graph"];
  assert.deepEqual(ld.map((x) => x["@type"]), ["WebApplication", "BreadcrumbList", "FAQPage"]);
  for (const q of ld[2].mainEntity) assert.ok(p.includes("<summary>" + q.name) && p.includes(q.acceptedAnswer.text));
});
