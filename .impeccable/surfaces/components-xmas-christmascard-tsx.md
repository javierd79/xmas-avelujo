---
version: 1
slug: "components-xmas-christmascard-tsx"
primary_target: "components/xmas/ChristmasCard.tsx"
related_targets: ["app/preview/page.tsx","app/page.tsx"]
---

# Tarjeta de Navidad 2026 (vista pública)

Scope: `/` (por destinatario, `?guest=<uuid>`) y `/preview` (aprobación, nombre y género por query). Modo: Experience: la carta es la obra, el visitante está dentro de ella desde el primer viewport.

Audiencia: familia y amigos de Luis José, en el teléfono, en casa, de noche, con luz cálida de diciembre. Trabajo: abrir el sobre, leer la carta completa. Sin acciones adicionales (sin RSVP ni regalos).

Contenido: texto íntegro del PDF "TARJETA DE NAVIDAD 2026"; saludo "Querido/Querida/Querido/a {nombre}" por género. Recursos: `public/xmas/seal.png` (sello Avelujo, baja resolución: pedir original), `public/xmas/signature.png`.

Momento memorable: romper el lacre con el dedo.

Pendiente: sello en alta resolución; si habrá música; URL/OG definitivos.

## Direction contract

THESIS: Papelería de temporada heritage, al estilo de las tarjetas de Ralph Lauren: un sobre real que se abre rompiendo el lacre de Avelujo. Rechaza la felicitación-imagen (copos, rojo plano, letras navideñas) y el sobre en video de la boda.

OWN-WORLD: Mesa vestida con tartán rojo de lana (rojo Royal Stewart con bandas azul marino, hilo dorado y blanco; sarga y pelusa visibles) bajo una lámpara cálida arriba a la izquierda: todas las sombras caen abajo a la derecha. Sobre de cartulina verjurada marfil (formación de algodón, líneas de molde casi invisibles, cada solapa iluminada distinto) con forro de tartán rojo fino; lacre cobre; destinatario escrito en tinta de pluma azul marino. Carta en cartulina de algodón con canto dorado, doble filete rojo profundo, sello en seco de Avelujo, títulos en relieve tipográfico. Libre Caslon Display/Text, Pinyon Script para la caligrafía. (Paleta cambiada de verde a rojo a pedido del usuario el 2026-12-17.)

STORY: El destinatario ve un sobre con su nombre, entiende que es para él, rompe el sello, lee la carta entera y termina en la firma manuscrita de Luis José y el lacre.

FIRST VIEWPORT: Tartán a sangre con viñeta. Sobre marfil centrado, ~88vw, máx 580px o 64dvh de alto (en escritorio 460px se perdía en la pantalla), proporción 1.42:1 (deja espacio al lacre y al nombre), solapa triangular cerrada; lacre (~28% del ancho del sobre) en la punta de la solapa. "Para {nombre}" en Pinyon, tinta azul marino, sobre el cuerpo del sobre. Debajo, el control "Romper el sello" en versalitas Caslon marfil.

FORM: Dirección fijada por el usuario (papelería navideña Ralph Lauren). Interacción firma: el lacre se agrieta en dos mitades que caen, la solapa gira y revela el forro de tartán, la carta sube del sobre y esa misma hoja crece hasta la hoja de lectura (layoutId compartido), y el texto aparece al final. Movimiento: ease-out exponencial; con reduced-motion, fundido directo. seed: none (direction pinned by user)

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
