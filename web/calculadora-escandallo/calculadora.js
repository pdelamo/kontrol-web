/* LA CALCULADORA DE ESCANDALLO (la pantalla). Las cuentas están en cuentas.js; aquí no se calcula nada.
   Nada sale de este navegador: ni red, ni correo, ni contador. Lo escrito se guarda en localStorage y ya está. */
(function () {
  "use strict";
  var C = window.Cuentas, caja = document.getElementById("calculadora");
  if (!C || !caja) return;
  var CLAVE = "kontrol-calculadora-escandallo";
  var tira = document.querySelector(".calc-tira");
  var $ = function (s) { return caja.querySelector(s); };
  var NOMBRE_UNIDAD = { kg: "kg", g: "g", l: "l", ml: "ml", ud: "ud" };
  var BASE_CORTA = { kg: "kg", l: "l", ud: "ud" };
  var EJEMPLOS = ["Por ejemplo, arroz", "Por ejemplo, gambas", "Por ejemplo, aceite"];

  /* ── Lo guardado ── */
  function texto(x, n) { return typeof x === "string" ? x.slice(0, n) : ""; }
  function limpiaLinea(l, ids) {
    var u = l && C.UNIDADES[l.unidad] ? l.unidad : "g";
    if (l && l.base) return ids[l.base] ? { base: l.base, cantidad: texto(l.cantidad, 14), unidad: u } : null;
    return { nombre: texto(l && l.nombre, 60), cantidad: texto(l && l.cantidad, 14), unidad: u, precio: texto(l && l.precio, 14) };
  }
  function limpia(d) {
    if (!d || d.v !== 1 || !Array.isArray(d.lineas) || !Array.isArray(d.bases)) return null;
    var ids = {}, bases = d.bases.slice(0, 20).map(function (b, i) {
      var id = "b" + (i + 1); ids[String(b.id)] = id;
      return { id: id, nombre: texto(b.nombre, 60), salen: texto(b.salen, 14), unidad: C.UNIDADES[b.unidad] ? b.unidad : "l",
        lineas: (Array.isArray(b.lineas) ? b.lineas : []).slice(0, 100).map(function (l) { return limpiaLinea({ nombre: l.nombre, cantidad: l.cantidad, unidad: l.unidad, precio: l.precio }, {}); }) };
    });
    var lineas = d.lineas.slice(0, 100).map(function (l) {
      if (l && l.base) l = { base: ids[String(l.base)], cantidad: l.cantidad, unidad: l.unidad };
      if (l && "base" in l && !l.base) return null;
      return limpiaLinea(l, bases.reduce(function (o, b) { o[b.id] = 1; return o; }, {}));
    }).filter(Boolean);
    lineas.forEach(function (l) {
      if (!l.base) return;
      var b = bases.filter(function (x) { return x.id === l.base; })[0];
      if (C.UNIDADES[b.unidad].base !== C.UNIDADES[l.unidad].base) l.unidad = b.unidad;
    });
    return { v: 1, ejemplo: d.ejemplo === true, tocado: d.tocado === true, nombre: texto(d.nombre, 60), raciones: texto(d.raciones, 14), carta: texto(d.carta, 14),
      iva: texto(d.iva, 14), objetivo: texto(d.objetivo, 14), lineas: lineas, bases: bases };
  }
  function cargar() { try { return limpia(JSON.parse(localStorage.getItem(CLAVE))); } catch (e) { return null; } }
  function guardar() {
    var bien = true;
    try { localStorage.setItem(CLAVE, JSON.stringify(st)); } catch (e) { bien = false; }
    $("[data-guardado]").textContent = bien ? "Se guarda solo, en este navegador. No se envía a ningún sitio." : "Tu navegador no deja guardar: imprímelo antes de salir. No se envía a ningún sitio.";
  }
  var st = cargar() || C.ejemplo(), deshacer = null;

  /* ── Piezas ── */
  function el(tag, attrs, hijos) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) if (attrs[k] != null) { if (k === "texto") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (hijos || []).forEach(function (h) { if (h) e.appendChild(h); });
    return e;
  }
  function icono(id) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), u = document.createElementNS("http://www.w3.org/2000/svg", "use");
    s.setAttribute("class", "icono"); s.setAttribute("aria-hidden", "true"); u.setAttribute("href", "#" + id); s.appendChild(u);
    return s;
  }
  function casilla(clase, valor, etiqueta, poner, extra) {
    var a = { "class": clase, type: "text", value: valor, "aria-label": etiqueta, autocomplete: "off", maxlength: "14", inputmode: "decimal", enterkeyhint: "next" };
    for (var k in extra || {}) a[k] = extra[k];
    var i = el("input", a);
    i.addEventListener("input", function () { poner(i.value); cambia(); });
    return i;
  }
  function unidades(lista, valor, etiqueta, poner) {
    var s = el("select", { "aria-label": etiqueta, "class": "calc-unidad" }, lista.map(function (u) {
      var o = el("option", { value: u, texto: NOMBRE_UNIDAD[u] }); if (u === valor) o.selected = true; return o;
    }));
    s.addEventListener("change", function () { poner(s.value); });
    return s;
  }
  function baseDe(id) { return st.bases.filter(function (b) { return b.id === id; })[0]; }
  function nombreLinea(l, i) { return (l.base ? baseDe(l.base).nombre || "el fondo o la salsa" : l.nombre) || "ingrediente " + (i + 1); }

  /* Una línea: nombre, cantidad, unidad, precio y lo que cuesta. La de una base no lleva precio: sale de su cuenta. */
  function filaDe(lista, i, dueno) {
    var l = lista[i], q = nombreLinea(l, i), f = el("li", { "class": "calc-linea" + (l.base ? " de-base" : "") });
    var quitar = el("button", { type: "button", "class": "calc-quitar", "aria-label": "Quitar " + q }, [icono("i-x")]);
    quitar.addEventListener("click", function () {
      conVuelta("Quitado: " + nombreLinea(l, i) + ".", function () { lista.splice(i, 1); if (st.ejemplo) st.tocado = true; });
      enfoca(dueno, Math.min(i, lista.length - 1));
    });
    var cant = casilla("calc-cantidad", l.cantidad, "Cantidad de " + q, function (v) { l.cantidad = v; });
    var precio;
    if (l.base) {
      f.appendChild(el("a", { "class": "calc-nombre calc-nombre-base", href: "#calc-" + l.base }, [icono("i-chef-hat"), el("span", { "data-nombre-base": l.base })]));
      precio = el("span", { "class": "calc-precio calc-precio-base" }, [el("b", { "data-precio-base": l.base }), el("small", { "data-por-base": l.base })]);
    } else {
      f.appendChild(casilla("calc-nombre", l.nombre, "Ingrediente " + (i + 1), function (v) { l.nombre = v; }, { maxlength: "60", inputmode: "text", placeholder: EJEMPLOS[i] || "Ingrediente", autocapitalize: "sentences" }));
      precio = el("span", { "class": "calc-precio" }, [casilla("", l.precio, "Precio de " + q + ", sin IVA", function (v) { l.precio = v; }), el("small", { "aria-hidden": "true", texto: "€/" + BASE_CORTA[C.UNIDADES[l.unidad].base] })]);
    }
    var lista_u = l.base ? C.hermanas(baseDe(l.base).unidad) : Object.keys(C.UNIDADES);
    f.appendChild(el("span", { "class": "calc-cuanto" }, [cant, unidades(lista_u, l.unidad, "Unidad de " + q, function (v) {
      l.unidad = v;
      var p = f.querySelector(".calc-precio small"); if (p && !l.base) p.textContent = "€/" + BASE_CORTA[C.UNIDADES[v].base];
      cambia();
    })]));
    f.appendChild(precio);
    f.appendChild(el("output", { "class": "calc-coste", "aria-label": "Cuesta" }));
    f.appendChild(quitar);
    return f;
  }
  function pintaLineas(ul, lista, dueno) {
    ul.textContent = "";
    lista.forEach(function (_, i) { ul.appendChild(filaDe(lista, i, dueno)); });
  }
  function tarjetaBase(b) {
    var t = $("#calc-molde-base").content.firstElementChild.cloneNode(true);
    t.id = "calc-" + b.id;
    var nom = t.querySelector("[data-b=nombre]"), salen = t.querySelector("[data-b=salen]");
    nom.value = b.nombre; salen.value = b.salen;
    nom.addEventListener("input", function () { b.nombre = nom.value; cambia(); });
    salen.addEventListener("input", function () { b.salen = salen.value; cambia(); });
    t.querySelector("[data-b=unidad]").appendChild(unidades(Object.keys(C.UNIDADES), b.unidad, "Unidad de lo que sale", function (v) {
      b.unidad = v;
      /* En el plato, la base se pone en su misma medida: si ahora sale en kilos, los litros ya no valen */
      st.lineas.forEach(function (l) { if (l.base === b.id && C.hermanas(v).indexOf(l.unidad) < 0) l.unidad = v; });
      pintaLineas($("[data-lineas=plato]"), st.lineas, "plato");
      cambia();
    }));
    var ul = t.querySelector("[data-lineas]"); ul.setAttribute("data-lineas", b.id);
    pintaLineas(ul, b.lineas, b.id);
    t.querySelector("[data-b=mas]").addEventListener("click", function () { otra(b.lineas, b.id); });
    t.querySelector("[data-b=quitar]").addEventListener("click", function () {
      conVuelta("Quitado: " + (b.nombre || "el fondo o la salsa") + ".", function () {
        st.bases = st.bases.filter(function (x) { return x !== b; });
        st.lineas = st.lineas.filter(function (l) { return l.base !== b.id; });
        if (st.ejemplo) st.tocado = true;
      });
      $("[data-a=base]").focus();
    });
    t.querySelector("[data-b=poner]").addEventListener("click", function () {
      st.lineas.push({ base: b.id, cantidad: "", unidad: b.unidad });
      pinta(); cambia(); enfoca("plato", st.lineas.length - 1, true);
    });
    return t;
  }

  /* ── Pintar ── */
  function pinta() {
    ["nombre", "raciones", "carta", "iva", "objetivo"].forEach(function (k) { $("[data-c=" + k + "]").value = st[k]; });
    pintaLineas($("[data-lineas=plato]"), st.lineas, "plato");
    var bs = $("[data-bases]"); bs.textContent = "";
    st.bases.forEach(function (b) { bs.appendChild(tarjetaBase(b)); });
    $("[data-ejemplo]").hidden = !st.ejemplo; rotuloEjemplo();
    $("[data-a=nuevo]").hidden = st.ejemplo;
    $("[data-a=ejemplo]").hidden = st.ejemplo;
    resultado();
  }
  /* Quien escribe encima del ejemplo ya no tiene «un ejemplo»: tiene su plato con algún precio inventado dentro.
     El aviso no se quita (movería lo que está tocando): cambia de frase. Y la hoja impresa deja de decir «ejemplo». */
  function rotuloEjemplo() {
    var p = $("[data-ejemplo] p");
    p.textContent = "";
    p.appendChild(el("b", { texto: st.tocado ? "Has cambiado el ejemplo." : "Plato de ejemplo." }));
    p.appendChild(document.createTextNode(st.tocado ? " Mira que no quede ningún precio inventado." : " Los precios son inventados."));
  }
  function marca(campo, malo, por) {
    if (!campo) return;
    if (malo) { campo.setAttribute("aria-invalid", "true"); campo.title = por || "Aquí va un número, por ejemplo 2,50"; }
    else { campo.removeAttribute("aria-invalid"); campo.removeAttribute("title"); }
  }
  function nombres(faltan) {
    var n = faltan.map(function (x) { return x.nombre || (x.deBase ? "el fondo o la salsa" : "un ingrediente sin nombre"); });
    return n.length > 3 ? n.slice(0, 2).join(", ") + " y " + (n.length - 2) + " más" : n.length > 1 ? n.slice(0, -1).join(", ") + " y " + n[n.length - 1] : n[0];
  }
  function costes(ul, suma) {
    suma.lineas.forEach(function (x, i) {
      var f = ul.children[i];
      var txt = x.coste == null ? "—" : C.euros(x.coste), pr = f.querySelector(".calc-precio input");
      cifra(f.querySelector(".calc-coste"), txt);
      f.classList.toggle("ancha", txt.length >= 10 || !!(pr && pr.value.trim().length > 6));
      marca(f.querySelector(".calc-cantidad"), x.cantidad === "malo" || x.cantidad === "cero", x.cantidad === "cero" ? "Tiene que ser más de cero" : "");
      marca(f.querySelector(".calc-precio input"), x.precio === "malo");
    });
  }
  /* Una cifra de miles no cabe donde cabe «7,20 €»: se marca y la hoja de estilos le hace sitio.
     «1» desde 1.000,00 €; «2», las que no caben de ninguna manera y se parten. */
  function cifra(e, t) {
    e.textContent = t;
    if (t.length >= 16) e.setAttribute("data-largo", "2"); else if (t.length >= 10) e.setAttribute("data-largo", "1"); else e.removeAttribute("data-largo");
  }
  function pon(s, t) { caja.querySelectorAll("[data-r=" + s + "]").forEach(function (e) { cifra(e, t); }); }
  var tDecir = 0;
  function resultado() {
    var r = C.calcular(st), p = r.plato, raya = "—";
    costes($("[data-lineas=plato]"), p);
    st.bases.forEach(function (b) {
      var s = r.bases[b.id], t = $("#calc-" + b.id), nombre = s.nombre || "Fondo o salsa sin nombre";
      costes(t.querySelector("[data-lineas]"), s);
      marca(t.querySelector("[data-b=salen]"), s.salen === "malo" || s.salen === "cero", "Pon cuánto sale, por ejemplo 3");
      var u = C.UNIDADES[b.unidad].base, cada = u === "kg" ? "el kilo" : u === "l" ? "el litro" : "la unidad";
      cifra(t.querySelector("[data-b=total]"), s.cuentan > s.faltan.length ? C.euros(s.total) : raya);
      cifra(t.querySelector("[data-b=precio]"), s.precio == null ? raya : C.euros(s.precio));
      t.querySelector("[data-b=cada]").textContent = cada;
      var falta = s.faltan.length ? "Falta la cantidad o el precio de: " + nombres(s.faltan) + "." : s.cuentan && !s.salenV ? "Pon cuánto sale en total." : "";
      var av = t.querySelector("[data-b=aviso]"); av.textContent = falta; av.hidden = !falta;
      t.querySelector("[data-b=poner]").hidden = st.lineas.some(function (l) { return l.base === b.id; });
      caja.querySelectorAll('[data-nombre-base="' + b.id + '"]').forEach(function (e) { e.textContent = nombre; });
      caja.querySelectorAll('[data-precio-base="' + b.id + '"]').forEach(function (e) { e.textContent = s.precio == null ? raya : C.numero(s.precio); });
      caja.querySelectorAll('[data-por-base="' + b.id + '"]').forEach(function (e) { e.textContent = "€/" + BASE_CORTA[u]; });
    });

    marca($("[data-c=raciones]"), r.raciones === "malo" || r.raciones === "cero", "Pon cuántas raciones salen");
    marca($("[data-c=carta]"), r.carta === "malo" || r.carta === "cero");
    marca($("[data-c=iva]"), r.iva !== "ok", "Pon el IVA, por ejemplo 10");
    marca($("[data-c=objetivo]"), r.objetivo === "malo", "Tiene que ser menos de 100");

    /* Qué falta, dicho una sola vez y en orden */
    var aviso = !p.cuentan ? "Escribe los ingredientes y aquí sale la cuenta."
      : p.faltan.length ? "De momento. Falta la cantidad o el precio de: " + nombres(p.faltan) + "."
      : r.raciones !== "ok" ? "Pon cuántas raciones salen."
      : r.iva !== "ok" ? "Pon el IVA del plato: en un restaurante, el 10." : "";
    var av = $("[data-r=aviso]"); av.textContent = aviso; av.hidden = !aviso;

    var v = r.venta, rec = r.recomendado, pierde = v && v.deja < 0n;
    pon("racion", r.racion == null ? raya : C.euros(r.racion));
    var hay = p.cuentan > p.faltan.length;      /* sin nada que sumar, el renglón pequeño se calla: «— en total» no dice nada */
    pon("total", hay ? C.euros(p.total) : "");
    pon("entre", !hay ? "" : r.raciones === "ok" ? "entre " + st.raciones.trim() + (st.raciones.trim() === "1" ? " ración" : " raciones") : "en total");
    pon("sinIva", v ? C.euros(v.sinIva) : raya);
    pon("ivaEuros", v ? C.euros(v.iva) : raya);
    pon("deja", v ? C.euros(pierde ? -v.deja : v.deja) : raya);
    pon("margen", v ? C.tanto(v.margen) : raya);
    pon("dejaRotulo", pierde ? "Pierdes en cada ración" : "Te deja cada ración");
    pon("recomendado", rec ? C.euros(rec.conIva) : raya);
    pon("recomendadoSin", rec ? "Con IVA. Sin IVA son " + C.euros(rec.sinIva) + "." : r.fiable && r.iva === "ok" && r.objetivo !== "ok" ? "Pon el margen que quieres: un número menor que 100." : "Sale cuando la cuenta está completa.");
    caja.classList.toggle("pierde", !!pierde);
    var usar = $("[data-a=usar]"); usar.hidden = !rec || (v && v.conIva === rec.conIva);
    var barra = $("[data-barra]"); barra.hidden = !v || pierde;
    if (v && !pierde) {
      var parte = function (n) { return Number(n * 10000n / v.conIva) / 100 + "%"; };
      barra.children[0].style.width = parte(v.iva); barra.children[1].style.width = parte(r.racion);
    }
    var t = { racion: r.racion == null ? raya : C.euros(r.racion), deja: v ? C.euros(pierde ? -v.deja : v.deja) : raya, dejaRotulo: pierde ? "Pierdes" : "Te deja" };
    tira.querySelectorAll("[data-t]").forEach(function (e) { cifra(e, t[e.getAttribute("data-t")]); });
    clearTimeout(tDecir);
    tDecir = setTimeout(function () {
      $("[data-decir]").textContent = r.racion == null ? "" : "Cada ración te cuesta " + C.euros(r.racion) + (v ? (pierde ? ". Pierdes " : ". Te deja ") + C.euros(pierde ? -v.deja : v.deja) : "") + ".";
    }, 900);
    hoja(r);
  }
  function cambia() {
    if (st.ejemplo && !st.tocado) { st.tocado = true; rotuloEjemplo(); }
    guardar(); ocultaVuelta(); resultado();
  }

  /* ── La hoja que se imprime: una tabla limpia, no las casillas ── */
  function tabla(filas) {
    return el("table", {}, [
      el("thead", {}, [el("tr", {}, ["Ingrediente", "Cantidad", "Precio sin IVA", "Cuesta"].map(function (t) { return el("th", { texto: t }); }))]),
      el("tbody", {}, filas.map(function (f) { return el("tr", {}, f.map(function (t) { return el("td", { texto: t }); })); }))
    ]);
  }
  function filasHoja(lineas, suma, r) {
    var out = [];
    lineas.forEach(function (l, i) {
      var x = suma.lineas[i]; if (x.vacia) return;
      var b = l.base && r.bases[l.base], por = " €/" + BASE_CORTA[C.UNIDADES[l.unidad].base];
      out.push([x.nombre || (b ? "Fondo o salsa sin nombre" : "Sin nombre"), l.cantidad ? l.cantidad + " " + NOMBRE_UNIDAD[l.unidad] : "—",
        b ? (b.precio == null ? "—" : C.numero(b.precio) + por) : l.precio ? l.precio.replace(/[€\s]/g, "") + por : "—", x.coste == null ? "—" : C.euros(x.coste)]);
    });
    return out;
  }
  function hoja(r) {
    var h = document.getElementById("hoja-escandallo"), v = r.venta, rec = r.recomendado, dl = [];
    h.textContent = "";
    var dato = function (a, b) { dl.push(el("dt", { texto: a }), el("dd", { texto: b })); };
    h.appendChild(el("h2", { texto: "Escandallo: " + (st.nombre.trim() || "plato sin nombre") }));
    h.appendChild(el("p", { texto: (st.ejemplo && !st.tocado ? "Plato de ejemplo, con precios inventados. " : "") + new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }) }));
    h.appendChild(tabla(filasHoja(st.lineas, r.plato, r)));
    if (r.plato.faltan.length) h.appendChild(el("p", { texto: "Sin terminar: falta la cantidad o el precio de " + nombres(r.plato.faltan) + "." }));
    dato("Coste de todo", C.euros(r.plato.total));
    dato("Raciones", st.raciones || "—");
    dato("Coste por ración", r.racion == null ? "—" : C.euros(r.racion));
    if (v) {
      dato("Precio en la carta, con IVA", C.euros(v.conIva));
      dato("Precio sin el " + st.iva.replace(/[%\s]/g, "") + " % de IVA", C.euros(v.sinIva));
      dato(v.deja < 0n ? "Pierdes en cada ración" : "Te deja cada ración", C.euros(v.deja < 0n ? -v.deja : v.deja));
      dato("Margen, sin IVA", C.tanto(v.margen));
    }
    if (rec) dato("Precio de carta para un margen del " + st.objetivo.replace(/[%\s]/g, "") + " %", C.euros(rec.conIva));
    h.appendChild(el("dl", {}, dl));
    st.bases.forEach(function (b) {
      var s = r.bases[b.id]; if (!s.cuentan) return;
      h.appendChild(el("h3", { texto: s.nombre || "Fondo o salsa sin nombre" }));
      h.appendChild(tabla(filasHoja(b.lineas, s, r)));
      h.appendChild(el("p", { texto: "Cuesta " + C.euros(s.total) + (b.salen ? ". Salen " + b.salen + " " + NOMBRE_UNIDAD[b.unidad] : "") + (s.precio == null ? "." : ": " + C.euros(s.precio) + " por " + { kg: "kilo", l: "litro", ud: "unidad" }[C.UNIDADES[b.unidad].base] + ".") }));
    });
    h.appendChild(el("p", { "class": "hoja-pie", texto: "Solo cuenta los ingredientes. Hecho con la calculadora de kontrolapp.es" }));
  }

  /* ── Añadir, quitar y poder volver atrás ── */
  function enfoca(dueno, i, cantidad) {
    var f = caja.querySelector('[data-lineas="' + dueno + '"]'); f = f && f.children[i];
    var c = f && f.querySelector(cantidad ? ".calc-cantidad" : ".calc-nombre");
    if (c) c.focus();
  }
  function otra(lista, dueno) {
    lista.push({ nombre: "", cantidad: "", unidad: "g", precio: "" });
    pintaLineas(caja.querySelector('[data-lineas="' + dueno + '"]'), lista, dueno);
    cambia(); enfoca(dueno, lista.length - 1);
  }
  function ocultaVuelta() { deshacer = null; $("[data-vuelta]").hidden = true; }
  function conVuelta(frase, hacer) {
    var antes = JSON.stringify(st);
    hacer(); pinta(); guardar();
    deshacer = antes;
    $("[data-vuelta] span").textContent = frase; $("[data-vuelta]").hidden = false;
  }
  var nuevaBase = function () {
    var n = 1; while (baseDe("b" + n)) n++;
    var b = { id: "b" + n, nombre: "", salen: "", unidad: "l", lineas: [{ nombre: "", cantidad: "", unidad: "g", precio: "" }] };
    st.bases.push(b); st.lineas = st.lineas.filter(function (l) { return l.base || l.nombre || l.cantidad || l.precio; });
    st.lineas.push({ base: b.id, cantidad: "", unidad: "l" });
    pinta(); cambia();
    $("#calc-" + b.id + " [data-b=nombre]").focus();
  };
  function enBlanco(conBases) {
    var v = C.vacio(); v.iva = st.iva; v.objetivo = st.objetivo;
    if (conBases) v.bases = st.bases;
    st = v;
  }
  var acciones = {
    mas: function () { otra(st.lineas, "plato"); },
    base: nuevaBase,
    empezar: function () { conVuelta("Todo en blanco.", function () { enBlanco(false); }); $("[data-c=nombre]").focus(); },
    nuevo: function () { conVuelta(st.bases.length ? "Plato en blanco. Tus fondos y salsas siguen aquí." : "Plato en blanco.", function () { enBlanco(true); }); $("[data-c=nombre]").focus(); },
    ejemplo: function () { conVuelta("Este es el ejemplo.", function () { st = C.ejemplo(); }); $("[data-c=nombre]").focus(); },
    deshacer: function () { if (!deshacer) return; st = JSON.parse(deshacer); pinta(); guardar(); ocultaVuelta(); $("[data-c=nombre]").focus({ preventScroll: true }); },
    imprimir: function () { window.print(); },
    usar: function () {
      var r = C.calcular(st).recomendado; if (!r) return;
      st.carta = C.numero(r.conIva).replace(/\./g, ""); $("[data-c=carta]").value = st.carta; cambia();
      /* El botón se esconde: el foco, al de al lado y no a la casilla, que en el móvil sacaría el teclado */
      $("[data-paso-de=objetivo][data-mas=\"5\"]").focus({ preventScroll: true });
    }
  };
  caja.addEventListener("click", function (ev) { var b = ev.target.closest("[data-a]"); if (b) acciones[b.getAttribute("data-a")](); });
  caja.querySelectorAll("[data-c]").forEach(function (i) { i.addEventListener("input", function () { st[i.getAttribute("data-c")] = i.value; cambia(); }); });

  /* Los botones de − y +: raciones de una en una; el margen, de cinco en cinco */
  caja.querySelectorAll("[data-paso-de]").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.getAttribute("data-paso-de"), d = Number(b.getAttribute("data-mas")), x = C.leer(st[k]);
      var n = x.estado === "ok" ? Number(x.v / 1000000n) : 0, min = k === "raciones" ? 1 : 5, max = k === "raciones" ? 9999 : 95;
      st[k] = String(Math.min(max, Math.max(min, d > 0 ? Math.floor(n / Math.abs(d)) * Math.abs(d) + d : Math.ceil(n / Math.abs(d)) * Math.abs(d) + d)));
      $("[data-c=" + k + "]").value = st[k]; cambia();
    });
  });
  /* «Siguiente» en el teclado del móvil: a la casilla de al lado; en la última de la lista, un ingrediente más */
  caja.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter" || ev.target.tagName !== "INPUT" || ev.isComposing) return;
    ev.preventDefault();
    var ul = ev.target.closest("[data-lineas]"), todas = [].slice.call((ul || caja).querySelectorAll("input")).filter(function (x) { return x.offsetParent; });
    var sig = todas[todas.indexOf(ev.target) + 1];
    if (sig) { sig.focus(); return; }
    if (!ul) return;
    var d = ul.getAttribute("data-lineas"); otra(d === "plato" ? st.lineas : baseDe(d).lineas, d);
  });
  /* Al entrar en un número, se queda marcado: escribir encima lo cambia */
  caja.addEventListener("focusin", function (ev) { if (ev.target.inputMode === "decimal") ev.target.select(); });

  /* ── En el móvil: lo que cuesta y lo que deja, abajo y a la vista mientras escribes ── */
  var res = $(".calc-resultado"), espera = false;
  function mirar() {
    espera = false;
    var a = caja.getBoundingClientRect(), b = res.getBoundingClientRect();
    var dentro = a.top < innerHeight * 0.55 && a.bottom > innerHeight * 0.4;
    document.body.classList.toggle("calculando", dentro);
    tira.classList.toggle("visible", dentro && !(b.top < innerHeight - 160 && b.bottom > 80));
  }
  addEventListener("scroll", function () { if (!espera) { espera = true; requestAnimationFrame(mirar); } }, { passive: true });
  addEventListener("resize", mirar);
  tira.addEventListener("click", function () { res.scrollIntoView({ block: "start" }); });

  pinta(); mirar();
})();
