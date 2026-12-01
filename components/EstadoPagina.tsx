"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import AvisoKint from "./AvisoKint";

type OpcionConfiguracion = {
  valor?: unknown;
  comentario?: unknown;
};

type Configuracion = Record<
  string,
  OpcionConfiguracion
>;

function opcionHabilitada(
  opcion?: OpcionConfiguracion
) {
  const valor = String(opcion?.valor || "")
    .trim()
    .toLowerCase();

  return (
    valor === "habilitada" ||
    valor === "habilitado" ||
    valor === "sí" ||
    valor === "si"
  );
}

function obtenerTexto(valor: unknown) {
  return String(valor || "").trim();
}

/*
 * «Fecha reapertura» puede ser una fecha o un interruptor: prendido, se
 * muestra lo que diga su mensaje; apagado, no se muestra ninguna fecha.
 */
function fechaDeReapertura(opcion?: OpcionConfiguracion) {
  const valor = obtenerTexto(opcion?.valor).toLowerCase();
  if (/^(des)?habilitad[ao]$/.test(valor)) {
    return opcionHabilitada(opcion) ? formatearFecha(opcion?.comentario) : "";
  }
  return formatearFecha(opcion?.valor);
}

/* Código que dejó pasar la pausa en esta visita (se valida en el servidor). */
const CLAVE_PASE = "kint_pausa_codigo";

function leerPase() {
  try {
    return sessionStorage.getItem(CLAVE_PASE) || "";
  } catch {
    return "";
  }
}

/* Campo del cartel de pausa: con un código de la excepción (ej. un curso) se puede cotizar igual. */
function CodigoPausa({ onPase }: { onPase: (codigo: string) => void }) {
  const [codigo, setCodigo] = useState("");
  const [revisando, setRevisando] = useState(false);
  const [error, setError] = useState("");

  async function revisar(evento: React.FormEvent) {
    evento.preventDefault();
    const limpio = codigo.trim().toUpperCase();
    if (!limpio) return;
    setRevisando(true);
    setError("");
    try {
      const respuesta = await fetch("/api/pausa-codigo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codigo: limpio }),
      });
      const data = await respuesta.json();
      if (!data?.ok) throw new Error(data?.error || "No se pudo revisar el código.");
      if (!data.valido) {
        setError("Ese código no habilita pedidos mientras estamos en pausa.");
        return;
      }
      try {
        sessionStorage.setItem(CLAVE_PASE, limpio);
      } catch {
        /* sin almacenamiento: vale solo hasta recargar */
      }
      // Cotizar ya está abierta detrás del cartel: le avisa para que ponga el código.
      window.dispatchEvent(new CustomEvent("kint-pausa-codigo", { detail: limpio }));
      onPase(limpio);
    } catch (motivo) {
      setError(motivo instanceof Error ? motivo.message : "No se pudo revisar el código.");
    } finally {
      setRevisando(false);
    }
  }

  return (
    <form onSubmit={revisar} className="mt-5 border-t border-[var(--kint-panel-border)] pt-5">
      <label htmlFor="codigo-pausa" className="text-sm font-semibold">
        ¿Tenés un código de descuento de tu curso?
      </label>
      <p className="mt-0.5 text-xs text-[var(--text-muted)]">Con él podés mandar tu pedido igual.</p>
      <div className="mt-2.5 flex gap-2">
        <input
          id="codigo-pausa"
          value={codigo}
          onChange={(evento) => {
            setCodigo(evento.target.value.toUpperCase().slice(0, 40));
            setError("");
          }}
          placeholder="Tu código"
          autoComplete="off"
          className="h-12 min-w-0 flex-1 rounded-xl border border-[var(--kint-panel-border)] bg-[var(--kint-input-bg)] px-4 text-sm font-semibold uppercase tracking-[0.12em] outline-none transition focus:border-[var(--text-main)]"
        />
        <button
          type="submit"
          disabled={!codigo.trim() || revisando}
          className="h-12 shrink-0 rounded-xl border border-[var(--text-main)] px-5 text-sm font-semibold transition hover:bg-[var(--text-main)] hover:text-[var(--page-bg)] disabled:opacity-40"
        >
          {revisando ? "Revisando…" : "Entrar"}
        </button>
      </div>
      {error && <p className="mt-2 text-xs font-semibold text-red-600">{error}</p>}
    </form>
  );
}

/* Lo que ya cerró en esta visita (si cambia el aviso, vuelve a salir). */
const CLAVE_AVISO_CERRADO = "kint_aviso_cerrado";

function avisoYaCerrado(firma: string) {
  try {
    return sessionStorage.getItem(CLAVE_AVISO_CERRADO) === firma;
  } catch {
    return false;
  }
}

