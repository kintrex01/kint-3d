import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  MapPin,
  Palette,
  Radio,
  ScanSearch,
  X,
} from "lucide-react";

/*
 * Inicio › «El estándar Kint»: lo que el cliente recibe siempre, con un
 * link para comprobarlo. Todo lo que dice acá ya existe en la web (visor 3D,
 * opciones del presupuesto, seguimiento con correos, impresora en vivo,
 * fotos finales, entrega en FADU, colores reales). No prometer nada que no esté.
 */

const ESTANDARES = [
  {
    icono: ScanSearch,
    titulo: "Revisamos tu archivo antes de cobrarte",
    texto: "Cada modelo pasa por una revisión: piezas, escala y espesores mínimos. Si algo no va a imprimir bien, te lo decimos antes de empezar.",
    prueba: "Revisá tu archivo en 3D",
    href: "/preparador-3d",
  },
  {
    icono: BadgeCheck,
    titulo: "Presupuesto claro, con opciones",
    texto: "Ves el precio aproximado al instante y después recibís el presupuesto con tiempos y gramos reales. Elegís la opción que te sirve.",
    prueba: "Cotizar ahora",
    href: "/cotizar",
  },
  {
    icono: Radio,
    titulo: "La impresora, en vivo",
    texto: "Sabés qué se está imprimiendo, cuántas horas hay por delante y desde cuándo puede empezar tu maqueta. Sin vueltas.",
    prueba: "Ver la agenda en vivo",
    href: "/agenda",
  },
  {
    icono: Check,
    titulo: "Seguimiento en cada etapa",
    texto: "Tu pedido tiene su página: recibido, presupuestado, pagado, imprimiendo, terminado. Te llega un correo en cada paso.",
    prueba: "Consultar mi pedido",
    href: "/seguimiento",
  },
  {
    icono: Camera,
    titulo: "Fotos antes de la entrega",
    texto: "Cuando termina, te mandamos fotos reales de tu maqueta. Ves el resultado antes de ir a buscarla.",
    prueba: "Ver trabajos entregados",
    href: "/galeria",
  },
  {
    icono: MapPin,
    titulo: "Entrega gratis en FADU",
    texto: "Coordinamos el día y la hora. Y si no estás en la facultad, coordinamos el envío según tu ubicación.",
    prueba: "Ver cuándo estoy en FADU",
    href: "/agenda",
  },
] as const;

const COMPARACION = [
  ["Mandás el archivo y esperás a ver qué sale", "Revisamos el modelo y te avisamos antes de imprimir"],
  ["Un precio en un mensaje, sin detalle", "Presupuesto con opciones, tiempo y gramos reales"],
  ["Preguntar todos los días «¿cómo va?»", "Seguimiento en vivo y un correo en cada etapa"],
  ["Ver el resultado recién al retirarlo", "Fotos de tu maqueta antes de la entrega"],
  ["Colores «los que haya»", "Más de 15 colores reales para elegir y combinar"],
] as const;

