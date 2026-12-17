# Video de apertura del sobre (Navidad 2026)

La tarjeta usa una apertura filmada, igual que la invitación de boda, cuando existen estos dos archivos:

- `public/xmas/sobre.jpg`: primer cuadro del video (foto fija), 1920×1080, JPG calidad ~85.
- `public/xmas/sobre.mp4`: H.264, 1920×1080, 4–6 s, sin audio, idealmente < 5 MB.

Si faltan, se muestra el sobre dibujado. Para comparar: `/preview?sobre=dibujado`.

## Paso 1: foto fija (generador de imagen, con `public/xmas/seal.png` como referencia del lacre)

> Overhead flat-lay photograph, shot straight down, of the back of a luxury ivory cotton-paper envelope
> lying on a red Royal Stewart wool tartan blanket (deep red with navy and thin gold lines), Ralph Lauren
> holiday editorial style. The envelope's triangular flap is closed with a copper-rose wax seal stamped with
> a monogram "A" with an olive branch and a small hummingbird and the word "velujo" (use the reference image
> exactly). Subtle blind-embossed holly leaves and pine sprigs on the envelope paper. Warm window light
> from the upper left, soft shadows falling to the lower right, shallow depth of field, visible paper fibers
> and wool texture, photorealistic, 16:9, envelope fills ~70% of the frame, seal centered.

## Paso 2: video (generador de video, imagen a video, usando la foto del paso 1 como primer cuadro)

> Static overhead camera, no camera movement. An invisible force presses the copper wax seal; it cracks
> cleanly into two pieces that fall away to the sides onto the tartan. The envelope flap slowly lifts and
> folds open toward the top, revealing a red tartan envelope lining inside and the top edge of an ivory
> card. Realistic paper physics, warm upper-left light, photorealistic, 5 seconds, ends still.

Consejos:
- Si el generador cambia el lacre, rehacer el paso 1 hasta que el monograma se lea bien; el video hereda lo que tenga la foto.
- Que el último cuadro sea tranquilo (solapa abierta, sin movimiento): la carta aparece justo después.
- Comprimir: `ffmpeg -i entrada.mp4 -an -vcodec libx264 -crf 24 -preset slow -movflags +faststart public/xmas/sobre.mp4`
- Foto fija desde el video: `ffmpeg -i public/xmas/sobre.mp4 -frames:v 1 -q:v 3 public/xmas/sobre.jpg`
