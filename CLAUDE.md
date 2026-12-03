# RcktX · reglas del proyecto

Marketplace de recursos digitales (flyers y diseños para DJs, eventos,
social media y corporativos) de Rckt Studio™. Repo `Jeyderht/rcktdmg`.

El dueño es Jeyder (Perú, zona `America/Lima`) y trabaja en español.

---

## Cómo responder

Directo, en español, sin relleno. Si falta un dato, pedirlo en vez de
suponer.

---

## Flujo de trabajo

```
rama + PR en BORRADOR  →  Vercel genera la URL de vista previa
→  el dueño la prueba en el teléfono  →  dice «une el PR»
→  merge a main  →  Vercel despliega a producción
```

- **Una rama y un PR por tema.** Nada de mezclar asuntos.
- **Todo PR queda en BORRADOR** hasta que el dueño diga «une el PR».
- **No hacer push hasta que diga «sube».** Commitear en local está bien;
  publicar la rama, no.
- **Nunca unir el PR por iniciativa propia.** Lo une él.

## Reglas que no se rompen

- **Nunca `git add -A`.** Siempre archivos concretos, por nombre.
- **No correr `next build` con `next dev` activo.** Comprobar antes que
  no haya nada escuchando en el puerto 3000.
- **No tocar el flujo Order / Payment / Download** hasta que se decida
  la pasarela de pago (ver «Pendiente de decidir»).
- Las **variables de entorno nuevas** necesitan un *Redeploy* de
  Production en Vercel para aplicar: crearlas no basta.

## Archivos que no se abren ni se muestran

Nunca leer, imprimir ni volcar su contenido, y **nunca secretos en el
chat**:

```
.env                        .env.local              .env.production.local
rcktdmg-backup.dump         recovery-codes.txt      pswrd.txt
reset-admin.js
```

Están en `.gitignore` y sin seguimiento, pero varios siguen en la raíz
del repo: conviene sacarlos de la carpeta del proyecto.

## Base de datos

- **Migraciones solo con confirmación explícita del dueño y backup
  previo.** Nunca por iniciativa propia.
- **Prohibido en la base local:** `prisma migrate reset`, `prisma db push`
  y cualquier borrado masivo. Tiene datos que hay que conservar.
- 28 migraciones en `prisma/migrations/`. El esquema está en
  `prisma/schema.prisma` (modelos `User`, `Product`, `Pack`, `Order`,
  `Payment`, `Download`, `License`, `Subscription`…; roles `ADMIN`,
  `CREATOR`, `CLIENT`).

---

## Decisiones de diseño tomadas

No revertir ninguna de estas sin preguntar. Si un `revert` amplio las
barre sin querer, avisar antes de dar nada por bueno.

### Miniatura del recurso bloqueado — variante B

Ancho 24 px, alto máximo 48, sigma 4,5, webp en calidades 90 / 75 / 60,
prefijo de caché `v=3`.

Archivos: `src/lib/miniatura-bloqueada.ts`, `src/lib/vista-recurso.ts`
(`PREFIJO_MINIATURA`).

**No cambiar.** La imagen real nunca se envía al cliente: el servidor
manda solo esa miniatura diminuta ya desenfocada.

### Tarjeta bloqueada (visitante sin sesión)

- Velo **plano 0,32**.
- Lo que va encima (aviso, candado, precio, «Pack», guardar) lleva
  **pastilla de vidrio oscuro 0,5** y va en blanco, en los dos temas.
- **Sin sombras** (`text-shadow` ni `box-shadow`) en nada de lo que va
  sobre el velo.
- Desenfoque **proporcional** al ancho del marco: `blur(4cqw)` sobre
  `.rk-bloqueo-marco`. Con `blur(5px)` fijo se ve la rejilla de la
  miniatura en las tarjetas de 4 columnas y en la ficha.

El velo solo da 2,23:1 sobre una portada blanca; con la pastilla de
vidrio sube a 7,26:1. El vidrio oscuro no es decorativo: es lo que
sostiene la legibilidad. El texto es de 8,5 px en negrita, así que no
cuenta como «texto grande» para WCAG y necesita 4,5:1 como mínimo.

Archivos: §77 de `src/app/globals.css`,
`src/components/tienda/FondoBloqueado.tsx`,
`src/components/tienda/AvisoBloqueo.tsx`.

### Texto del aviso bloqueado

Dice **«Para miembros»** (el CSS del §77 lo pone en mayúsculas). Ya **no**
dice «Vista previa para…». Las etiquetas de lector de pantalla de
`ProductCard.tsx` y `GaleriaTienda.tsx` siguen el mismo texto, para no
dejar varias redacciones distintas.

### Descartado

- QR de Yape manual.

> **Estado al 3 de diciembre de 2026:** las tres decisiones de arriba
> viven en la rama `tarjeta-bloqueada-sin-sombras` (PR #65) y **todavía
> no están en producción**. El `revert` `c81feb8` del 1 de diciembre
> devolvió producción al estado del PR #63 y, de paso, barrió la
> variante B (la dejó en 16 px, sigma 5, `v=2`). El #65 la restaura.
> Al volver a guardar un recurso bloqueado desde el panel de creador,
> su miniatura se genera con lo que haya en producción en ese momento:
> conviene hacerlo **después** de unir el #65.

## Pendiente de decidir

- **Pasarela de pago: Izipay o Culqi.** Hasta entonces no se toca el
  flujo Order / Payment / Download. Izipay se integraría al final.
- Qué hacer con las URLs antiguas de imágenes sin marca de agua, y si
  el relleno de marca entra en slider, packs y colecciones.

---

## Orientación del repo

**Stack:** Next.js 15 (App Router) · React 19 · Tailwind 3 ·
Prisma 6 + PostgreSQL. Base en Neon (`sa-east-1`). Despliegue en Vercel
(`rcktdmg.vercel.app`). Blob de Vercel: tienda pública `rcktdmg-media`
y privada `rcktdmg-files`.

**Colores de marca:** verde `#5eeaa0`, negro `#0b0b0c`.

**Scripts de npm**

| Script | Qué hace |
|---|---|
| `dev` | `next dev` |
| `build` | `next build` (no con `dev` activo) |
| `lint` | `eslint .` |
| `test` | 78 pruebas con `tsx --test` sobre `src/lib` |
| `test:db` | pruebas de la ruta de productos, con mocks de módulo |
| `db:generate` · `db:migrate` · `db:studio` · `db:seed` | Prisma |

**Comprobación antes de dar un cambio por hecho:** `npx tsc --noEmit`,
`npm run lint`, `npm test` y `npm run build`.

**`src/app/globals.css` es una hoja única de ~24 800 líneas.** Está en
orden de cascada: muchas secciones pisan a las anteriores a propósito,
así que **no se reordena ni se parte**. Su cabecera lleva un ÍNDICE de
secciones numeradas (`§0` … `§77`) **con el rango de líneas de cada
una**: al cambiar el tamaño de una sección hay que actualizar ese
índice. Ningún color suelto: los colores salen de las constantes
`--pal-*` del §0 y de los tokens `--rk-*` / `--rx-*`.

**No hay integración continua en `main`:** no existe `.github/workflows`.
El flujo «RcktX Quality Checks» vive solo en la rama
`dev/finish-platform`. Las comprobaciones se corren a mano en local.
