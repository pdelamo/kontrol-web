/* LAS CUENTAS DE LA CALCULADORA DE ESCANDALLO. Sin pantalla: solo números, para poder probarlas
   (node seo/calculadora/pruebas.mjs).
   · Todo en enteros (BigInt): una cantidad o un precio son millonésimas, y el dinero, céntimos. Así no hay
     «0,30000000000000004» ni un céntimo que baila.
   · Cada línea se redondea al céntimo y el total es la suma de lo que se ve, como en la app de Kontrol:
     quien lo repase con la calculadora del móvil tiene que llegar al mismo número.
   · Se paga lo que se compra: la cantidad es la de compra, y por eso no hay casilla de merma (en la app tampoco). */
(function (raiz) {
  "use strict";
  var MIL = 1000000n;                       /* 1 = 1.000.000 de millonésimas */

  /* 1 unidad de la lista = 1/div de la unidad del precio (el kilo, el litro o la unidad) */
  var UNIDADES = {
    kg: { base: "kg", div: 1n }, g: { base: "kg", div: 1000n },
    l: { base: "l", div: 1n }, ml: { base: "l", div: 1000n },
    ud: { base: "ud", div: 1n }
  };
  function hermanas(u) { var b = UNIDADES[u].base; return Object.keys(UNIDADES).filter(function (x) { return UNIDADES[x].base === b; }); }

  /* Lo que escribe una persona → millonésimas. «9,50», «9.50», «1.250,50», «,5», «12 €». Un punto con tres
     cifras detrás es de miles («2.950» son dos mil novecientos cincuenta), menos «0.500». */
  function leer(texto) {
    var t = String(texto == null ? "" : texto).replace(/[€%\s\u00a0\u202f]/g, "");
    if (!t) return { estado: "vacio" };
    if (!/^[\d.,]+$/.test(t) || !/\d/.test(t)) return { estado: "malo" };
    var coma = t.lastIndexOf(","), punto = t.lastIndexOf(".");
    if (coma < 0 && /^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    else if (coma > punto) t = t.replace(/\./g, "").replace(",", ".");
    else if (punto > coma) t = t.replace(/,/g, "");
    var m = /^(\d*)(?:\.(\d*))?$/.exec(t);
    if (!m || m[1].length > 9) return { estado: "malo" };
    return { estado: "ok", v: BigInt(m[1] || "0") * MIL + BigInt(((m[2] || "") + "000000").slice(0, 6)) };
  }

  /* a / b al entero más cercano (la mitad, hacia fuera) */
  function redondea(a, b) {
    var neg = (a < 0n) !== (b < 0n);
    if (a < 0n) a = -a;
    if (b < 0n) b = -b;
    var q = (2n * a + b) / (2n * b);
    return neg ? -q : q;
  }
  function techo(a, b) { return (a + b - 1n) / b; }

  /* ── Las piezas ── */
  function costeIngrediente(cantidad, unidad, precio) { return redondea(cantidad * precio * 100n, MIL * MIL * UNIDADES[unidad].div); }
  /* Lo que cuesta una parte de una base: la base entera cuesta «total» céntimos y salen «salen» de su unidad */
  function costeDeBase(total, salen, unidadSalen, cantidad, unidad) {
    return redondea(cantidad * total * UNIDADES[unidadSalen].div, UNIDADES[unidad].div * salen);
  }
  /* Céntimos por kilo, litro o unidad de una base (solo para enseñarlo: las cuentas no pasan por aquí) */
  function precioDeBase(total, salen, unidadSalen) { return redondea(total * MIL * UNIDADES[unidadSalen].div, salen); }
  function porRacion(total, raciones) { return redondea(total * MIL, raciones); }
  function aCentimos(v) { return redondea(v * 100n, MIL); }
  function sinIva(centimos, iva) { return redondea(centimos * 100n * MIL, 100n * MIL + iva); }
  /* Margen en centésimas de «%» (7000 = 70 %), sobre el precio sin IVA */
  function margen(neto, coste) { return neto > 0n ? redondea((neto - coste) * 10000n, neto) : null; }
  /* El precio de carta, con IVA, más bajo que deja por lo menos ese margen */
  function precioPara(coste, objetivo, iva) {
    var con = techo(coste * (100n * MIL + iva), 100n * MIL - objetivo) - 2n;   /* el redondeo del IVA puede ahorrar un céntimo */
    if (con < 1n) con = 1n;
    for (var i = 0; i < 1000; i++) {
      var neto = sinIva(con, iva);
      if (neto > 0n && (neto - coste) * 100n * MIL >= objetivo * neto) break;
      con += 1n;
    }
    return { conIva: con, sinIva: sinIva(con, iva) };
  }

  /* ── El escandallo entero ── */
  function campo(texto, positivo) {
    var r = leer(texto);
    if (r.estado === "ok" && positivo && r.v === 0n) return { estado: "cero" };
    return r;
  }
  function linea(l, bases) {
    var c = campo(l.cantidad, true), out = { cantidad: c.estado, precio: "ok", coste: null };
    if (l.base) {
      var b = bases[l.base];
      out.nombre = b ? b.nombre : "";
      out.deBase = true;
      out.precio = b && b.completa && b.salenV ? "ok" : "base";
      if (c.estado === "ok" && out.precio === "ok") out.coste = costeDeBase(b.total, b.salenV, b.unidad, c.v, l.unidad);
    } else {
      var p = campo(l.precio, false);
      out.nombre = String(l.nombre || "").trim();
      out.precio = p.estado;
      out.vacia = !out.nombre && c.estado === "vacio" && p.estado === "vacio";
      if (c.estado === "ok" && p.estado === "ok") out.coste = costeIngrediente(c.v, l.unidad, p.v);
    }
    return out;
  }
  function sumar(lineas, bases) {
    var r = { lineas: [], total: 0n, faltan: [], cuentan: 0 };
    lineas.forEach(function (l) {
      var x = linea(l, bases);
      r.lineas.push(x);
      if (x.vacia) return;
      r.cuentan++;
      if (x.coste == null) r.faltan.push(x); else r.total += x.coste;
    });
    r.completa = r.cuentan > 0 && !r.faltan.length;
    return r;
  }
  function calcular(e) {
    var bases = {}, out = { bases: bases };
    e.bases.forEach(function (b) {
      var s = sumar(b.lineas, {}), salen = campo(b.salen, true);
      s.nombre = String(b.nombre || "").trim(); s.unidad = b.unidad;
      s.salen = salen.estado; s.salenV = salen.estado === "ok" ? salen.v : null;
      s.precio = s.completa && s.salenV ? precioDeBase(s.total, s.salenV, b.unidad) : null;
      bases[b.id] = s;
    });
    out.plato = sumar(e.lineas, bases);
    var rac = campo(e.raciones, true), iva = leer(e.iva), carta = campo(e.carta, true), obj = leer(e.objetivo);
    if (iva.estado === "ok" && iva.v > 100n * MIL) iva = { estado: "malo" };
    if (obj.estado === "ok" && obj.v >= 100n * MIL) obj = { estado: "malo" };
    out.raciones = rac.estado; out.iva = iva.estado; out.carta = carta.estado; out.objetivo = obj.estado;
    out.racion = rac.estado === "ok" && out.plato.cuentan > out.plato.faltan.length ? porRacion(out.plato.total, rac.v) : null;
    /* Con algo por poner, el coste es «de momento» y el margen no se enseña: saldría mejor de lo que es */
    out.fiable = out.racion != null && out.plato.completa;
    if (out.fiable && iva.estado === "ok") {
      if (carta.estado === "ok") {
        var con = aCentimos(carta.v), neto = sinIva(con, iva.v);
        if (neto > 0n) out.venta = { conIva: con, sinIva: neto, iva: con - neto, deja: neto - out.racion, margen: margen(neto, out.racion) };
      }
      if (obj.estado === "ok" && out.racion > 0n) out.recomendado = precioPara(out.racion, obj.v, iva.v);
    }
    return out;
  }

  /* ── Escribirlos como se leen aquí ── */
  function miles(t) { return t.replace(/\B(?=(\d{3})+$)/g, "."); }
  function centesimas(n) { var neg = n < 0n, t = String(neg ? -n : n).padStart(3, "0"); return [neg ? "\u2212" : "", miles(t.slice(0, -2)), t.slice(-2)]; }
  function euros(c) { var p = centesimas(c); return p[0] + p[1] + "," + p[2] + "\u00a0€"; }
  function numero(c) { var p = centesimas(c); return p[0] + p[1] + "," + p[2]; }
  /* «70 %» o «72,73 %»: los dos decimales solo cuando los hay */
  function tanto(c) { var p = centesimas(c); return p[0] + p[1] + (p[2] === "00" ? "" : "," + p[2]) + "\u00a0%"; }

  /* El plato de ejemplo. Los precios son inventados y redondos para que se siga la cuenta de cabeza.
     ⚠️ El texto «Cómo hacer un escandallo» de la página usa ESTOS números: las pruebas lo comprueban. */
  function ejemplo() {
    return {
      v: 1, ejemplo: true, nombre: "Arroz de gambas", raciones: "4", carta: "11,00", iva: "10", objetivo: "75",
      lineas: [
        { nombre: "Arroz", cantidad: "360", unidad: "g", precio: "2,50" },
        { nombre: "Gambas", cantidad: "400", unidad: "g", precio: "18,00" },
        { base: "b1", cantidad: "1,5", unidad: "l" },
        { nombre: "Aceite de oliva", cantidad: "100", unidad: "ml", precio: "8,00" },
        { nombre: "Limón", cantidad: "1", unidad: "ud", precio: "0,40" }
      ],
      bases: [{
        id: "b1", nombre: "Fondo de pescado", salen: "3", unidad: "l", lineas: [
          { nombre: "Pescado de roca", cantidad: "1", unidad: "kg", precio: "4,50" },
          { nombre: "Cebolla", cantidad: "250", unidad: "g", precio: "1,20" },
          { nombre: "Tomate", cantidad: "300", unidad: "g", precio: "2,00" }
        ]
      }]
    };
  }
  function vacio() {
    return { v: 1, ejemplo: false, nombre: "", raciones: "", carta: "", iva: "10", objetivo: "70",
      lineas: [{ nombre: "", cantidad: "", unidad: "g", precio: "" }], bases: [] };
  }

  raiz.Cuentas = { UNIDADES: UNIDADES, hermanas: hermanas, leer: leer, calcular: calcular, euros: euros, numero: numero, tanto: tanto,
    ejemplo: ejemplo, vacio: vacio, costeIngrediente: costeIngrediente, costeDeBase: costeDeBase, precioPara: precioPara, sinIva: sinIva, margen: margen };
  if (typeof module !== "undefined") module.exports = raiz.Cuentas;
})(typeof window !== "undefined" ? window : {});
