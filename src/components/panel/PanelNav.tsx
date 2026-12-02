"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ArrowLeftRight, ChevronDown, Compass, Menu, X, LogOut } from "lucide-react";
import * as Iconos from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Isotipo from "@/components/layout/Isotipo";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { IconoBuscar, IconoCampana } from "@/components/iconos";
import { grupoDeRuta, type GrupoMenu } from "@/lib/menu-cuenta";

export type ElementoPanel = {
  href: string;
  label: string;
  /** Nombre del icono en lucide-react. */
  icono: string;
  /** Activo solo con la ruta exacta. */
  exacto?: boolean;
  /**
   * Activo con ruta + filtro concreto.
   *
   * Lo necesitan las entradas que son una vista filtrada de
   * otra —«Revisiones» es /admin/recursos con un estado—: sin
   * esto se encenderían las dos a la vez.
   */
  consulta?: { ruta: string; query: string };
};

/*
  Grupos desplegados mientras se navega por los paneles. Mi cuenta,
  Creator Studio y Administración tienen cada uno su layout, así que
  el menú se vuelve a montar al pasar de uno a otro: sin esta copia
  en memoria, lo que se abrió a mano se cerraría. Vive solo en la
  pestaña (una recarga empieza de cero); no se guarda en ningún sitio.
*/
let desplegadosEnMemoria: string[] = [];

export type UsuarioPanel = {
  nombre: string;
  rol: string;
  avatarUrl: string | null;
};

/**
 * Marco de app de los tableros (cliente, creador y administración).
 *
 * Columna lateral con la marca, los grupos del menú por rol y la
 * identidad abajo; barra superior propia con el título de la
 * sección, búsqueda, notificaciones, tema y «Explorar la tienda»;
 * en móvil, la columna es un cajón. El contenido de cada página
 * llega como `children` y no se toca.
 *
 * Los enlaces llegan agrupados desde PanelShell, ya filtrados por
 * el rol (lib/menu-cuenta): con un solo grupo no se rotula.
 */