function formatearFecha(valor: unknown) {
  const texto = obtenerTexto(valor);

  if (!texto) {
    return "";
  }

  // «2026-12-03 11:59» (hora de Montevideo) → «jueves 3 de diciembre, 11:59».
  const partes = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?$/.exec(texto);
  if (partes) {
    const [, anio, mes, dia, hora, minutos] = partes;
    // Montevideo es UTC−3 todo el año.
    const fecha = new Date(Date.UTC(Number(anio), Number(mes) - 1, Number(dia), Number(hora || 12) + 3, Number(minutos || 0)));
    const diaTexto = new Intl.DateTimeFormat("es-UY", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Montevideo" }).format(fecha);
    return hora ? `${diaTexto}, a las ${hora.padStart(2, "0")}:${minutos}` : diaTexto;
  }

  const fecha = new Date(texto);

  if (Number.isNaN(fecha.getTime())) {
    return texto;
  }

  return new Intl.DateTimeFormat("es-UY", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Montevideo",
  }).format(fecha);
}

export default function EstadoPagina() {
  const pathname = usePathname();

  const [configuracion, setConfiguracion] =
    useState<Configuracion | null>(null);

  const [avisoVisible, setAvisoVisible] =
    useState(false);

  // Código que pasó la pausa (de esta visita).
  const [pase, setPase] = useState("");

  useEffect(() => {
    let componenteActivo = true;

    async function cargarConfiguracion() {
      try {
        const response = await fetch(
          "/api/configuracion",
          {
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (
          !response.ok ||
          !data.ok ||
          !componenteActivo
        ) {
          return;
        }

        const configuracionRecibida =
          (data.configuracion || {}) as Configuracion;

        setConfiguracion(
          configuracionRecibida
        );
        setPase(leerPase());

        const mostrarAviso =
          opcionHabilitada(
            configuracionRecibida
              .mostrar_aviso_emergente
          );

        const firma = [
          obtenerTexto(configuracionRecibida.aviso_titulo?.valor),
          obtenerTexto(configuracionRecibida.mostrar_aviso_emergente?.comentario),
        ].join("|");

        if (mostrarAviso && !avisoYaCerrado(firma)) {
  setAvisoVisible(true);
}
      } catch {
        /*
         * Si falla la configuración,
         * la web continúa funcionando.
         */
      }
    }

    cargarConfiguracion();

    return () => {
      componenteActivo = false;
    };
  }, []);

  // El panel de admin no muestra avisos públicos.
  if (pathname.startsWith("/admin")) {
    return null;
  }

  const estadoPaginaExiste =
    Boolean(configuracion?.estado_pagina);

  const paginaHabilitada =
    !estadoPaginaExiste ||
    opcionHabilitada(
      configuracion?.estado_pagina
    );

  const cotizacionBloqueada =
    Boolean(configuracion) &&
    !paginaHabilitada &&
    !pase &&
    pathname.startsWith("/cotizar");

  const mensajeEstado =
    obtenerTexto(
      configuracion?.estado_pagina
        ?.comentario
    ) ||
    "Las cotizaciones están temporalmente pausadas.";

  const mensajeAviso =
    obtenerTexto(
      configuracion
        ?.mostrar_aviso_emergente
        ?.comentario
    ) ||
    mensajeEstado;

  const fechaReapertura =
    fechaDeReapertura(
      configuracion?.fecha_reapertura
    );

  // Título del aviso: el que escribiste en Configuración (vacío = sin título).
  const tituloAviso = obtenerTexto(configuracion?.aviso_titulo?.valor);

  function cerrarAviso() {
  setAvisoVisible(false);
  try {
    sessionStorage.setItem(
      CLAVE_AVISO_CERRADO,
      [tituloAviso, obtenerTexto(configuracion?.mostrar_aviso_emergente?.comentario)].join("|")
    );
  } catch {
    /* sin almacenamiento: vuelve a salir al recargar */
  }
}

if (cotizacionBloqueada) {
  return (
    <AvisoKint
      tamano="grande"
      titulo="Pausamos los pedidos por unos días"
      etiquetaEstado="Pedidos pausados"
      mensaje={mensajeEstado}
      fecha={fechaReapertura}
      etiquetaFecha="Volvemos a abrir"
      textoBoton="Ver mi pedido"
      hrefBoton="/seguimiento"
      textoBotonSecundario="Volver al inicio"
      hrefBotonSecundario="/"
      extra={<CodigoPausa onPase={setPase} />}
    />
  );
}

if (!avisoVisible) {
  return null;
}

return (
  <AvisoKint
    tamano="compacto"
    titulo={tituloAviso}
    mensaje={mensajeAviso}
    fecha={fechaReapertura}
    etiquetaFecha="Reapertura"
    textoBoton="Entendido"
    onCerrar={cerrarAviso}
  />
);
}