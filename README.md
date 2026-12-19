# xmas-avelujo-invitation

Producto derivado de `nuptial-invitation`, con Supabase como almacén de datos.

Tarjeta de Navidad 2026 de Luis José Avendaño (Avelujo), personalizada por
destinatario. Cada persona recibe un enlace con su propio identificador; al romper
el sello, la carta la saluda por su nombre.

```
https://<tu-dominio>/?guest=<uuid-del-destinatario>
```

Sin `guest` (o con uno que no existe) se muestra la carta con el saludo general.
Vista previa sin datos: `/preview?nombre=María&genero=f`.

Los invitados y las cuentas del panel viven en Supabase (Postgres). Sin
Supabase configurado, la app sigue funcionando con los archivos `data/*.json`.

## Requisitos

- [Bun](https://bun.sh) 1.4 o superior
- Node.js 20 o superior (para los scripts auxiliares)

## Puesta en marcha

```bash
bun install
cp .env.example .env.local     # rellena ADMIN_SESSION_SECRET y las de Supabase
# ejecuta supabase/migrations/0001_init.sql en el SQL editor de Supabase
bun run password               # imprime el INSERT del usuario admin; ejecútalo en Supabase
bun run dev
```

Abre `http://localhost:3000/admin`, entra con el usuario que acabas de crear y
añade invitados. Cada uno recibe un enlace `/?guest=<uuid>`.

## Variables de entorno

| Variable | Obligatoria | Para qué sirve |
| --- | --- | --- |
| `ADMIN_SESSION_SECRET` | Sí | Firma la cookie de sesión. Mínimo 32 caracteres. Sin ella el panel no deja entrar a nadie. |
| `SUPABASE_URL` | Para Supabase | URL del proyecto (Project Settings → API). |
| `SUPABASE_SERVICE_ROLE_KEY` | Para Supabase | Clave **service role**. Solo servidor: nunca con prefijo `NEXT_PUBLIC_`. |
| `DATA_DRIVER` | No | Fuerza el almacén: `supabase`, `json` o `blob`. Por defecto se elige solo. |
| `BLOB_READ_WRITE_TOKEN` | No | Solo para el driver `blob` (Vercel Blob). |

Genera el secreto con:

```bash
openssl rand -hex 32
```

## Dónde viven los datos

`lib/data/store.ts` elige el almacén en este orden: `DATA_DRIVER` si está
definido; si no, Supabase cuando existen sus dos variables; si no, Blob cuando
existe su token; si no, los archivos JSON.

- **Supabase** — tablas `public.guests` y `public.admin_users`, creadas por
  `supabase/migrations/0001_init.sql`. RLS está activado **sin políticas**: la
  anon key no puede leer ni escribir nada. Todo el acceso pasa por el servidor
  de Next.js (`lib/supabase/server.ts`) con la service role key, y las rutas de
  API siguen limitando qué campos puede tocar un invitado. La importación del
  panel llama a la función `replace_guests`, que reemplaza la lista en una sola
  transacción.
- **`data/invitados.json` y `data/usuarios.json`** — por defecto, y siempre en
  desarrollo. Las escrituras son atómicas y se serializan con un cerrojo para que
  dos peticiones simultáneas no se pisen.
- **Vercel Blob** — cuando existe `BLOB_READ_WRITE_TOKEN`.

El desarrollo local usa el archivo; en Vercel hay que activar el Blob, porque el
filesystem de una función serverless no se conserva entre invocaciones.

### `data/invitados.json`

```json
[
  {
    "id": "8de7942d-5be7-433d-a6ae-f71d345a0ecf",
    "full_name": "María García",
    "email": "maria@example.com",
    "gender": "female",
    "plus_ones": 2,
    "is_courtesy": false,
    "courtesy_plus_ones": 0,
    "is_godparent": true,
    "is_attending": null,
    "phone": null,
    "gift_type": null,
    "gift_description": null,
    "gift_amount_usd": null,
    "gift_amount_bs": null,
    "created_at": "2026-01-01T12:00:00.000Z",
    "updated_at": "2026-01-01T12:00:00.000Z"
  }
]
```

El `id` es un UUID y a la vez el secreto del enlace. Cualquiera que lo adivine
ve la invitación de esa persona, así que trátalo como una credencial: no lo
publicues en listas, imágenes de redes sociales ni capturas.

`gender` es `"male"`, `"female"` o `null`, y decide el saludo (`Querido` /
`Querida` / `Querido/a`) y el texto de padrino o madrina. `gift_type` solo
acepta `fisico`, `efectivo`, `pago_movil`, `binance`, `paypal` u `otro`.

### `data/usuarios.json`

Cuentas del panel. La contraseña nunca se guarda en claro: es `scrypt` con una
sal por usuario.

```bash
bun run password
```

Imprime el objeto que hay que añadir al arreglo. El script pide la contraseña de
forma interactiva si no se le pasa como argumento, para que no quede en el
historial del shell.

## Panel de administración

`/admin`, detrás de login. Se protege con `proxy.ts` y las sesiones se vuelven a
comprobar en cada ruta de API, así que el bloqueo no depende de una sola capa.

- Listado con confirmación y regalo de cada invitado, ordenados del más reciente
  al más antiguo, refrescado cada 15 segundos
- Crear invitados, editar nombre y sexo, borrar
- Importar un `invitados.json`

La cookie de sesión es un payload firmado con HMAC-SHA256 que incluye expiración.
El rol no se toma de la cookie: `lib/auth/server.ts` relee el usuario del archivo
en cada petición, así que falsificarla no concede nada.

## API

Públicas, necesitan el UUID del invitado:

```
POST /api/rsvp   { guestId, attending }
POST /api/gift   { guestId, gift_type, gift_amount_bs?, gift_amount_usd?, gift_description? }
```

Del panel, necesitan la cookie de sesión:

```
GET    /api/admin/guests
POST   /api/admin/guests          { full_name, email, gender?, plus_ones?, ... }
PATCH  /api/admin/guests/<id>
DELETE /api/admin/guests/<id>
POST   /api/admin/import          [ ...invitados ]
GET    /api/admin/session
```

`/api/rsvp` solo puede cambiar `is_attending`, y `/api/gift` solo los campos del
regalo. Un invitado que manipule su propia petición no puede tocar su nombre, su
correo ni el número de acompañantes.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `bun run dev` | Servidor de desarrollo |
| `bun run build` | Build de producción |
| `bun run start` | Sirve el build |
| `bun run password` | Genera un usuario admin: imprime el `INSERT` para Supabase y la entrada para `data/usuarios.json` |

## Despliegue en Vercel

1. Sube el repositorio y deja que Vercel detecte Next.js.
2. Ejecuta `supabase/migrations/0001_init.sql` en el proyecto de Supabase.
3. Crea el usuario admin con `bun run password` y ejecuta el `INSERT` impreso.
4. En Vercel añade `ADMIN_SESSION_SECRET` (`openssl rand -hex 32`),
   `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.
5. Despliega y entra a `/admin`.

## Problemas frecuentes

**El panel responde 307 a `/admin/login` en bucle.** `ADMIN_SESSION_SECRET`
cambió después de emitir la cookie, así que las sesiones viejas dejan de
firmarse. Vuelve a entrar.

**`/admin` dice "Acceso denegado" a un invitado legítimo.** El enlace necesita el
UUID completo, no el prefijo que se pegó en el chat. El UUID tiene 36 caracteres
con guiones.

**Las confirmaciones no persisten en Vercel.** Faltan `SUPABASE_URL` o
`SUPABASE_SERVICE_ROLE_KEY`; sin ellas se escribe en el disco de la función y se
pierde.

**Errores `[supabase] ... permission denied`.** Se está usando la clave anon en
vez de la service role: con RLS sin políticas, la anon no ve nada.

**Errores `relation "public.guests" does not exist`.** Falta ejecutar
`supabase/migrations/0001_init.sql`.

**Un invitado aparece con datos de otro.** En `/admin` se puede editar el nombre
de cualquiera; revisa que el enlace enviado sea el UUID correcto.
