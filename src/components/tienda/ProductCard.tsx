import Image from "next/image";

import {
  proporcionDeRecurso,
  type TipoPieza,
} from "@/lib/tipos-publicacion";
import Link from "next/link";

import AgregarTarjeta from "@/components/tienda/AgregarTarjeta";
import FavoriteButton from "@/components/tienda/FavoriteButton";
import { getPriceDisplay, etiquetaPrecio, formatPrice } from "@/lib/pricing";
import type { BloqueoTarjeta, Desbloqueo } from "@/lib/vista-recurso";
import ImagenDesbloqueada from "@/components/tienda/ImagenDesbloqueada";
import FondoBloqueado from "@/components/tienda/FondoBloqueado";
import AvisoBloqueo from "@/components/tienda/AvisoBloqueo";
import { ArrowUpRight, Lock } from "lucide-react";

export type ProductCardData = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  price: number;
  /**
   * Precio anterior real. Hoy la base de datos no lo tiene,
   * así que llega undefined y no se muestra promoción.
   */
  compareAtPrice?: number | null;
  coverUrl: string | null;
  image?: { url: string; alt?: string | null } | null;
  /** El slug es opcional: la tarjeta solo pinta el nombre. */
  category?: { name: string; slug?: string } | null;
  /**
   * Pieza declarada, cuando la hay. Junto a la categoría
   * decide con qué proporción se enseña la tarjeta: una story
   * es 9:16 y el resto del catálogo 4:5.
   */
  pieceType?: TipoPieza | null;
  /** Autor real del recurso. Opcional: solo se pinta si llega. */
  creator?: { name: string; username: string | null } | null;
  /** Formato real del archivo. Solo se pinta si existe. */
  fileFormat?: string | null;
  /** true cuando el recurso lleva la etiqueta "pack". */
  esPack?: boolean;
  /** Media de las reseñas publicadas. null si no tiene. */
  avgRating?: number | null;
  reviewCount?: number;
  /**
   * Solo para registrados y visto sin sesión: la tarjeta va
   * bloqueada, sin imagen real (coverUrl e image llegan a null).
   * Lo decide el servidor (src/lib/vista-recurso.ts).
   */
  bloqueo?: BloqueoTarjeta | null;
  /**
   * Solo para registrados y ya con sesión: la imagen real entra con la
   * transición de desbloqueo, desde la miniatura.
   */
  desbloqueo?: Desbloqueo | null;
  /** Etiqueta «Solo registrados»: solo para el creador dueño y la administración. */
  soloRegistrados?: boolean;
};

/**
 * Tarjeta de recurso compartida por la home, la tienda, las
 * categorías y los perfiles de creador.
 *
 * La imagen manda: ocupa la tarjeta entera en 9:16 y el texto
 * vive debajo, sin marco ni sombra que compitan con ella. Todo
 * lo que flota encima de la imagen es vidrio; la imagen en sí
 * permanece SIEMPRE nítida y con `object-cover`, sin
 * deformarse.
 *
 * La tarjeta es compacta a propósito: prioriza ver muchos
 * recursos a la vez sobre el tamaño de cada uno.
 */