export default function EstandarKint() {
  return (
    <section className="relative z-20 px-5 py-24 sm:px-8 sm:py-28" aria-labelledby="titulo-estandar">
      <div className="mx-auto max-w-6xl">
        {/* Encabezado */}
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-black uppercase tracking-[0.45em] text-red-600">El estándar Kint</p>
          <div className="mx-auto mt-4 h-[2px] w-12 bg-red-600" />
          <h2 id="titulo-estandar" className="mt-7 text-3xl font-black leading-[1.1] tracking-tight text-[var(--text-main)] sm:text-5xl">
            Tu maqueta, tratada como un proyecto profesional.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-[var(--text-muted)] sm:text-lg">
            No es «mandame el archivo y vemos». Cada pedido tiene revisión, presupuesto claro, seguimiento y fotos del resultado.
            Esto es lo que recibís siempre.
          </p>
        </div>

        {/* Los seis compromisos */}
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ESTANDARES.map(({ icono: Icono, titulo, texto, prueba, href }, indice) => (
            <article
              key={titulo}
              className="group relative flex flex-col overflow-hidden rounded-3xl border border-[var(--kint-panel-border)] bg-[var(--kint-panel)]/80 p-6 shadow-[0_18px_50px_-28px_rgba(29,79,154,0.45)] backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[var(--blue-main)]/40 hover:shadow-[0_26px_60px_-26px_rgba(29,79,154,0.55)]"
            >
              <span aria-hidden className="pointer-events-none absolute -right-3 -top-6 text-[110px] font-black leading-none text-[var(--blue-main)] opacity-[0.06]">
                {String(indice + 1).padStart(2, "0")}
              </span>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#2f63c4,#14295f)] text-white shadow-[0_10px_24px_-10px_rgba(31,63,133,0.8)]">
                <Icono size={22} strokeWidth={2} />
              </span>
              <h3 className="mt-5 text-lg font-black leading-snug text-[var(--text-main)]">{titulo}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-[var(--text-muted)]">{texto}</p>
              <Link
                href={href}
                className="mt-5 inline-flex items-center gap-1.5 self-start text-sm font-bold text-[var(--blue-main)] transition group-hover:gap-2.5"
              >
                {prueba}
                <ArrowRight size={15} />
              </Link>
            </article>
          ))}
        </div>

        {/* Lo habitual vs Kint 3D */}
        <p className="mt-20 text-center text-xs font-black uppercase tracking-[0.3em] text-[var(--text-muted)] sm:hidden">Lo habitual vs. Kint 3D</p>
        <div className="mt-4 sm:mt-20 overflow-hidden rounded-3xl border border-[var(--kint-panel-border)] bg-[var(--kint-panel)]/85 shadow-[0_24px_70px_-34px_rgba(29,79,154,0.5)] backdrop-blur-xl">
          <div className="hidden grid-cols-2 border-b border-[var(--kint-panel-border)] sm:grid">
            <p className="px-4 py-4 text-[11px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] sm:px-7">Lo habitual</p>
            <p className="flex items-center gap-2 bg-[linear-gradient(135deg,#2f63c4,#14295f)] px-4 py-4 text-[11px] font-black uppercase tracking-[0.2em] text-white sm:px-7">
              <Palette size={14} aria-hidden className="hidden sm:block" />
              Con Kint 3D
            </p>
          </div>
          <ul>
            {COMPARACION.map(([antes, ahora]) => (
              <li key={ahora} className="grid grid-cols-1 border-b border-[var(--kint-panel-border)] last:border-b-0 sm:grid-cols-2">
                <p className="flex gap-2.5 px-5 pb-1 pt-4 text-[13px] leading-6 text-[var(--text-muted)] line-through decoration-red-500/40 sm:px-7 sm:py-4 sm:text-sm sm:no-underline">
                  <X size={16} className="mt-1 shrink-0 text-red-500/80" aria-hidden />
                  {antes}
                </p>
                <p className="flex gap-2.5 px-5 pb-4 pt-1 text-sm font-semibold leading-6 text-[var(--text-main)] sm:bg-[var(--blue-main)]/[0.06] sm:px-7 sm:py-4">
                  <Check size={16} className="mt-1 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
                  {ahora}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* Franja chica de garantías, para debajo de los botones del inicio. */
export function GarantiasKint() {
  const items = [
    { icono: ScanSearch, texto: "Revisión de cada archivo" },
    { icono: Radio, texto: "Seguimiento en vivo" },
    { icono: Camera, texto: "Fotos antes de entregar" },
    { icono: MapPin, texto: "Entrega gratis en FADU" },
  ];
  return (
    <ul className="mt-7 grid w-full grid-cols-2 gap-2 md:w-[680px] md:grid-cols-4">
      {items.map(({ icono: Icono, texto }) => (
        <li
          key={texto}
          className="flex items-center gap-2 rounded-2xl border border-[var(--kint-panel-border)] bg-[var(--kint-panel)]/70 px-3 py-2.5 text-[12px] font-bold leading-tight text-[var(--text-main)] backdrop-blur-md"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--blue-main)]/12 text-[var(--blue-main)]">
            <Icono size={15} strokeWidth={2.2} />
          </span>
          {texto}
        </li>
      ))}
    </ul>
  );
}
