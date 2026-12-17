# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Familia y amigos cercanos de Luis José Avendaño. Reciben un enlace personal (normalmente por WhatsApp) y lo abren casi siempre en el teléfono, en un momento tranquilo de diciembre, para leer un saludo navideño dirigido a ellos.

## Product Purpose

Tarjeta de Navidad 2026 digital y personalizada. Cada destinatario abre un sobre cerrado con el sello de Avelujo y lee la carta de Luis José, encabezada con su nombre. Éxito: que la persona sienta que la carta fue escrita para ella y la lea completa.

## Positioning

Es una carta personal, no una felicitación masiva: el sello propio, la firma manuscrita y el saludo con el nombre de cada destinatario la distinguen de una imagen reenviada.

## Operating Context

- Enlace por destinatario: `/?guest=<uuid>`. El UUID es el secreto del enlace.
- Luis José (o quien le ayude) gestiona los destinatarios desde `/admin`: nombre y sexo.
- Datos en Supabase (`public.guests`, `public.admin_users`), solo accesibles desde el servidor.

## Capabilities and Constraints

- Solo lectura para el destinatario: sin confirmación de asistencia ni registro de regalos en la vista pública.
- Saludo automático: "Querido {nombre}" / "Querida {nombre}" / "Querido/a {nombre}" según el campo `gender`.
- La carta debe abrirse rompiendo/levantando el sello de lacre de Avelujo.
- Stack existente: Next.js 16, React 19, Tailwind 4, `motion`, Bun.

## Brand Commitments

- "Avelujo": marca personal de Luis José Avendaño. Sello de lacre cobre/rosa con una "A", un colibrí y una rama de olivo (`public/xmas/seal.png`, extraído del PDF a 387×211; se necesita una versión en alta resolución).
- Firma manuscrita de Luis José (`public/xmas/signature.png`).
- Tono: cálido, espiritual (cita bíblica), agradecido, sencillo.
- Referencia estética pedida por el usuario: tarjeta navideña al estilo Ralph Lauren.

## Evidence on Hand

Texto definitivo de la carta en `/home/javier/Downloads/TARJETA DE NAVIDAD 2026 (3).pdf`: título "Luz, Gratitud y Esperanza.", cita de Romanos 15:13, dos párrafos, cierre "¡Feliz Navidad y un venturoso Año Nuevo 2027, llenos de luz, paz y bendición!", "Con todo mi afecto," y firma. No inventar texto adicional sin aprobación.

## Product Principles

1. La carta es lo importante: todo lo demás (sobre, sello, ornamento) la presenta, no compite con ella.
2. Se siente hecha a mano y personal, nunca como una plantilla.
3. Legible primero en el teléfono, con calma; nada de prisa ni de efectos que interrumpan la lectura.
4. Lo privado sigue privado: el enlace no expone datos de otros destinatarios.

## Accessibility & Inclusion

Destinatarios de todas las edades, incluidas personas mayores: texto de carta a tamaño cómodo, contraste alto, y la animación del sello debe respetar `prefers-reduced-motion`.
