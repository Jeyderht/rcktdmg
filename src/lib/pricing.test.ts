/**
 * Pruebas del precio mostrado (pricing.ts).
 *
 *   npm test
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { etiquetaPrecio, formatPrice, getPriceDisplay } from "./pricing";

describe("getPriceDisplay · esGratis", () => {
  it("precio 0 → gratis", () => {
    assert.equal(getPriceDisplay(0).esGratis, true);
  });

  it("precio 0 como texto → gratis", () => {
    assert.equal(getPriceDisplay("0").esGratis, true);
  });

  it("precio con céntimos → no es gratis", () => {
    assert.equal(getPriceDisplay(0.5).esGratis, false);
  });

  it("precio normal → no es gratis", () => {
    assert.equal(getPriceDisplay(25).esGratis, false);
  });

  it("precio negativo → gratis, nunca un importe a cobrar", () => {
    assert.equal(getPriceDisplay(-5).esGratis, true);
  });

  it("precio ilegible → NO es gratis", () => {
    // Un dato roto no se regala: se trata como lo que es.
    assert.equal(getPriceDisplay("no es un número").esGratis, false);
  });
});

describe("getPriceDisplay · promoción", () => {
  it("sin precio anterior → sin promoción", () => {
    const p = getPriceDisplay(30);
    assert.equal(p.hasPromotion, false);
    assert.equal(p.compareAtPrice, null);
    assert.equal(p.discountPercent, null);
  });

  it("precio anterior mayor → promoción con su porcentaje", () => {
    const p = getPriceDisplay(30, 60);
    assert.equal(p.hasPromotion, true);
    assert.equal(p.compareAtPrice, 60);
    assert.equal(p.discountPercent, 50);
  });

  it("precio anterior igual o menor → sin promoción", () => {
    assert.equal(getPriceDisplay(30, 30).hasPromotion, false);
    assert.equal(getPriceDisplay(30, 10).hasPromotion, false);
  });

  it("precio anterior nulo o ausente → sin promoción", () => {
    assert.equal(getPriceDisplay(30, null).hasPromotion, false);
    assert.equal(getPriceDisplay(30).hasPromotion, false);
  });

  it("un recurso gratis con precio anterior sigue siendo gratis", () => {
    const p = getPriceDisplay(0, 40);
    assert.equal(p.esGratis, true);
    assert.equal(p.hasPromotion, true);
    assert.equal(p.discountPercent, 100);
  });
});

describe("etiquetaPrecio", () => {
  it("gratis se dice con la palabra, nunca «S/ 0.00»", () => {
    assert.equal(etiquetaPrecio(0), "Gratis");
  });

  it("precio normal lleva moneda y dos decimales", () => {
    assert.equal(etiquetaPrecio(25), "S/ 25.00");
    assert.equal(etiquetaPrecio(9.9), "S/ 9.90");
  });

  it("negativo se dice gratis, no un importe negativo", () => {
    assert.equal(etiquetaPrecio(-3), "Gratis");
  });

  it("ilegible cae en formatPrice, que no miente con «Gratis»", () => {
    assert.equal(etiquetaPrecio(Number.NaN), formatPrice(Number.NaN));
  });
});

describe("formatPrice", () => {
  it("sigue dando el número crudo, para totales y pagos", () => {
    assert.equal(formatPrice(0), "S/ 0.00");
    assert.equal(formatPrice(12.5), "S/ 12.50");
  });
});