export default function ProductCard({
  product,
  showFavorite = true,
  conAgregar = false,
  soloImagen = false,
}: {
  product: ProductCardData;
  showFavorite?: boolean;
  /** Botón compacto «Agregar» junto al formato (solo lo pide el inicio). */
  conAgregar?: boolean;
  /**
   * Solo la imagen, con el precio en una píldora sobre ella: sin
   * nombre, creador ni «Agregar» (rejilla del catálogo del inicio).
   */
  soloImagen?: boolean;
}) {
  // Si el recurso no tiene portada, se usa la primera
  // imagen de la galería.
  const image = product.coverUrl || product.image?.url || null;
  const imageAlt = product.image?.alt || product.name;

  /*
    Bloqueada: solo para registrados y vista sin sesión. No hay
    imagen real (el servidor no la envía): la miniatura
    desenfocada o, sin ella, un degradado neutro (FondoBloqueado).
    Encima, el aviso (AvisoBloqueo), con su botón al registro, que
    vuelve a la ficha. El marco no enlaza a la ficha.

    Salvo en la variante de solo imagen (rejilla de 3 del inicio),
    donde tocar la tarjeta sigue llevando a la ficha: un enlace que
    cubre el marco, al lado del aviso y no alrededor, porque un
    enlace no puede ir dentro de otro. Enlazar no expone ninguna
    imagen.
  */
  const bloqueo = product.bloqueo ?? null;
  const ficha = `/tienda/${product.slug}`;

  const pricing = getPriceDisplay(
    product.price,
    product.compareAtPrice
  );

  /*
    FORMATO SOBRE LA IMAGEN: solo en la variante de solo imagen,
    que no tiene fila de texto donde enseñarlo, y nunca en una
    tarjeta bloqueada: ahí el aviso cuenta sus filas de pie
    (§77) y una píldora más le descuadraría el hueco.

    Es un dato de cualquier recurso, no de una categoría: vale
    igual para un flyer, una plantilla o una pieza corporativa.
  */
  const formatoEnImagen =
    soloImagen && !bloqueo ? (product.fileFormat ?? null) : null;

  /** ¿Hay fila de distintivos al pie? El precio se sube por encima. */
  const filaDistintivos = Boolean(
    product.esPack || product.soloRegistrados || formatoEnImagen
  );

  /*
    El envoltorio existe solo para la lengüeta luminosa: la
    dibuja su ::before y queda POR DETRÁS de la tarjeta. No
    recorta nada, porque un overflow oculto aquí se la comería.
  */
  return (
    <div className="rx-pestana rx-pestana-bloque">
      <article className="rk-tarjeta group relative">

      {/* CONTENIDO VISUAL 9:16 (sin enlace si va bloqueada) */}
      <MarcoEnlazado
        href={ficha}
        label={bloqueo ? `${product.name}: vista previa para miembros` : product.name}
        enlazar={!bloqueo}
      >
        {/*
          EL MARCO LO DECIDE EL RECURSO, no una proporción
          fija. Antes todas las tarjetas eran 9:16, así que una
          pieza 4:5 —hoy, casi todas— perdía por recorte la
          quinta parte de su alto. Social Media y los recursos
          sin tipo declarado conservan el 4:5 como marco por
          defecto: es el del catálogo, y recortar un poco es
          mejor que estirar.
        */}
        <div
          /*
            `rk-card-glow` lleva el resplandor y la elevación;
            `overflow-hidden` es lo que impide que el
            acercamiento de la imagen se salga del marco y
            rompa la proporción que acaba de fijarse.
          */
          className="rk-frame w-full overflow-hidden"
          style={{
            aspectRatio:
              proporcionDeRecurso(
                product.category?.slug,
                product.pieceType
              ) ?? "1080 / 1350",
          }}
        >
          {bloqueo ? (
            <>
              <FondoBloqueado miniatura={bloqueo.miniatura} />

              {soloImagen && (
                <Link
                  href={ficha}
                  className="absolute inset-0"
                  aria-label={`${product.name}: vista previa para miembros`}
                />
              )}

              <AvisoBloqueo
                ficha={ficha}
                filasAbajo={
                  soloImagen
                    ? product.esPack
                      ? 2
                      : 1
                    : product.esPack || pricing.hasPromotion
                      ? 1
                      : 0
                }
              />
            </>
          ) : image && product.desbloqueo ? (
            <ImagenDesbloqueada
              miniatura={product.desbloqueo.miniatura}
              src={image}
              alt={imageAlt}
              fill
              className="rk-card-zoom object-cover"
              sizes="(max-width: 480px) 45vw, (max-width: 768px) 30vw, (max-width: 1280px) 22vw, 15vw"
            />
          ) : image ? (
            <Image
              src={image}
              alt={imageAlt}
              fill
              /*
                `cover` recorta lo que sobre, nunca estira. Con
                el marco ya ajustado al recurso, en la mayoría
                de los casos no sobra nada.
              */
              className="rk-card-zoom object-cover"
              sizes="(max-width: 480px) 45vw, (max-width: 768px) 30vw, (max-width: 1280px) 22vw, 15vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="text-[9px] uppercase tracking-[0.3em] text-ink/30">
                RcktX
              </span>
            </div>
          )}

          {/* PRECIO (solo imagen): píldora abajo a la izquierda, sobre la
              fila de distintivos (formato, «Pack», «Solo registrados»)
              si la hay. Un recurso gratis no la lleva: ya lo dice su
              insignia, y repetirlo sería ruido. */}
          {soloImagen && !pricing.esGratis && (
            <span className={`rk-glass-on-image pointer-events-none absolute left-2 rounded-full px-2 py-1 text-[10px] font-bold ${filaDistintivos ? "bottom-8" : "bottom-2"}`}>
              {etiquetaPrecio(pricing.price)}
            </span>
          )}

          {/*
            INSIGNIAS, arriba a la izquierda: «Gratis» primero y la
            categoría después. «Gratis» va en las dos variantes
            porque es lo único que dice si el visitante puede
            llevarse el recurso; la categoría no entra en la de
            solo imagen, donde la pestaña ya la dice.

            El ancho máximo deja libre la esquina del favorito.
          */}
          {(pricing.esGratis || (product.category && !soloImagen)) && (
            <span className="pointer-events-none absolute left-2 top-2 flex max-w-[calc(100%-3.25rem)] items-center gap-1">
              {pricing.esGratis && (
                <span className="rk-tarjeta-gratis shrink-0">Gratis</span>
              )}

              {product.category && !soloImagen && (
                <span className="rk-glass-on-image truncate rounded-full px-2.5 py-1 text-[10px] font-medium">
                  {product.category.name}
                </span>
              )}
            </span>
          )}

          {/*
            PACK y SOLO REGISTRADOS: distintivos abajo a la izquierda.
            «Solo registrados» solo llega al creador dueño y a la
            administración (lo decide el servidor).
          */}
          {filaDistintivos && (
            <span className="pointer-events-none absolute bottom-2 left-2 flex gap-1">
              {formatoEnImagen && (
                <span className="rk-glass-on-image rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.18em]">
                  {formatoEnImagen}
                </span>
              )}

              {product.esPack && (
                <span className="rk-glass-on-image rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.18em]">
                  Pack
                </span>
              )}

              {product.soloRegistrados && (
                <span className="rk-glass-on-image inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em]">
                  <Lock size={10} aria-hidden />
                  Solo registrados
                </span>
              )}
            </span>
          )}

          {/* DESCUENTO REAL: solo si existe promoción */}
          {pricing.hasPromotion && (
            <span className="rk-glass-on-image pointer-events-none absolute bottom-2 right-2 rounded-full px-2 py-1 text-[10px] font-bold text-danger">
              {pricing.discountPercent}% OFF
            </span>
          )}

          {/* FLECHA: aparece al pasar el mouse (rk-card-action) */}
          {!bloqueo && (
            <span className="rk-card-action" aria-hidden="true">
              <ArrowUpRight />
            </span>
          )}
        </div>
      </MarcoEnlazado>

      {/* FAVORITO: control de vidrio flotante */}
      {showFavorite && (
        <div className="absolute right-2 top-2 z-10">
          <FavoriteButton productId={product.id} onImage size="xs" />
        </div>
      )}

      {/* INFORMACIÓN (no va en la variante de solo imagen) */}
      {!soloImagen && (
      <div className="px-2 pb-1.5 pt-3">
        <Link href={`/tienda/${product.slug}`}>
          <h3 className="rk-tarjeta-nombre">{product.name}</h3>
        </Link>

        {/*
          CREADOR + VALORACIÓN en una fila. Cada dato solo se
          pinta si llega real; sin reseñas no hay estrellas.
        */}
        {(product.creator ||
          (product.avgRating != null && (product.reviewCount ?? 0) > 0)) && (
          <p className="rk-card-meta">
            {product.creator && (
              <>
                <span className="rk-card-avatar">
                  {product.creator.name.charAt(0).toUpperCase()}
                </span>
                {product.creator.username ? (
                  <Link
                    href={`/creadores/${product.creator.username}`}
                    className="truncate hover:text-ink"
                  >
                    {product.creator.name}
                  </Link>
                ) : (
                  <span>{product.creator.name}</span>
                )}
              </>
            )}

            {product.avgRating != null && (product.reviewCount ?? 0) > 0 && (
              <span className="rk-card-rating">
                {product.avgRating.toFixed(1)}
              </span>
            )}
          </p>
        )}

        <hr className="rk-card-divider" />

        <div className="flex items-center gap-1.5">
          {pricing.esGratis ? (
            <p className="rk-tarjeta-precio">Gratis</p>
          ) : (
            <p className="rk-tarjeta-precio">
              <span className="rk-card-currency">S/</span>
              {pricing.price.toFixed(2)}
            </p>
          )}

          {pricing.compareAtPrice !== null && (
            <p className="text-[11px] text-ink/45 line-through">
              {formatPrice(pricing.compareAtPrice)}
            </p>
          )}

          {/* Formato real del archivo, nunca supuesto. */}
          {product.fileFormat && (
            <span className="rk-tarjeta-formato">{product.fileFormat}</span>
          )}

          {conAgregar && (
            <AgregarTarjeta
              product={{
                id: product.id,
                name: product.name,
                price: product.price,
                slug: product.slug,
                coverUrl: product.coverUrl || product.image?.url || null,
                pieceType: product.pieceType ?? null,
                categorySlug: product.category?.slug ?? null,
              }}
            />
          )}
        </div>
      </div>
      )}
    </article>
    </div>
  );
}

/**
 * El marco de la imagen: enlaza a la ficha, salvo si la tarjeta va
 * bloqueada. Entonces es un bloque sin enlace, porque dentro va el
 * botón de registro y un enlace no puede contener otro.
 */
function MarcoEnlazado({
  href,
  label,
  enlazar,
  children,
}: {
  href: string;
  label: string;
  enlazar: boolean;
  children: React.ReactNode;
}) {
  if (!enlazar) {
    return <div className="relative block">{children}</div>;
  }

  return (
    <Link href={href} className="relative block" aria-label={label}>
      {children}
    </Link>
  );
}
