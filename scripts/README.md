# Scripts de apoyo

Herramientas que se lanzan a mano, fuera de la aplicación. Ninguna
se ejecuta en el build ni en el deploy.

> **Antes de lanzar cualquiera que escriba en la base de datos:** los
> datos de desarrollo son reales y no se ejecuta nada contra
> producción sin aprobarlo antes. Las que lo admiten arrancan en
> modo prueba (*dry run*) y solo escriben con `--ejecutar`.

## `scripts/`

| Script | Qué hace | Escribe en | Uso |
| --- | --- | --- | --- |
| `migrar-storage.mjs` | Sube los archivos locales de `storage/` y `public/` a Vercel Blob y actualiza sus URLs. Nunca borra un archivo local. | Vercel Blob + BD | `node scripts/migrar-storage.mjs` (prueba) · `--ejecutar` |
| `probar-blob.mjs` | Prueba la conexión con Vercel Blob: sube un objeto a cada almacén, lo lee y lo borra. | Vercel Blob (objetos de prueba, que borra al terminar) | `node scripts/probar-blob.mjs` |
| `rellenar-miniaturas-bloqueadas.ts` | Genera la miniatura desenfocada (32 px, data URI) de los recursos «solo para registrados» que no la tienen, desde su portada. Idempotente. | BD (solo `miniaturaBloqueada`) | `npx tsx scripts/rellenar-miniaturas-bloqueadas.ts` (prueba) · `--ejecutar --host=<host que imprime la prueba>` |
| `rellenar-marca-agua.ts` | Pasa las imágenes de recurso de antes de la marca a original privado + copia con marca y cambia sus URLs. No borra nada del almacén; deja un registro para revertir. | Vercel Blob + BD | `npx tsx scripts/rellenar-marca-agua.ts` (prueba) · `--ejecutar --host=<host>` · `--revertir=<registro> --host=<host>` |
| `regenerar-miniaturas-bloqueadas.ts` | Rehace las miniaturas de los recursos «solo para registrados» generadas con un desenfoque anterior (ya no se envían a nadie). Idempotente. | BD (solo `miniaturaBloqueada`) | `npx tsx scripts/regenerar-miniaturas-bloqueadas.ts` (prueba) · `--ejecutar --host=<host que imprime la prueba>` |
| `seed-categorias.mjs` | Crea las categorías comerciales que falten, reasigna productos, rellena `fileFormat` y aplica la etiqueta «pack». | BD | `node scripts/seed-categorias.mjs` (prueba) · `--ejecutar` |
| `regenerar-indice-css.mjs` | Recalcula los rangos de línea del índice de secciones de `src/app/globals.css` desde los banners reales del cuerpo. No toca la base. Sale con error si una sección del índice no tiene banner, o al revés. | `src/app/globals.css`, y solo con `--ejecutar` | `node scripts/regenerar-indice-css.mjs` (prueba) · `--ejecutar` · opcional: la ruta de otra copia, para comprobar |

Los `.mjs` leen `.env` y `.env.local` por su cuenta, porque corren fuera
de Next; el `.ts` toma `DATABASE_URL` del entorno o de `.env` (Prisma).
No imprimen tokens. `regenerar-indice-css.mjs` es la excepción: no toca la
base de datos ni lee variables de entorno, solo reescribe los números del
índice de la hoja de estilos.

## `prisma/` (rellenos históricos)

Se escribieron una sola vez, al añadir cada tabla o columna, para
completar los datos anteriores. Son idempotentes: repetirlos no
duplica nada. No tienen modo prueba: escriben al lanzarlos.

| Script | Qué rellena | Uso |
| --- | --- | --- |
| `backfill-dimensiones.ts` | Ancho y alto reales de portadas e imágenes de galería sin medidas. | `npx tsx prisma/backfill-dimensiones.ts` |
| `backfill-licencias.ts` | Licencias de las compras pagadas antes de que existieran. | `npx tsx prisma/backfill-licencias.ts` |
| `backfill-notificaciones.ts` | Notificaciones de hechos anteriores a la tabla `Notification`, marcadas como leídas. | `npx tsx prisma/backfill-notificaciones.ts` |

`prisma/seed.ts` (`npm run db:seed`), `schema.prisma` y las
migraciones no son scripts de apoyo y no se describen aquí.
