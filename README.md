# Web de venta de Kontrol

La web de una página de Kontrol, servida en `kontrolapp.es` (antes `kontrol.delamotech.es`, que ahora redirige)
por un nginx detrás del Traefik del VPS. De momento es un borrador para enseñar: no sale en Google
(cabecera `X-Robots-Tag` y `web/robots.txt`).

- `web/`: lo que se publica, tal cual (la fuente está en `~/Desktop/Agencia IA/KONTROL/WEB/`).
- `nginx-web.conf`: la configuración de nginx (fuera de `web/` a propósito).
- `docker-compose.kontrolweb.yml`: el contenedor y sus etiquetas de Traefik.

**Primera vez (VPS):**

```
cd /root && git clone https://github.com/pdelamo/kontrol-web.git && cd kontrol-web && docker compose -p kontrolweb -f docker-compose.kontrolweb.yml up -d
```

**El chat de Teresa:** `web/chat.js` y `web/chat.css` llegan ya montados desde la carpeta del chat de Kontrol (`Kontrol/chat-web`, fuera de este repo): aquí no se editan a mano y aquí no van nunca sus instrucciones. Los cargan dos líneas, justo antes de `</head>`, en `web/index.html` y en la plantilla de `seo/construir.py` (así las llevan también las páginas que genera):

```
<link rel="stylesheet" href="/chat.css" data-chat-web>
<script src="/chat.js" defer data-chat-web></script>
```

Si llega otra portada (los zips de Luis), hay que volver a ponerlas en su `index.html`.

**Cada versión nueva:** `cd /root/kontrol-web && git pull` (no hay nada que construir ni reiniciar).

DNS (Hostinger): en kontrolapp.es, **A** `@` → `187.124.113.210` y **CNAME** `www` → `kontrolapp.es`; en delamotech.es, el **A** `kontrol` → `187.124.113.210` se deja (redirige).
