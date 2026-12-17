/* Chat de la web: la burbuja, su ventana y la conversaci\xf3n con el agente.
   No usa cookies. No guarda nada en el navegador hasta que el visitante escribe; desde entonces,
   solo en esta pesta\xf1a (sessionStorage), y se borra al cerrarla.
   Lo genera construir_web.py: no se edita a mano en la web. */
(function () {
  'use strict';
  var C = {"endpoint":"https://n8n.delamotech.es/webhook/kontrol-chat","largo":600,"privacidad":"https://app.kontrolapp.es/privacidad#chat-web","privacidadTexto":"Privacidad","dominios":["kontrolapp.es"],"telefono":"686679713","correo":"ventas@kontrolapp.es","icono":["M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z","M8 9h8","M8 13h5"],"barra":".barra-movil","ocultarEn":["#contacto"],"acciones":{"demo":{"tipo":"abrir","selector":"a[data-wa]","url":"https://wa.me/34686679713"},"agenda":{"tipo":"clic","selector":"[data-agenda]","url":"/#contacto"},"formulario":{"tipo":"desplegar","selector":"details.correo-plegable","url":"/#contacto"},"llamar":{"tipo":"ir","url":"tel:+34686679713"}},"fijosBoton":{"tope_visitante":"agenda","tope_conversacion":"agenda","tope_dia":"agenda","error":"llamar"},"saludo":"Hola, soy Teresa, la administrativa de Kontrol. Soy una IA y te contesto al momento.\n\u00bfQu\u00e9 negocio tienes? Te cuento qu\u00e9 papeles te quitar\u00eda de encima.","textos":{"lanzador":"Preg\u00fantale a Teresa","lanzador_aria":"Abrir el chat con Teresa, la administrativa inteligente de Kontrol","cabecera_titulo":"Teresa","cabecera_sub":"La administrativa inteligente de Kontrol","aviso_pie":"Teresa contesta de forma autom\u00e1tica. No hace falta que pongas datos personales.","placeholder":"Preg\u00fantale a Teresa","sugerencias":["\u00bfQu\u00e9 hace Kontrol por mi negocio?","\u00bfCu\u00e1nto cuesta?","\u00bfTengo que saber de contabilidad?","\u00bfC\u00f3mo pido la demo?"],"botones":{"demo":"Pedir mi demo por WhatsApp","agenda":"Agendar una llamada","formulario":"Dejar mis datos","llamar":"Llamar al 686 679 713"},"escribiendo":"Teresa est\u00e1 escribiendo\u2026","fijos":{"tope_visitante":"Por hoy ya no puedo contestarte m\u00e1s por aqu\u00ed. Lo que quede, mejor hablado: elige d\u00eda y hora y te llaman Luis o Pablo.","tope_conversacion":"Esta conversaci\u00f3n ha llegado a su m\u00e1ximo. Para seguir, elige d\u00eda y hora y te llaman Luis o Pablo, los founders de Kontrol.","tope_dia":"Hoy ya he contestado todo lo que pod\u00eda y vuelvo ma\u00f1ana. Mientras tanto, puedes elegir d\u00eda y hora para que te llamen Luis o Pablo.","error":"Algo ha fallado y no he podido contestarte. Prueba otra vez dentro de un momento o llama al 686 679 713.","largo":"Ese mensaje es demasiado largo: el m\u00e1ximo son 600 caracteres. \u00bfMe lo cuentas en un par de frases?","rechazo":"De eso no puedo ayudarte por aqu\u00ed. Si quieres, te cuento qu\u00e9 har\u00eda Kontrol por tu negocio."}}};
  if (window.__chatWeb || !window.fetch || !document.body) return;
  window.__chatWeb = true;

  var T = C.textos, doc = document, NS = 'http://www.w3.org/2000/svg', CLAVE = 'cw-conversacion';
  var estado = { c: '', mensajes: [], fin: false };
  var ocupado = false, abierta = false, montado = false;
  var reponer = function () {};
  var raiz, lanzador, ventana, titulo, lista, sugerencias, form, campo, enviar, cuenta;
  var finoPuntero = window.matchMedia && matchMedia('(pointer: fine)').matches;
  var sinMovimiento = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var ICONOS = {
    cerrar: ['M6 6l12 12M18 6 6 18'],
    enviar: ['M12 19V5', 'm5.5 11.5 6.5-6.5 6.5 6.5'],
    flecha: ['M5 12h14', 'm13 6 6 6-6 6']
  };

  function el(tag, clase, texto) {
    var e = doc.createElement(tag);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    return e;
  }
  function icono(caminos, clase) {
    var s = doc.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    s.setAttribute('class', 'cw-icono' + (clase ? ' ' + clase : ''));
    caminos.forEach(function (d) {
      var p = doc.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      s.appendChild(p);
    });
    return s;
  }

  /* ---------- Lo guardado en esta pesta\xf1a ---------- */
  function leer() {
    try {
      var s = JSON.parse(sessionStorage.getItem(CLAVE) || 'null');
      if (!s || !Array.isArray(s.mensajes)) return;
      estado.c = typeof s.c === 'string' ? s.c : '';
      estado.fin = !!s.fin;
      estado.mensajes = s.mensajes.filter(function (m) {
        return m && (m.q === 'v' || m.q === 'a') && typeof m.t === 'string';
      }).slice(-60);
    } catch (e) {}
  }
  function guardar() {
    if (!estado.mensajes.length) return;
    try { sessionStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) {}
  }

  /* ---------- Enlaces: solo los nuestros, el tel\xe9fono y el correo ---------- */
  function escapar(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  var dominios = C.dominios.map(escapar).join('|');
  var telefono = C.telefono.replace(/\D/g, '');
  var RE_ENLACES = new RegExp(
    '(https?:\\/\\/[^\\s]+|\\b(?:www\\.)?(?:[a-z0-9-]+\\.)*(?:' + dominios + ')(?:\\/[^\\s]*)?' +
    '|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}' +
    '|(?:\\+34[\\s.]?)?' + telefono.slice(0, 3) + '[\\s.]?' + telefono.slice(3, 6) + '[\\s.]?' + telefono.slice(6) + '(?!\\d))',
    'gi');
  function hostPermitido(h) {
    h = h.toLowerCase().replace(/^www\./, '');
    return C.dominios.some(function (d) { return h === d || h.slice(-(d.length + 1)) === '.' + d; });
  }
  function rellenar(nodo, texto) {
    var pos = 0, m;
    RE_ENLACES.lastIndex = 0;
    while ((m = RE_ENLACES.exec(texto))) {
      var trozo = m[0], resto = '';
      var cola = trozo.match(/[.,;:!?)\xbb"']+$/);
      if (cola && !/^\+?\d/.test(trozo)) { resto = cola[0]; trozo = trozo.slice(0, -resto.length); }
      var a = null;
      if (trozo.indexOf('@') > 0 && !/^https?:/i.test(trozo)) {
        if (trozo.toLowerCase() === C.correo) { a = el('a', null, trozo); a.href = 'mailto:' + C.correo; }
      } else if (/^\+?\d/.test(trozo)) {
        a = el('a', null, trozo); a.href = 'tel:+34' + telefono;
      } else {
        var url = /^https?:\/\//i.test(trozo) ? trozo : 'https://' + trozo;
        try {
          var u = new URL(url);
          if (u.protocol === 'https:' && hostPermitido(u.hostname)) {
            a = el('a', null, trozo); a.href = u.href;
            if (u.hostname.replace(/^www\./, '') !== location.hostname.replace(/^www\./, '')) {
              a.target = '_blank'; a.rel = 'noopener';
            }
          }
        } catch (e) {}
      }
      nodo.appendChild(doc.createTextNode(texto.slice(pos, m.index)));
      nodo.appendChild(a || doc.createTextNode(trozo));
      if (resto) nodo.appendChild(doc.createTextNode(resto));
      pos = m.index + m[0].length;
    }
    nodo.appendChild(doc.createTextNode(texto.slice(pos)));
  }

  /* ---------- Los botones de cierre (agenda, WhatsApp, llamar\u2026) ---------- */
  function mismaPagina(url) {
    try { var u = new URL(url, location.href); return u.origin === location.origin && u.pathname === location.pathname; }
    catch (e) { return false; }
  }
  function irA(url) {
    var u = new URL(url, location.href);
    if (mismaPagina(url) && u.hash) {
      var destino = doc.getElementById(u.hash.slice(1));
      if (destino) {
        cerrar(false);
        scrollTo({ top: Math.max(0, destino.getBoundingClientRect().top + scrollY - 96), behavior: sinMovimiento ? 'auto' : 'smooth' });
        return;
      }
    }
    location.href = u.href;
  }
  function hacer(accion) {
    var A = C.acciones[accion];
    if (!A) return;
    var objetivo = A.selector ? doc.querySelector(A.selector) : null;
    if (A.tipo === 'clic' && objetivo) { objetivo.click(); return; }
    if (A.tipo === 'desplegar' && objetivo) {
      cerrar(false);
      objetivo.open = true;
      objetivo.scrollIntoView({ behavior: sinMovimiento ? 'auto' : 'smooth', block: 'center' });
      var primero = objetivo.querySelector('input, textarea, select');
      if (primero) setTimeout(function () { primero.focus({ preventScroll: true }); }, sinMovimiento ? 0 : 450);
      return;
    }
    irA(A.url);
  }
  function botonAccion(accion) {
    var A = C.acciones[accion], texto = T.botones[accion];
    if (!A || !texto) return null;
    var li = el('li', 'cw-accion'), b;
    if (A.tipo === 'abrir') {
      // Si la p\xe1gina ya tiene ese enlace (con su mensaje preparado), se usa el suyo.
      var o = A.selector ? doc.querySelector(A.selector) : null;
      b = el('a', 'cw-boton');
      b.href = (o && o.href) || A.url;
      b.target = '_blank';
      b.rel = 'noopener';
    } else if (A.tipo === 'ir' && !mismaPagina(A.url)) {
      b = el('a', 'cw-boton');
      b.href = A.url;
      var hash = new URL(A.url, location.href).hash;
      // Al llegar a la otra p\xe1gina, la burbuja la baja hasta ese punto (si la p\xe1gina no lo hace sola).
      if (hash) b.addEventListener('click', function () { try { sessionStorage.setItem('cw-ir', hash); } catch (e) {} });
    } else {
      b = el('button', 'cw-boton');
      b.type = 'button';
      b.addEventListener('click', function () { hacer(accion); });
    }
    b.appendChild(doc.createTextNode(texto));
    b.appendChild(icono(ICONOS.flecha));
    li.appendChild(b);
    return li;
  }

  /* ---------- Pintar ---------- */
  function abajo() {
    if (!lista) return;
    lista.scrollTop = lista.scrollHeight;
  }
  function pintar(m) {
    var li = el('li', 'cw-msg ' + (m.q === 'v' ? 'cw-visitante' : 'cw-agente'));
    if (m.q === 'v') {
      li.appendChild(el('span', 'cw-solo-lector', T.tu || 'T\xfa: '));
      li.appendChild(doc.createTextNode(m.t));
    } else {
      li.appendChild(el('span', 'cw-solo-lector', (T.cabecera_titulo || '') + ': '));
      rellenar(li, m.t);
    }
    lista.appendChild(li);
    if (m.b) { var bot = botonAccion(m.b); if (bot) lista.appendChild(bot); }
  }
  function agregar(m) {
    estado.mensajes.push(m);
    guardar();
    pintar(m);
    abajo();
  }
  function escribiendo() {
    var li = el('li', 'cw-escribiendo');
    var puntos = el('span', 'cw-puntos');
    puntos.setAttribute('aria-hidden', 'true');
    puntos.appendChild(el('i')); puntos.appendChild(el('i')); puntos.appendChild(el('i'));
    li.appendChild(puntos);
    li.appendChild(el('span', null, T.escribiendo));
    lista.appendChild(li);
    abajo();
    return li;
  }
  function fijo(codigo) {
    var t = T.fijos[codigo];
    if (!t) return;
    agregar({ q: 'a', t: t, b: C.fijosBoton[codigo] || '' });
    if (/^tope_/.test(codigo)) { estado.fin = true; guardar(); bloquear(); }
  }
  function bloquear() {
    if (!campo) return;
    campo.disabled = true;
    enviar.disabled = true;
    campo.placeholder = '';
    raiz.classList.add('cw-cerrado');
  }
  function quitarSugerencias() {
    if (sugerencias && sugerencias.parentNode) sugerencias.parentNode.removeChild(sugerencias);
    sugerencias = null;
  }

  /* ---------- Hablar con el agente ---------- */
  function mandar(texto) {
    texto = String(texto || '').trim();
    if (!texto || ocupado || estado.fin) return;
    if (texto.length > C.largo) { fijo('largo'); return; }
    ocupado = true;
    enviar.disabled = true;
    quitarSugerencias();
    agregar({ q: 'v', t: texto });
    campo.value = '';
    ajustar();
    var esp = escribiendo();
    var ctl = window.AbortController ? new AbortController() : null;
    var reloj = setTimeout(function () { if (ctl) ctl.abort(); }, 50000);
    var fin = function () {
      clearTimeout(reloj);
      if (esp.parentNode) esp.parentNode.removeChild(esp);
    };
    var cuerpo = JSON.stringify({ c: estado.c, t: texto, p: location.pathname });
    // Un 502 es la puerta del servidor, que no llego a pasar el mensaje a n8n: se repite una vez.
    var pedir = function (intento) {
      return fetch(C.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: cuerpo,
        signal: ctl ? ctl.signal : undefined,
        credentials: 'omit',
        cache: 'no-store',
        referrerPolicy: 'strict-origin'
      }).then(function (r) {
        if (r.status === 502 && intento === 0) {
          return new Promise(function (listo) { setTimeout(listo, 800); }).then(function () { return pedir(1); });
        }
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
    };
    pedir(0).then(function (d) {
      fin();
      if (d && typeof d.c === 'string' && /^[0-9a-f-]{36}$/.test(d.c)) estado.c = d.c;
      if (d && d.ok && typeof d.t === 'string' && d.t) {
        agregar({ q: 'a', t: d.t.slice(0, 1500), b: (d.b && C.acciones[d.b]) ? d.b : '' });
      } else if (d && d.ok && d.f) {
        fijo(String(d.f));
      } else {
        fijo('error');
      }
    }).catch(function () {
      fin();
      fijo('error');
    }).then(function () {
      ocupado = false;
      if (!estado.fin) {
        enviar.disabled = false;
        if (finoPuntero && abierta) campo.focus({ preventScroll: true });
      }
    });
  }

  /* ---------- La ventana ---------- */
  function ajustar() {
    campo.style.height = 'auto';
    campo.style.height = Math.min(campo.scrollHeight + 2, 132) + 'px';
    var n = campo.value.length;
    if (n > C.largo - 80) { cuenta.textContent = n + ' / ' + C.largo; cuenta.hidden = false; }
    else cuenta.hidden = true;
  }
  function ajustarPantalla() {
    if (!abierta || !window.visualViewport) return;
    var v = window.visualViewport;
    ventana.style.setProperty('--cw-alto', v.height + 'px');
    ventana.style.setProperty('--cw-arriba', v.offsetTop + 'px');
  }
  function montar() {
    if (montado) return;
    montado = true;
    ventana = el('section', 'cw-ventana');
    ventana.id = 'cw-ventana';
    ventana.setAttribute('role', 'dialog');
    ventana.setAttribute('aria-modal', 'false');
    ventana.setAttribute('aria-labelledby', 'cw-titulo');
    ventana.hidden = true;

    var cab = el('header', 'cw-cabecera');
    var avatar = el('span', 'cw-avatar');
    avatar.appendChild(icono(C.icono));
    var nombres = el('div', 'cw-nombres');
    titulo = el('h2', 'cw-titulo', T.cabecera_titulo);
    titulo.id = 'cw-titulo';
    titulo.tabIndex = -1;
    nombres.appendChild(titulo);
    nombres.appendChild(el('p', 'cw-sub', T.cabecera_sub));
    var x = el('button', 'cw-cerrar');
    x.type = 'button';
    x.setAttribute('aria-label', T.cerrar || 'Cerrar el chat');
    x.appendChild(icono(ICONOS.cerrar));
    x.addEventListener('click', function () { cerrar(true); });
    cab.appendChild(avatar); cab.appendChild(nombres); cab.appendChild(x);

    lista = el('ol', 'cw-mensajes');
    lista.setAttribute('role', 'log');
    lista.setAttribute('aria-live', 'polite');
    lista.setAttribute('aria-label', T.conversacion || 'Conversaci\xf3n');
    lista.tabIndex = 0;
    pintar({ q: 'a', t: C.saludo });
    estado.mensajes.forEach(pintar);

    if (!estado.mensajes.length && T.sugerencias && T.sugerencias.length) {
      sugerencias = el('div', 'cw-sugerencias');
      sugerencias.setAttribute('role', 'group');
      sugerencias.setAttribute('aria-label', T.ejemplos || 'Preguntas de ejemplo');
      T.sugerencias.forEach(function (s) {
        var b = el('button', 'cw-chip', s);
        b.type = 'button';
        b.addEventListener('click', function () { mandar(s); });
        sugerencias.appendChild(b);
      });
    }

    form = el('form', 'cw-form');
    form.noValidate = true;
    var etiqueta = el('label', 'cw-solo-lector', T.placeholder);
    etiqueta.htmlFor = 'cw-campo';
    campo = el('textarea', 'cw-campo');
    campo.id = 'cw-campo';
    campo.rows = 1;
    campo.maxLength = C.largo;
    campo.placeholder = T.placeholder;
    campo.setAttribute('enterkeyhint', 'send');
    campo.autocomplete = 'off';
    enviar = el('button', 'cw-enviar');
    enviar.type = 'submit';
    enviar.setAttribute('aria-label', T.enviar || 'Enviar');
    enviar.appendChild(icono(ICONOS.enviar));
    cuenta = el('span', 'cw-cuenta');
    cuenta.hidden = true;
    cuenta.setAttribute('aria-live', 'polite');
    form.appendChild(etiqueta); form.appendChild(campo); form.appendChild(enviar); form.appendChild(cuenta);
    form.addEventListener('submit', function (e) { e.preventDefault(); mandar(campo.value); });
    campo.addEventListener('input', ajustar);
    campo.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); mandar(campo.value); }
    });

    var pie = el('p', 'cw-pie');
    pie.appendChild(doc.createTextNode(T.aviso_pie + ' '));
    var priv = el('a', null, C.privacidadTexto);
    priv.href = C.privacidad;
    if (!mismaPaginaOrigen(C.privacidad)) { priv.target = '_blank'; priv.rel = 'noopener'; }
    pie.appendChild(priv);

    ventana.appendChild(cab);
    ventana.appendChild(lista);
    if (sugerencias) ventana.appendChild(sugerencias);
    ventana.appendChild(form);
    ventana.appendChild(pie);
    ventana.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); cerrar(true); }
    });
    raiz.appendChild(ventana);
    if (estado.fin) bloquear();
  }
  function mismaPaginaOrigen(url) {
    try { return new URL(url, location.href).origin === location.origin; } catch (e) { return true; }
  }
  function abrir() {
    montar();
    abierta = true;
    ventana.hidden = false;
    raiz.classList.add('cw-abierto');
    doc.documentElement.classList.add('cw-con-ventana');
    lanzador.setAttribute('aria-expanded', 'true');
    ajustarPantalla();
    abajo();
    if (finoPuntero && !estado.fin) campo.focus({ preventScroll: true });
    else titulo.focus({ preventScroll: true });
    reponer();
  }
  function cerrar(devolverFoco) {
    if (!abierta) return;
    abierta = false;
    ventana.hidden = true;
    raiz.classList.remove('cw-abierto');
    doc.documentElement.classList.remove('cw-con-ventana');
    lanzador.setAttribute('aria-expanded', 'false');
    if (devolverFoco) lanzador.focus({ preventScroll: true });
    reponer();
  }

  /* ---------- La burbuja ---------- */
  function vigilarBarra() {
    // Si la web tiene una barra fija abajo (en el m\xf3vil), la burbuja se pone encima.
    var barra = C.barra ? doc.querySelector(C.barra) : null;
    if (!barra) return;
    var mirar = function () {
      var r = barra.getBoundingClientRect();
      var visible = getComputedStyle(barra).display !== 'none' && r.height > 0 && r.top < innerHeight - 4;
      raiz.style.setProperty('--cw-abajo', visible ? Math.round(innerHeight - r.top) + 'px' : '0px');
    };
    new MutationObserver(mirar).observe(barra, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    barra.addEventListener('transitionend', mirar);
    addEventListener('resize', mirar);
    mirar();
  }
  function vigilarHueco() {
    // La burbuja se aparta para no tapar lo que importa de la web: en el m\xf3vil, mientras se escribe
    // en un formulario de la p\xe1gina (el teclado la subir\xeda encima), y siempre que se vean las zonas
    // de C.ocultarEn (la agenda o el formulario de contacto, donde ya se est\xe1 cerrando).
    var escribiendo = false, vistas = [];
    var tactil = matchMedia('(pointer: coarse), (max-width: 599px)');
    var poner = function () {
      // Si el foco est\xe1 en la burbuja (al cerrar el chat vuelve a ella), no se esconde.
      raiz.classList.toggle('cw-apartada', !abierta && doc.activeElement !== lanzador && ((escribiendo && tactil.matches) || vistas.some(Boolean)));
    };
    reponer = poner;
    lanzador.addEventListener('blur', function () { setTimeout(poner, 0); });
    var campo = 'input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=reset]):not([type=range]),textarea,select,[contenteditable=""],[contenteditable="true"]';
    doc.addEventListener('focusin', function (e) {
      var t = e.target;
      escribiendo = !!(t && t.matches && !raiz.contains(t) && t.matches(campo));
      poner();
    });
    doc.addEventListener('focusout', function () { escribiendo = false; setTimeout(poner, 0); });
    if (!C.ocultarEn || !C.ocultarEn.length || !('IntersectionObserver' in window)) return;
    var zonas = [];
    C.ocultarEn.forEach(function (sel) {
      Array.prototype.forEach.call(doc.querySelectorAll(sel), function (z) { if (zonas.indexOf(z) < 0) zonas.push(z); });
    });
    if (!zonas.length) return;
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) { vistas[zonas.indexOf(en.target)] = en.isIntersecting; });
      poner();
    });
    zonas.forEach(function (z) { io.observe(z); });
  }
  function llegar() {
    var ir = null;
    try { ir = sessionStorage.getItem('cw-ir'); sessionStorage.removeItem('cw-ir'); } catch (e) {}
    if (!ir || ir !== location.hash) return;
    var destino = doc.getElementById(ir.slice(1));
    if (!destino) return;
    requestAnimationFrame(function () {
      // Un poco por encima, para que no quede debajo de la cabecera fija de la web.
      if (destino.offsetParent !== null) scrollTo(0, Math.max(0, destino.getBoundingClientRect().top + scrollY - 96));
    });
  }
  function iniciar() {
    leer();
    llegar();
    raiz = el('div', 'cw');
    raiz.setAttribute('data-cw', '');
    lanzador = el('button', 'cw-lanzador');
    lanzador.type = 'button';
    lanzador.setAttribute('aria-haspopup', 'dialog');
    lanzador.setAttribute('aria-expanded', 'false');
    lanzador.setAttribute('aria-controls', 'cw-ventana');
    lanzador.setAttribute('aria-label', T.lanzador_aria);
    lanzador.appendChild(icono(C.icono));
    lanzador.appendChild(el('span', 'cw-lanzador-texto', T.lanzador));
    lanzador.addEventListener('click', function () { abierta ? cerrar(true) : abrir(); });
    raiz.appendChild(lanzador);
    doc.body.appendChild(raiz);
    vigilarBarra();
    vigilarHueco();
    if (window.visualViewport) {
      visualViewport.addEventListener('resize', ajustarPantalla);
      visualViewport.addEventListener('scroll', ajustarPantalla);
    }
  }
  iniciar();
})();
