"use client";

import { useId } from "react";

/*
 * Emblemas del podio Top Kint: cada puesto tiene su propio diseño.
 *  1 · Leyenda (oro): escudo con corona de joyas, rubí, laureles y rayos que giran.
 *  2 · Élite (plata): estrella de ocho puntas con alas, medallón y diamante azul.
 *  3 · Campeón (bronce): medalla dentada con espadas cruzadas, cintas y chispas.
 * En tamaños chicos (xs, sm) se dibuja solo la silueta y el número, para que se lea.
 * Las animaciones se apagan si el sistema pide menos movimiento (globals.css).
 */

type Puesto = 1 | 2 | 3;
type Tamano = "xs" | "sm" | "md" | "lg";

type Metal = {
  titulo: string;
  nombre: string;
  tonos: [string, string, string, string, string];
  brillo: string;
  aura: string;
  acento: string;
};

const METALES: Record<Puesto, Metal> = {
  1: { titulo: "Leyenda", nombre: "Oro", tonos: ["#fffbd6", "#ffd84a", "#e9a90b", "#a86a00", "#4a2c00"], brillo: "#fffde8", aura: "#ffc928", acento: "#e11d48" },
  2: { titulo: "Élite", nombre: "Plata", tonos: ["#ffffff", "#eef3f8", "#b4c2d0", "#6b7b8c", "#26303b"], brillo: "#ffffff", aura: "#8fd3ff", acento: "#38bdf8" },
  3: { titulo: "Campeón", nombre: "Bronce", tonos: ["#ffe6cc", "#f5a868", "#cd6f2c", "#86400f", "#3a1904"], brillo: "#fff1e4", aura: "#ff8a3d", acento: "#dc2626" },
};

const MEDIDAS: Record<Tamano, number> = { xs: 18, sm: 28, md: 48, lg: 116 };

const FUENTE = "var(--font-montserrat), system-ui, sans-serif";

/* Destello de 4 puntas. */
function destello(x: number, y: number, r: number) {
  const q = r * 0.16;
  return `M${x} ${y - r} Q${x + q} ${y - q} ${x + r} ${y} Q${x + q} ${y + q} ${x} ${y + r} Q${x - q} ${y + q} ${x - r} ${y} Q${x - q} ${y - q} ${x} ${y - r} Z`;
}