function PanelNavInterno({
  grupos,
  usuario,
  titulo,
  children,
}: {
  grupos: GrupoMenu[];
  usuario: UsuarioPanel;
  titulo: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const busqueda = useSearchParams();
  const [abierto, setAbierto] = useState(false);

  /*
    Grupos desplegados. Al cargar la página, solo el de la ruta
    actual; al navegar a otro grupo, ese se abre solo (sin cerrar
    los demás). Sin persistencia: cada visita empieza igual.
  */
  const [desplegados, setDesplegados] = useState<Set<string>>(
    () => new Set([...desplegadosEnMemoria, grupoDeRuta(pathname)])
  );

  useEffect(() => {
    desplegadosEnMemoria = [...desplegados];
  }, [desplegados]);

  useEffect(() => {
    const grupo = grupoDeRuta(pathname);

    setDesplegados((previos) =>
      previos.has(grupo) ? previos : new Set(previos).add(grupo)
    );
  }, [pathname]);

  const alternarGrupo = (id: string) =>
    setDesplegados((previos) => {
      const siguientes = new Set(previos);

      if (siguientes.has(id)) siguientes.delete(id);
      else siguientes.add(id);

      return siguientes;
    });

  /*
    El cajón se cierra al cambiar de ruta. Sin esto quedaría
    abierto sobre la página nueva: se navega y parece que no
    ha pasado nada.
  */
  useEffect(() => {
    setAbierto(false);
  }, [pathname]);

  /* Con el cajón abierto no se desplaza lo que hay detrás. */
  useEffect(() => {
    if (!abierto) return;

    const previo = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previo;
    };
  }, [abierto]);

  /* Escape cierra, como cualquier capa superpuesta del sitio. */
  useEffect(() => {
    if (!abierto) return;

    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };

    window.addEventListener("keydown", alPulsar);

    return () => window.removeEventListener("keydown", alPulsar);
  }, [abierto]);

  const cadenaBusqueda = busqueda.toString();

  /* Todas las entradas visibles, para resolver cuál está activa. */
  const elementos: ElementoPanel[] = grupos.flatMap((g) => g.items);
  const grupoActual = grupoDeRuta(pathname);
  const tituloGrupo =
    grupos.find((g) => g.id === grupoActual)?.titulo ?? titulo;

  /* ¿Hay alguna entrada filtrada encendida para esta ruta? */
  const hayFiltradaActiva = elementos.some(
    (e) =>
      e.consulta &&
      pathname === e.consulta.ruta &&
      cadenaBusqueda.includes(e.consulta.query)
  );

  /* ¿La ruta es la de la entrada (o, sin `exacto`, una subpágina)? */
  const coincideRuta = (el: ElementoPanel) =>
    el.exacto
      ? pathname === el.href
      : pathname === el.href || pathname.startsWith(el.href + "/");

  const activo = (el: ElementoPanel) => {
    if (el.consulta) {
      return (
        pathname === el.consulta.ruta &&
        cadenaBusqueda.includes(el.consulta.query)
      );
    }

    /*
      Una entrada sin filtro no se enciende si la vista filtrada
      que cuelga de ella ya está encendida: si no, «Recursos» y
      «Revisiones» aparecerían activas a la vez.
    */
    if (hayFiltradaActiva && pathname === el.href) return false;

    /*
      Lo mismo con las subpáginas: si una entrada más concreta
      coincide con la ruta, la general no se enciende. Si no,
      «Usuarios» y «Crear creador» (/admin/usuarios/nuevo)
      aparecerían activas a la vez.
    */
    const hayMasConcreta = elementos.some(
      (otro) =>
        !otro.consulta &&
        otro.href.startsWith(el.href + "/") &&
        coincideRuta(otro)
    );
    if (hayMasConcreta) return false;

    return coincideRuta(el);
  };

  /* Título de la barra: la sección activa; si ninguna lo está
     (p. ej. una ficha interna), el grupo. */
  const tituloSeccion = elementos.find(activo)?.label ?? tituloGrupo;

  /* Un solo grupo (cliente): sin cabecera ni acordeón. */
  const conAcordeon = grupos.length > 1;

  /*
    Cada área (Mi cuenta, Creator Studio, Administración) es su
    propia página: la columna enseña solo el grupo del área actual
    y, debajo, «Cambiar de área» con el inicio de las otras áreas a
    las que el rol tiene acceso. Los grupos y quién ve qué siguen
    saliendo de lib/menu-cuenta; aquí solo se elige qué se pinta.
  */
  const grupoVisible = grupos.find((g) => g.id === grupoActual) ?? grupos[0];
  const otrasAreas = grupos.filter((g) => g.id !== grupoVisible?.id);

  const enlace = (el: ElementoPanel) => {
    const Icono =
      ((Iconos as unknown as Record<string, LucideIcon>)[el.icono] ??
        Iconos.Circle) as LucideIcon;

    const esActivo = activo(el);

    return (
      <Link
        key={el.href}
        href={el.href}
        aria-current={esActivo ? "page" : undefined}
        className="rk-app-item rk-press"
      >
        <Icono size={18} aria-hidden className="shrink-0" />
        <span className="truncate">{el.label}</span>
      </Link>
    );
  };

  /*
    Entradas del área. Si traen sección (Administración), las que
    van seguidas con la misma sección se pintan juntas bajo su
    rótulo, como un grupo con nombre; si no, en una sola lista.
  */
  const enlaces = (grupo: GrupoMenu, prefijo: string) => {
    if (!grupo.items.some((el) => el.seccion)) return grupo.items.map(enlace);

    const secciones: { nombre: string; items: ElementoPanel[] }[] = [];
    for (const el of grupo.items) {
      const ultima = secciones[secciones.length - 1];
      if (ultima && ultima.nombre === el.seccion) ultima.items.push(el);
      else secciones.push({ nombre: el.seccion ?? "", items: [el] });
    }

    return secciones.map((sec, i) => {
      const id = `${prefijo}-${grupo.id}-seccion-${i}`;
      return (
        <div key={id} role="group" aria-labelledby={id} className="rk-app-seccion">
          <p id={id} className="rk-app-seccion-titulo">
            {sec.nombre}
          </p>
          {sec.items.map(enlace)}
        </div>
      );
    });
  };

  /*
    La lista se pinta en la columna y en el cajón móvil: el
    prefijo mantiene únicos los id de aria-controls.
  */
  const lista = (prefijo: string) => (
    <nav className="rk-app-nav" aria-label={titulo}>
      {(grupoVisible ? [grupoVisible] : []).map((grupo) => {
        if (!conAcordeon) {
          return (
            <div key={grupo.id} className="rk-app-grupo">
              {enlaces(grupo, prefijo)}
            </div>
          );
        }

        // El grupo con la página activa nunca queda cerrado.
        const tieneActiva = grupo.items.some(activo);
        const desplegado = tieneActiva || desplegados.has(grupo.id);
        const idCuerpo = `${prefijo}-grupo-${grupo.id}`;

        return (
          <div key={grupo.id} className="rk-app-grupo">
            <button
              type="button"
              className="rk-app-grupo-boton"
              aria-expanded={desplegado}
              aria-controls={idCuerpo}
              onClick={() => {
                if (!tieneActiva) alternarGrupo(grupo.id);
              }}
            >
              <span>{grupo.titulo}</span>
              <ChevronDown size={16} aria-hidden className="rk-app-grupo-chevron" />
            </button>

            <div
              id={idCuerpo}
              className="rk-app-grupo-cuerpo"
              data-abierto={desplegado || undefined}
              inert={!desplegado}
            >
              <div className="rk-app-grupo-lista">{enlaces(grupo, prefijo)}</div>
            </div>
          </div>
        );
      })}
    </nav>
  );

  /* Inicio de cada otra área: su primera entrada (/mi-cuenta,
     /creadores/panel o /admin). */
  const cambiarDeArea =
    otrasAreas.length > 0 ? (
      <nav className="rk-app-areas" aria-label="Cambiar de área">
        <p className="rk-app-areas-titulo">Cambiar de área</p>

        {otrasAreas.map((area) => (
          <Link
            key={area.id}
            href={area.items[0].href}
            className="rk-app-item rk-press"
          >
            <ArrowLeftRight size={16} aria-hidden className="shrink-0" />
            <span className="truncate">{area.titulo}</span>
          </Link>
        ))}
      </nav>
    ) : null;

  const marca = (
    <Link href="/" aria-label="RcktX, ir al inicio" className="rk-app-marca">
      <span className="rk-app-marca-iso">
        <Isotipo className="h-5 w-5" />
      </span>
      <span>RcktX</span>
    </Link>
  );

  const identidad = (
    <div className="rk-app-identidad">
      <div className="flex items-center gap-2.5 px-1">
        <span className="rk-avatar-anillo relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-[11px] font-semibold">
          {usuario.avatarUrl ? (
            <Image
              src={usuario.avatarUrl}
              alt=""
              fill
              className="object-cover"
              sizes="36px"
            />
          ) : (
            usuario.nombre.slice(0, 2).toUpperCase()
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold">
            {usuario.nombre}
          </span>

          <span className="block truncate text-[11px] text-ink/60">
            {usuario.rol}
          </span>
        </span>
      </div>

      <form action="/api/auth/logout" method="POST" className="mt-2">
        <button
          type="submit"
          className="rk-btn rk-btn-danger rk-btn-logout"
        >
          <LogOut size={16} aria-hidden className="shrink-0" />
          Cerrar sesión
        </button>
      </form>
    </div>
  );

  return (
    <div className="rk-app">
      {/* ══════════ COLUMNA DE ESCRITORIO ══════════ */}
      <aside className="rk-app-lateral" aria-label="Menú del panel">
        {marca}

        <p className="rk-kicker rk-app-rotulo">
          {/* «Mi cuenta» con un solo grupo; «Mi espacio» con varios. */}
          {grupos.length === 1 ? "Mi cuenta" : "Mi espacio"}
        </p>

        <div className="flex-1">
          {lista("columna")}
          {cambiarDeArea}
        </div>

        {identidad}
      </aside>

      {/* ══════════ CAJÓN MÓVIL ══════════ */}
      {abierto && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Cerrar el menú"
            onClick={() => setAbierto(false)}
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
          />

          <div className="rk-panel-cajon rk-fade-up absolute inset-y-0 left-0 flex w-[17rem] max-w-[86vw] flex-col overflow-y-auto p-4">
            <div className="flex items-center justify-between gap-2">
              {marca}

              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar el menú"
                className="rk-press grid h-10 w-10 place-items-center rounded-rk-sm"
              >
                <X size={18} aria-hidden />
              </button>
            </div>

            <div className="mt-5 flex-1">
              {lista("cajon")}
              {cambiarDeArea}
            </div>

            {identidad}
          </div>
        </div>
      )}

      {/* ══════════ CONTENIDO ══════════ */}
      <div className="rk-app-principal">
        <header className="rk-app-barra">
          <button
            type="button"
            onClick={() => setAbierto(true)}
            aria-label="Abrir el menú del panel"
            aria-expanded={abierto}
            className="rk-app-redondo lg:hidden"
          >
            <Menu size={18} aria-hidden />
          </button>

          <div className="min-w-0 flex-1">
            <p className="rk-app-barra-grupo">{tituloGrupo}</p>
            {/* No es <h1>: cada página ya lleva el suyo. */}
            <p className="rk-app-barra-titulo">{tituloSeccion}</p>
          </div>

          {/* Búsqueda: lleva a la tienda con lo escrito (?q=). */}
          <form action="/tienda" method="GET" role="search" className="rk-app-buscar">
            <IconoBuscar size={16} aria-hidden />
            <input
              type="search"
              name="q"
              placeholder="Buscar en la tienda"
              aria-label="Buscar en la tienda"
              autoComplete="off"
            />
          </form>

          <Link
            href="/tienda"
            aria-label="Buscar en la tienda"
            className="rk-app-redondo rk-app-solo-movil"
          >
            <IconoBuscar size={17} aria-hidden />
          </Link>

          <Link
            href="/notificaciones"
            aria-label="Notificaciones"
            className="rk-app-redondo"
          >
            <IconoCampana size={17} aria-hidden />
          </Link>

          <div className="rk-app-tema">
            <ThemeToggle compacto />
          </div>

          {/* En pestaña nueva, para no perder el panel. */}
          <Link
            href="/tienda"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Explorar la tienda (se abre en una pestaña nueva)"
            className="rk-btn rk-btn-ink rk-btn-compact rk-app-explorar"
          >
            <Compass size={15} aria-hidden />
            <span>Explorar la tienda</span>
          </Link>
        </header>

        <div className="rk-app-contenido rk-panel-content">{children}</div>
      </div>
    </div>
  );
}

/**
 * `useSearchParams` obliga a un límite de Suspense: sin él,
 * Next no puede prerenderizar las páginas que usen este
 * componente. El respaldo pinta el contenido sin el marco, para
 * no dejar la página en blanco mientras hidrata.
 */
export default function PanelNav(props: {
  grupos: GrupoMenu[];
  usuario: UsuarioPanel;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="rk-app-contenido rk-panel-content">{props.children}</div>}>
      <PanelNavInterno {...props} />
    </Suspense>
  );
}
