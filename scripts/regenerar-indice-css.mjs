/**
 * Rangos de línea del ÍNDICE de src/app/globals.css.
 *
 *   node scripts/regenerar-indice-css.mjs             -> DRY RUN
 *   node scripts/regenerar-indice-css.mjs --ejecutar  -> aplica
 *   node scripts/regenerar-indice-css.mjs <archivo>   -> DRY RUN sobre otra copia
 *
 * La hoja es una sola de ~24 800 líneas y su cabecera lleva un
 * índice de las 78 secciones CON EL RANGO DE LÍNEAS de cada una:
 *
 *   §15  TARJETA DE RECURSO  ·  .rk-tarjeta (estilo web3)   4746–4954
 *
 * Cualquier cambio que añada o quite líneas desplaza todos los
 * rangos posteriores. Calcularlos a mano ya costó un PR entero
 * (#48), así que los deduce de los banners reales del cuerpo.
 *
 * Qué hace:
 *
 *  1. Localiza los banners de sección. Conviven DOS formatos y
 *     se admiten los dos: de una línea
 *     (slash-asterisco ═══ §1 · TÍTULO ═══ asterisco-slash) y de
 *     dos (una con solo los ═══ y la siguiente con «§16 · TÍTULO»).
 *
 *  2. Una sección empieza en la línea de su banner y acaba en la
 *     anterior al banner siguiente. La última acaba al final del
 *     archivo, y la línea vacía final CUENTA: así lo hace el
 *     índice que ya existe, y descartarla deja el §77 corto por 1.
 *
 *  3. Reescribe solo los números, con raya (–) y no guion, y
 *     mantiene la columna: ajusta el relleno para que el ancho de
 *     la línea no cambie.
 *
 * No toca la base de datos ni ningún otro archivo. En modo prueba
 * no escribe nada: solo dice qué corregiría.
 *
 * Si una sección del índice no tiene banner, o un banner no está
 * en el índice, sale con error: eso no lo arregla un recálculo de
 * rangos y hay que mirarlo a mano.
 */

import fs from "node:fs";
import path from "node:path";

const EJECUTAR = process.argv.includes("--ejecutar");
const RAIZ = process.cwd();

const indicado = process.argv.slice(2).find((a) => !a.startsWith("--"));
const ARCHIVO = indicado
  ? path.resolve(RAIZ, indicado)
  : path.join(RAIZ, "src", "app", "globals.css");

if (!fs.existsSync(ARCHIVO)) {
  console.error(`No existe el archivo: ${ARCHIVO}`);
  process.exit(1);
}

const texto = fs.readFileSync(ARCHIVO, "utf8");
const finLinea = texto.includes("\r\n") ? "\r\n" : "\n";
const lineas = texto.split(/\r?\n/);
const total = lineas.length;

/* ── 1 · banners reales del cuerpo ─────────────────────────────── */

/** Banner de dos líneas: esta es la primera, solo los ═══. */
const BANNER_ABIERTO = /^\/\*\s*═+\s*$/;
/** Banner de una línea, con el número en la misma. */
const BANNER_UNA = /^\/\*\s*═+\s*§(\d+)\s*·/;
/** Segunda línea de un banner de dos: «   §16 · TÍTULO». */
const TITULO = /^\s+§(\d+)\s*·/;

const inicios = [];
for (let i = 0; i < lineas.length; i++) {
  const una = BANNER_UNA.exec(lineas[i]);
  if (una) {
    inicios.push({ n: Number(una[1]), inicio: i + 1 });
    continue;
  }
  if (!BANNER_ABIERTO.test(lineas[i])) continue;
  const dos = TITULO.exec(lineas[i + 1] ?? "");
  if (dos) inicios.push({ n: Number(dos[1]), inicio: i + 1 });
}

const rangos = new Map();
for (const [i, s] of inicios.entries()) {
  const fin = i + 1 < inicios.length ? inicios[i + 1].inicio - 1 : total;
  rangos.set(s.n, [s.inicio, fin]);
}

/* ── 2 · líneas del índice ─────────────────────────────────────── */

const RE_INDICE = /^(\s+§(\d+)\s+\S.*?)(\s+)(\d+)–(\d+)\s*$/;

const enIndice = new Set();
const sinBanner = [];
const corregidas = [];

const salida = lineas.map((l) => {
  const m = RE_INDICE.exec(l);
  if (!m) return l;

  const [, prefijo, nStr, huecoViejo, iniViejo, finViejo] = m;
  const n = Number(nStr);
  enIndice.add(n);

  const r = rangos.get(n);
  if (!r) {
    sinBanner.push(n);
    return l;
  }

  const nuevo = `${r[0]}–${r[1]}`;
  const viejo = `${iniViejo}–${finViejo}`;
  if (nuevo === viejo) return l;

  corregidas.push(`§${n}: ${viejo} → ${nuevo}`);

  const ancho = prefijo.length + huecoViejo.length + viejo.length;
  const hueco = Math.max(1, ancho - prefijo.length - nuevo.length);
  return prefijo + " ".repeat(hueco) + nuevo;
});

/* ── 3 · informe ───────────────────────────────────────────────── */

const faltanEnIndice = [...rangos.keys()].filter((n) => !enIndice.has(n));

console.log(path.relative(RAIZ, ARCHIVO) || ARCHIVO);
console.log(
  `  ${total} líneas · ${inicios.length} banners · ${enIndice.size} entradas de índice`
);

for (const c of corregidas) console.log(`  ${c}`);

if (sinBanner.length > 0) {
  console.error(
    `\n  ERROR: en el índice pero sin banner en el cuerpo: ${sinBanner
      .map((n) => `§${n}`)
      .join(", ")}`
  );
}

if (faltanEnIndice.length > 0) {
  console.error(
    `\n  ERROR: con banner pero fuera del índice: ${faltanEnIndice
      .map((n) => `§${n}`)
      .join(", ")}`
  );
}

if (sinBanner.length > 0 || faltanEnIndice.length > 0) {
  console.error("\n  No se escribe nada: revíselo a mano.");
  process.exit(1);
}

if (corregidas.length === 0) {
  console.log("  El índice ya está al día: 0 a corregir.");
  process.exit(0);
}

console.log(`\n  ${corregidas.length} rango(s) a corregir.`);

if (!EJECUTAR) {
  console.log("  Modo prueba: no se ha escrito nada. Con --ejecutar se aplica.");
  process.exit(0);
}

fs.writeFileSync(ARCHIVO, salida.join(finLinea));
console.log("  Índice reescrito.");
