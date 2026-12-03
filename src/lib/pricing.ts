/**
 * Precio mostrado de un recurso.
 *
 * Hoy `Product` solo tiene `price` en la base de datos, así
 * que NUNCA se muestra un precio anterior ni un descuento:
 * inventarlos sería mentirle al cliente.
 *
 * La interfaz ya está preparada para promociones reales.
 * Cuando exista un campo de precio anterior en Prisma (por
 * ejemplo `compareAtPrice Decimal?`), basta con pasarlo en
 * `compareAtPrice` y el resto de la interfaz ya lo soporta:
 * tachado, precio actual destacado y porcentaje de descuento.
 *
 * Un recurso gratis se dice con la palabra «Gratis», nunca con
 * «S/ 0.00»: un cero con símbolo de moneda se lee como un
 * precio roto, no como una invitación. Esa decisión vive aquí y
 * no en cada tarjeta, para que el catálogo, la ficha y el
 * carrito no puedan contradecirse.
 */

export type PriceDisplay = {
  /** Precio que paga el cliente. */
  price: number;
  /** Precio anterior tachado, solo si hay promoción real. */
  compareAtPrice: number | null;
  /** Porcentaje entero de descuento, solo si hay promoción. */
  discountPercent: number | null;
  hasPromotion: boolean;
  /**
   * El recurso no cuesta nada.
   *
   * Exige un número válido: un precio que no se puede leer no
   * es gratis, es un dato roto, y regalar un recurso por un
   * error de lectura sería peor que no mostrar nada.
   */
  esGratis: boolean;
};

export function getPriceDisplay(
  price: number | string,
  compareAtPrice?: number | string | null
): PriceDisplay {
  const current = Number(price);

  const previous =
    compareAtPrice === undefined || compareAtPrice === null
      ? null
      : Number(compareAtPrice);

  // Solo hay promoción si el precio anterior es mayor y
  // ambos valores son números válidos.
  const hasPromotion =
    previous !== null &&
    Number.isFinite(previous) &&
    Number.isFinite(current) &&
    previous > current;

  return {
    price: current,
    compareAtPrice: hasPromotion ? previous : null,
    discountPercent: hasPromotion
      ? Math.round(((previous - current) / previous) * 100)
      : null,
    hasPromotion,
    esGratis: Number.isFinite(current) && current <= 0,
  };
}

export function formatPrice(value: number) {
  return `S/ ${value.toFixed(2)}`;
}

/**
 * Lo que se le enseña al cliente en lugar del número.
 *
 * Úsese en todo sitio donde antes se llamaba a `formatPrice`
 * con el precio de un recurso. `formatPrice` sigue existiendo
 * para los importes que SÍ son siempre una cantidad: totales
 * del carrito, pagos, liquidaciones a creadores.
 */
export function etiquetaPrecio(value: number): string {
  if (!Number.isFinite(value)) return formatPrice(value);

  return value <= 0 ? "Gratis" : formatPrice(value);
}
