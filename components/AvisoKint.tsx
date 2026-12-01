"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarDays, Info, X } from "lucide-react";

type AvisoKintProps = {
  titulo?: string;
  mensaje: string;
  fecha?: string;
  etiquetaFecha?: string;
  tamano?: "compacto" | "grande";

  textoBoton?: string;
  hrefBoton?: string;
  onCerrar?: () => void;

  textoBotonSecundario?: string;
  hrefBotonSecundario?: string;

  /* Solo el grande: lo que va antes de los botones (ej. el campo del código) y el texto de arriba. */
  extra?: ReactNode;
  etiquetaEstado?: string;
};

export default function AvisoKint({
  titulo = "Aviso importante",
  mensaje,
  fecha,
  etiquetaFecha = "Reapertura",
  tamano = "compacto",

  textoBoton = "Entendido",
  hrefBoton,
  onCerrar,

  textoBotonSecundario,
  hrefBotonSecundario,
  extra,
  etiquetaEstado = "Pausado",
}: AvisoKintProps) {
  const esGrande = tamano === "grande";

  /*
   * AVISO EMERGENTE: tarjeta sobria (claro u oscuro según la página), un
   * ícono chico, el título opcional (vacío = sin título), el mensaje, la
   * fecha si hay y un botón. Se cierra tocando afuera, la X o el botón.
   */
  if (!esGrande) {
    const claseBoton =
      "mt-6 flex h-11 w-full items-center justify-center rounded-xl bg-[var(--text-main)] text-sm font-semibold text-[var(--page-bg)] transition hover:opacity-90 active:scale-[0.99]";
    return (
      <div
        className="kint-aviso-fondo fixed inset-0 z-[9998] flex items-end justify-center bg-black/45 px-4 pb-4 backdrop-blur-[2px] sm:items-center sm:pb-0"
        onClick={onCerrar}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-label={titulo || "Aviso de Kint 3D"}
          onClick={(evento) => evento.stopPropagation()}
          className="kint-aviso-tarjeta relative w-full max-w-[420px] rounded-2xl border border-[var(--kint-panel-border)] bg-[var(--kint-panel)] p-6 text-[var(--text-main)] shadow-[0_20px_60px_rgba(0,0,0,0.25)] sm:p-7"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--kint-panel-soft)] text-[var(--text-main)]">
                <Info size={16} />
              </span>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)] opacity-80">Aviso · Kint 3D</p>
            </div>
            {onCerrar && (
              <button
                type="button"
                onClick={onCerrar}
                className="-mr-2 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:bg-[var(--kint-panel-soft)] hover:text-[var(--text-main)]"
                aria-label="Cerrar aviso"
              >
                <X size={18} />
              </button>
            )}
          </div>

          {titulo && <h2 className="mt-5 text-xl font-semibold leading-snug tracking-tight">{titulo}</h2>}

          <p className={`whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--text-muted)] ${titulo ? "mt-2" : "mt-5"}`}>{mensaje}</p>

          {fecha && (
            <p className="mt-4 flex items-center gap-2 border-t border-[var(--kint-panel-border)] pt-4 text-sm">
              <CalendarDays size={15} className="shrink-0 text-[var(--text-muted)]" />
              <span className="text-[var(--text-muted)]">{etiquetaFecha}:</span>
              <span className="font-semibold">{fecha}</span>
            </p>
          )}

          {hrefBoton ? (
            <Link href={hrefBoton} className={claseBoton}>
              {textoBoton}
            </Link>
          ) : (
            <button type="button" onClick={onCerrar} className={claseBoton}>
              {textoBoton}
            </button>
          )}
        </section>
      </div>
    );
  }

  /*
   * AVISO GRANDE: pantalla de pausa (cotizar cerrado). Misma tarjeta sobria
   * que el emergente, más grande: título, mensaje, cuándo vuelve, lo extra
   * (ej. el campo del código que deja pasar) y los botones.
   */
  const claseBotonGrande =
    "flex h-12 w-full shrink-0 items-center justify-center rounded-xl px-5 text-sm font-semibold transition active:scale-[0.99] sm:w-auto sm:flex-1";
  return (
    <div className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-[var(--page-bg)]/85 px-4 py-8 backdrop-blur-md sm:items-center">
      <section
        role="dialog"
        aria-modal="true"
        aria-label={titulo || "Aviso de Kint 3D"}
        className="kint-aviso-tarjeta w-full max-w-lg rounded-2xl border border-[var(--kint-panel-border)] bg-[var(--kint-panel)] p-6 text-[var(--text-main)] shadow-[0_24px_70px_rgba(0,0,0,0.25)] sm:p-8"
      >
        <p className="inline-flex items-center gap-2 rounded-full bg-[var(--kint-panel-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
          Kint 3D · {etiquetaEstado}
        </p>

        <h1 className="mt-5 text-2xl font-semibold leading-tight tracking-tight sm:text-[28px]">{titulo}</h1>

        <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--text-muted)]">{mensaje}</p>

        {fecha && (
          <div className="mt-5 flex items-center gap-3 rounded-xl border border-[var(--kint-panel-border)] bg-[var(--kint-panel-soft)] px-4 py-3">
            <CalendarDays size={20} className="shrink-0 text-[var(--text-muted)]" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">{etiquetaFecha}</p>
              <p className="text-base font-semibold first-letter:uppercase">{fecha}</p>
            </div>
          </div>
        )}

        {extra}

        <div className={`mt-6 flex flex-col gap-2.5 ${textoBotonSecundario && hrefBotonSecundario ? "sm:flex-row" : ""}`}>
          {hrefBoton ? (
            <Link href={hrefBoton} className={`${claseBotonGrande} bg-[var(--text-main)] text-[var(--page-bg)] hover:opacity-90`}>
              {textoBoton}
            </Link>
          ) : (
            <button type="button" onClick={onCerrar} className={`${claseBotonGrande} bg-[var(--text-main)] text-[var(--page-bg)] hover:opacity-90`}>
              {textoBoton}
            </button>
          )}
          {textoBotonSecundario && hrefBotonSecundario && (
            <Link
              href={hrefBotonSecundario}
              className={`${claseBotonGrande} border border-[var(--kint-panel-border)] hover:bg-[var(--kint-panel-soft)]`}
            >
              {textoBotonSecundario}
            </Link>
          )}
        </div>

        <p className="mt-5 text-xs leading-5 text-[var(--text-muted)]">
          Los pedidos que ya hiciste siguen igual: podés ver cómo van en el seguimiento.
        </p>
      </section>
    </div>
  );
}