/* Puntos de una estrella de n puntas. */
function estrella(cx: number, cy: number, puntas: number, rExt: number, rInt: number, giro = -90) {
  const puntos: string[] = [];
  for (let i = 0; i < puntas * 2; i++) {
    const r = i % 2 ? rInt : rExt;
    const a = ((giro + (i * 180) / puntas) * Math.PI) / 180;
    puntos.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return "M" + puntos.join(" L") + " Z";
}

/* Borde dentado de medalla. */
function dentado(cx: number, cy: number, dientes: number, rExt: number, rInt: number) {
  const puntos: string[] = [];
  for (let i = 0; i < dientes * 2; i++) {
    const r = i % 2 ? rInt : rExt;
    const a = ((i * 180) / dientes) * (Math.PI / 180);
    puntos.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return "M" + puntos.join(" L") + " Z";
}

/* Rama de laurel (lado izquierdo; el derecho se espeja). */
function Laurel({ fill, borde }: { fill: string; borde: string }) {
  const hojas = [];
  for (let i = 0; i < 7; i++) {
    const a = ((118 + i * 17) * Math.PI) / 180;
    const r = 47 + (i % 2 ? -3 : 3);
    const x = 60 + r * Math.cos(a);
    const y = 66 + r * Math.sin(a);
    const giro = 118 + i * 17 - 90 + (i % 2 ? 28 : -28);
    hojas.push(
      <ellipse key={i} cx={x} cy={y} rx={7.5} ry={3.2} transform={`rotate(${giro} ${x} ${y})`} fill={fill} stroke={borde} strokeWidth="0.7" />
    );
  }
  return <g>{hojas}</g>;
}

export default function InsigniaTop({
  puesto,
  tamano = "sm",
  conTexto = false,
  className = "",
}: {
  puesto: number;
  tamano?: Tamano;
  conTexto?: boolean;
  className?: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  if (puesto !== 1 && puesto !== 2 && puesto !== 3) return null;
  const metal = METALES[puesto as Puesto];
  const [c0, c1, c2, c3, c4] = metal.tonos;
  const lado = MEDIDAS[tamano];
  const grande = tamano === "lg";
  const detalle = tamano === "md" || grande;
  const etiqueta = `Top ${puesto} Kint · ${metal.titulo} (${metal.nombre})`;

  const M = `url(#m${id})`;
  const P = `url(#p${id})`;

  const defs = (
    <defs>
      <linearGradient id={`m${id}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={c0} />
        <stop offset="0.25" stopColor={c1} />
        <stop offset="0.5" stopColor={c2} />
        <stop offset="0.72" stopColor={c1} />
        <stop offset="1" stopColor={c3} />
      </linearGradient>
      <linearGradient id={`p${id}`} x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor={c1} />
        <stop offset="0.55" stopColor={c2} />
        <stop offset="1" stopColor={c3} />
      </linearGradient>
      <linearGradient id={`b${id}`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={metal.brillo} stopOpacity="0" />
        <stop offset="0.5" stopColor={metal.brillo} stopOpacity="0.95" />
        <stop offset="1" stopColor={metal.brillo} stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`a${id}`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={metal.aura} stopOpacity="0.6" />
        <stop offset="0.6" stopColor={metal.aura} stopOpacity="0.18" />
        <stop offset="1" stopColor={metal.aura} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`g${id}`} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
        <stop offset="0.25" stopColor={metal.acento} />
        <stop offset="1" stopColor="#1a0610" />
      </radialGradient>
      <linearGradient id={`c${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ff5a6e" />
        <stop offset="1" stopColor="#9f1239" />
      </linearGradient>
    </defs>
  );

  /* Número grabado (sombra clara + número oscuro). */
  const numero = (x: number, y: number, tam: number) => (
    <>
      <text x={x} y={y + 1.6} textAnchor="middle" fontSize={tam} fontWeight="900" fontFamily={FUENTE} fill={c0} opacity="0.9">
        {puesto}
      </text>
      <text x={x} y={y} textAnchor="middle" fontSize={tam} fontWeight="900" fontFamily={FUENTE} fill={c4}>
        {puesto}
      </text>
    </>
  );

  /* Brillo que cruza la pieza (recortado a su forma). */
  const brillo = (forma: string) => (
    <>
      <clipPath id={`k${id}`}>
        <path d={forma} />
      </clipPath>
      <g clipPath={`url(#k${id})`}>
        <g className="kint-insignia-brillo">
          <rect x="-40" y="-10" width="30" height="160" fill={`url(#b${id})`} transform="rotate(22 60 66)" />
        </g>
      </g>
    </>
  );

  const rayos = (cantidad: number, largo: number) => (
    <g className="kint-insignia-giro" opacity="0.55">
      {Array.from({ length: cantidad }, (_, i) => (
        <path
          key={i}
          d={`M60 66 L57.4 ${66 - largo} L62.6 ${66 - largo} Z`}
          fill={metal.aura}
          opacity={i % 2 ? 0.35 : 0.75}
          transform={`rotate(${(i * 360) / cantidad} 60 66)`}
        />
      ))}
    </g>
  );

  const chispas = (lista: [number, number, number, number][]) =>
    lista.map(([x, y, r, retraso]) => (
      <path key={`${x}-${y}`} className="kint-insignia-destello" style={{ animationDelay: `${retraso}s` }} d={destello(x, y, r)} fill={metal.brillo} />
    ));

  let cuerpo: React.ReactNode;

  if (puesto === 1) {
    // Escudo heráldico
    const escudo = "M60 26 L96 36 L93 74 Q86 102 60 118 Q34 102 27 74 L24 36 Z";
    const escudoInterior = "M60 34 L88 42 L86 73 Q80 96 60 109 Q40 96 34 73 L32 42 Z";
    cuerpo = (
      <>
        {grande && <circle cx="60" cy="66" r="64" fill={`url(#a${id})`} />}
        {detalle && rayos(grande ? 20 : 12, 66)}
        {detalle && (
          <>
            <Laurel fill={P} borde={c4} />
            <g transform="translate(120 0) scale(-1 1)">
              <Laurel fill={P} borde={c4} />
            </g>
          </>
        )}
        <path d={escudo} fill={M} stroke={c4} strokeWidth="2" strokeLinejoin="round" />
        {/* Facetas del escudo */}
        <path d="M60 26 L60 118 Q34 102 27 74 L24 36 Z" fill={c0} opacity="0.16" />
        <path d={escudoInterior} fill={P} stroke={c0} strokeOpacity="0.9" strokeWidth="1.5" strokeLinejoin="round" />
        <path d={escudoInterior} fill="none" stroke={c4} strokeOpacity="0.35" strokeWidth="0.8" transform="translate(60 72) scale(0.9) translate(-60 -72)" />
        {detalle && brillo(escudo)}
        {/* Rubí arriba del número */}
        {detalle && (
          <path d="M60 41 L66 46 L64 53 L56 53 L54 46 Z" fill={`url(#g${id})`} stroke={c4} strokeWidth="0.8" />
        )}
        {numero(60, detalle ? 90 : 86, detalle ? 36 : 44)}
        {/* Corona con joyas */}
        <path d="M38 30 L41 9 L50 20 L60 4 L70 20 L79 9 L82 30 Z" fill={M} stroke={c4} strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="37" y="27" width="46" height="7" rx="2" fill={P} stroke={c4} strokeWidth="1.2" />
        {detalle && (
          <>
            <circle cx="60" cy="9" r="3.4" fill={`url(#g${id})`} stroke={c4} strokeWidth="0.7" />
            <circle cx="41" cy="11" r="2.4" fill="#60a5fa" stroke={c4} strokeWidth="0.6" />
            <circle cx="79" cy="11" r="2.4" fill="#60a5fa" stroke={c4} strokeWidth="0.6" />
            <circle cx="49" cy="30.5" r="1.8" fill="#34d399" />
            <circle cx="60" cy="30.5" r="2.1" fill={metal.acento} />
            <circle cx="71" cy="30.5" r="1.8" fill="#34d399" />
          </>
        )}
        {/* Cinta «LEYENDA» */}
        {grande && (
          <>
            <path d="M22 108 L36 104 L36 120 L22 124 L27 116 Z" fill="#9f1239" />
            <path d="M98 108 L84 104 L84 120 L98 124 L93 116 Z" fill="#9f1239" />
            <path d="M32 102 Q60 112 88 102 L88 118 Q60 128 32 118 Z" fill={`url(#c${id})`} stroke="#4c0519" strokeWidth="0.8" />
            <text x="60" y="117.5" textAnchor="middle" fontSize="8.5" fontWeight="900" letterSpacing="1.6" fontFamily={FUENTE} fill="#fff7ed">
              LEYENDA
            </text>
          </>
        )}
        {detalle &&
          chispas([
            [100, 18, 6, 0],
            [14, 100, 5, 1.1],
            [106, 92, 4.5, 2.2],
            [18, 24, 4, 1.6],
          ])}
      </>
    );
  } else if (puesto === 2) {
    // Estrella de ocho puntas con alas y medallón
    const forma = estrella(60, 66, 8, 44, 30, -90);
    cuerpo = (
      <>
        {grande && <circle cx="60" cy="66" r="62" fill={`url(#a${id})`} />}
        {detalle && (
          <g className="kint-insignia-giro" opacity="0.5">
            <path d={estrella(60, 66, 8, 60, 26, -67.5)} fill={metal.aura} opacity="0.45" />
          </g>
        )}
        {/* Alas filosas (4 plumas por lado) */}
        {detalle &&
          [1, -1].map((s) => (
            <g key={s} transform={s === -1 ? "translate(120 0) scale(-1 1)" : undefined}>
              {[0, 1, 2, 3].map((i) => (
                <path
                  key={i}
                  d={`M${30 - i} ${48 + i * 9} C${16 - i * 3} ${44 + i * 9} ${4 - i * 2} ${36 + i * 11} ${-2 + i * 3} ${26 + i * 13} C${8 - i} ${36 + i * 12} ${18 - i} ${44 + i * 11} ${32 - i} ${56 + i * 8} Z`}
                  fill={P}
                  stroke={c4}
                  strokeWidth="0.8"
                  strokeOpacity="0.55"
                />
              ))}
            </g>
          ))}
        <path d={forma} fill={M} stroke={c4} strokeWidth="1.8" strokeLinejoin="round" />
        {/* Facetas de la estrella: cada punta mitad clara, mitad oscura */}
        {Array.from({ length: 8 }, (_, i) => {
          const a = ((-90 + i * 45) * Math.PI) / 180;
          const b = ((-90 + i * 45 + 22.5) * Math.PI) / 180;
          return (
            <path
              key={i}
              d={`M60 66 L${60 + 44 * Math.cos(a)} ${66 + 44 * Math.sin(a)} L${60 + 30 * Math.cos(b)} ${66 + 30 * Math.sin(b)} Z`}
              fill={i < 4 ? c0 : c4}
              opacity={i < 4 ? 0.3 : 0.18}
            />
          );
        })}
        {detalle && brillo(forma)}
        {/* Medallón */}
        <circle cx="60" cy="66" r="22" fill={P} stroke={c0} strokeWidth="1.6" />
        <circle cx="60" cy="66" r="18.5" fill="none" stroke={c4} strokeOpacity="0.4" strokeWidth="0.9" />
        {numero(60, 78, 32)}
        {/* Diamante azul arriba */}
        {detalle && (
          <>
            <path d="M60 10 L69 18 L60 32 L51 18 Z" fill={metal.acento} stroke={c4} strokeWidth="1" />
            <path d="M60 10 L69 18 L60 20 L51 18 Z" fill="#e0f2fe" opacity="0.85" />
            <path d="M60 20 L60 32 L51 18 Z" fill="#0369a1" opacity="0.45" />
          </>
        )}
        {/* Rayitos eléctricos */}
        {grande && (
          <g className="kint-insignia-destello" style={{ animationDelay: "0.6s" }}>
            <path d="M100 30 L95 40 L100 40 L94 52" fill="none" stroke={metal.acento} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M20 84 L25 94 L20 94 L26 106" fill="none" stroke={metal.acento} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        {grande && (
          <>
            <path d="M34 110 Q60 120 86 110 L86 124 Q60 133 34 124 Z" fill="#0f172a" stroke={metal.acento} strokeWidth="1" />
            <text x="60" y="123.5" textAnchor="middle" fontSize="8.5" fontWeight="900" letterSpacing="2" fontFamily={FUENTE} fill="#e0f2fe">
              ÉLITE
            </text>
          </>
        )}
        {detalle &&
          chispas([
            [104, 66, 5.5, 0.3],
            [16, 46, 4.5, 1.4],
            [92, 108, 4, 2.4],
          ])}
      </>
    );
  } else {
    // Medalla dentada con espadas cruzadas y cintas
    const forma = dentado(60, 64, 24, 38, 34.5);
    cuerpo = (
      <>
        {grande && <circle cx="60" cy="64" r="60" fill={`url(#a${id})`} />}
        {/* Cintas */}
        <path d="M44 88 L34 124 L44 117 L50 126 L56 94 Z" fill={`url(#c${id})`} stroke="#4c0519" strokeWidth="0.8" />
        <path d="M76 88 L86 124 L76 117 L70 126 L64 94 Z" fill={`url(#c${id})`} stroke="#4c0519" strokeWidth="0.8" />
        {/* Espadas cruzadas detrás */}
        {detalle &&
          [1, -1].map((s) => (
            <g key={s} transform={`rotate(${s * 40} 60 64)`}>
              <path d="M57.5 10 L60 2 L62.5 10 L62.5 78 L57.5 78 Z" fill="#e5e7eb" stroke="#475569" strokeWidth="0.8" />
              <path d="M60 6 L60 76" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="0.8" />
              <rect x="49" y="96" width="22" height="5" rx="2" fill={P} stroke={c4} strokeWidth="0.8" />
              <rect x="57.5" y="100" width="5" height="16" rx="1.5" fill="#7c2d12" />
              <circle cx="60" cy="118.5" r="3.4" fill={M} stroke={c4} strokeWidth="0.8" />
            </g>
          ))}
        <path d={forma} fill={M} stroke={c4} strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="60" cy="64" r="29" fill={P} stroke={c0} strokeWidth="1.6" />
        <circle cx="60" cy="64" r="25" fill="none" stroke={c4} strokeOpacity="0.4" strokeWidth="0.9" strokeDasharray="2 2.4" />
        {/* Mitad iluminada */}
        <path d="M31 64 A29 29 0 0 1 89 64 Z" fill={c0} opacity="0.14" />
        {detalle && brillo(forma)}
        {numero(60, 77, 36)}
        {/* Estrella arriba */}
        {detalle && <path d={estrella(60, 24, 5, 8, 3.6)} fill={c0} stroke={c4} strokeWidth="0.8" />}
        {/* Brasas */}
        {grande &&
          [
            [22, 40, 0],
            [98, 34, 0.8],
            [104, 80, 1.6],
            [16, 86, 2.3],
          ].map(([x, y, retraso]) => (
            <circle key={`${x}-${y}`} className="kint-insignia-destello" style={{ animationDelay: `${retraso}s` }} cx={x} cy={y} r="2.6" fill="#fdba74" />
          ))}
        {grande && (
          <>
            <path d="M26 98 L94 98 L89 110 L94 122 L26 122 L31 110 Z" fill="#7c2d12" stroke="#3a1904" strokeWidth="0.8" />
            <text x="60" y="113.5" textAnchor="middle" fontSize="8" fontWeight="900" letterSpacing="1" fontFamily={FUENTE} fill="#ffedd5">
              CAMPEÓN
            </text>
          </>
        )}
        {detalle &&
          chispas([
            [100, 14, 5, 0.4],
            [18, 18, 4, 1.5],
          ])}
      </>
    );
  }

  const insignia = (
    <svg
      viewBox="0 0 120 132"
      width={lado}
      height={lado * 1.1}
      role="img"
      aria-label={etiqueta}
      className={`kint-insignia shrink-0 overflow-visible ${conTexto ? "" : className}`}
      style={{ filter: `drop-shadow(0 ${grande ? 8 : 1.5}px ${grande ? 18 : 3}px ${metal.aura}66)` }}
    >
      <title>{etiqueta}</title>
      {defs}
      {cuerpo}
    </svg>
  );

  if (!conTexto) return insignia;

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {insignia}
      <span
        className="rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.14em]"
        style={{ background: `linear-gradient(135deg, ${c0}, ${c1} 45%, ${c2})`, color: c4 }}
      >
        Top {puesto} · {metal.titulo}
      </span>
    </span>
  );
}
