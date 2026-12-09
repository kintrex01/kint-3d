"use client";
import { extrasFilamento, fotoFilamento } from "@/lib/colores-filamento";
import { coloresConTonoDesdeConfig, coloresVisiblesDesdeConfig, preciosMonosDesdeConfig } from "@/lib/extras-color";

import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";
import FondoKintAnimado from "@/components/FondoKintAnimado";
import CalendarioEntrega from "@/components/CalendarioEntrega";
import AgendaImpresora from "@/components/AgendaImpresora";
import VerAgenda from "@/components/VerAgenda";
import { marcarPaso } from "@/lib/embudo";
import { correoRecordado, olvidarCorreo, recordarCorreo } from "@/lib/correo-recordado";
import { medirSTL } from "@/lib/precio-estimado";
import { guardarParaVisor, leerParaVisor } from "@/lib/archivos-para-visor";
import TarjetaPrecioEstimado from "@/components/TarjetaPrecioEstimado";
import EjemplosBienArmados from "@/components/EjemplosBienArmados";
import SumarProductosCotizar, { type ExtraElegido } from "@/components/SumarProductosCotizar";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type OpcionConfiguracion = {
  valor: string | number;
  comentario: string;
};

type BeneficioCodigo = {
  codigo: string;
  descuento: number;
  vencimiento: string;
  origen: string;
  nombre: string;
};

/* Código especial (ej. P-BETO): descuento con colores permitidos. */
type CodigoEspecialInfo = {
  existe: boolean;
  codigo?: string;
  nombre?: string;
  descuento?: number;
  colores?: string[];
  bloqueados?: string[]; // vienen puestos y no se pueden sacar
  boquillaFija?: string; // texto de la opción («0.2 mm — Máximo detalle»…), vacío = libre
  armadoFijo?: string;
  unSoloColor?: boolean;
  disponible?: boolean;
  motivo?: string;
};

type Configuracion = Record<
  string,
  OpcionConfiguracion
>;

function nombreFilamentoDesdeClave(clave: string) {
  return clave
    .replace(/^filamento_/, "")
    .split("_")
    .map(
      (palabra) =>
        palabra.charAt(0).toUpperCase() +
        palabra.slice(1)
    )
    .join(" ");
}

function ImagenFilamento({
  nombre,
  habilitado,
  comentario = "",
}: {
  nombre: string;
  habilitado: boolean;
  comentario?: string; // filamentos del panel: "color: #... · foto: https://..."
}) {
  const extras = extrasFilamento(comentario);
  const [intento, setIntento] =
    useState(0);

  // Primero la foto liviana (public/colores/grande); si no hay, la original.
  const liviana = fotoFilamento(nombre)?.grande;
  const fuentes = [
    ...(extras.foto ? [extras.foto] : []),
    ...(liviana ? [liviana] : []),
    `/colores/${nombre}.png`,
    `/colores/${nombre}.jpg`,
    `/colores/${nombre}.jpeg`,
  ];

  // Color nuevo sin foto todavía: el color con un «Foto próximamente».
  if (intento >= fuentes.length && extras.color) {
    return (
      <div
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-4 border-white/70 shadow-inner sm:h-24 sm:w-24"
        style={{ background: extras.color }}
        aria-label={nombre}
      >
        <span className="rounded-full bg-black/45 px-1.5 py-0.5 text-center text-[8px] font-bold leading-3 text-white sm:text-[10px]">
          Foto próximamente
        </span>
      </div>
    );
  }

  if (intento >= fuentes.length) {
    return (
      <div className="mx-auto flex h-16 w-16 sm:h-24 sm:w-24 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--card-bg)] px-3 text-center text-[11px] font-medium text-[var(--text-muted)] opacity-70">
        Próximamente
      </div>
    );
  }

  return (
    <img
      src={fuentes[intento]}
      alt={nombre}
      onError={() =>
        setIntento(
          (actual) => actual + 1
        )
      }
      className={`mx-auto h-16 w-16 sm:h-24 sm:w-24 object-contain ${
        !habilitado
          ? "grayscale-[35%] brightness-90"
          : ""
      }`}
    />
  );
}

export default function Cotizar() {
  const [nombre, setNombre] = useState("");
const [email, setEmail] = useState("");
// El correo vino solo (sesión de la cuenta o último pedido en este dispositivo).
const [correoAutomatico, setCorreoAutomatico] = useState(false);

/* Cliente conocido: el correo se completa solo y aparece "¡Hola, …!". */
useEffect(() => {
  const recordado = correoRecordado();
  if (recordado) {
    setEmail(recordado);
    setCorreoAutomatico(true);
  }
}, []);

const [alias, setAlias] = useState("");
const [clienteExiste, setClienteExiste] =
  useState<boolean | null>(null);

const [estadoCliente, setEstadoCliente] =
  useState("");

// La cuenta ya tiene celular guardado (consultar_cliente no muestra el número).
const [tieneTelefono, setTieneTelefono] =
  useState(false);

const [consultandoCliente, setConsultandoCliente] =
  useState(false);

const [aliasDisponible, setAliasDisponible] =
  useState<boolean | null>(null);

const [mensajeAlias, setMensajeAlias] =
  useState("");

const [verificandoAlias, setVerificandoAlias] =
  useState(false);

  const [puntosDisponibles, setPuntosDisponibles] =
  useState(0);

  const [
  beneficiosDisponibles,
  setBeneficiosDisponibles,
] = useState<BeneficioCodigo[]>([]);

const [telefono, setTelefono] = useState("");
  const [fechaEntrega, setFechaEntrega] = useState("");
  // Días que le sirven para la entrega (fechaEntrega = el primero).
  const [diasEntrega, setDiasEntrega] = useState<string[]>([]);
  const [escala, setEscala] = useState("");
  const [escalaPersonalizada, setEscalaPersonalizada] = useState("");
  const [color, setColor] = useState<string[]>([]);
  const [armado, setArmado] = useState("");
  const [alisado, setAlisado] =
  useState("No requiero este servicio");
  const [boquilla, setBoquilla] = useState("");
  const [comentarios, setComentarios] = useState("");
  const [codigoDescuento, setCodigoDescuento] = useState("");
  const [codigoEspecial, setCodigoEspecial] = useState<CodigoEspecialInfo | null>(null);
  const [consultandoCodigo, setConsultandoCodigo] = useState(false);
  // "Mi modelo cumple los requisitos" (obligatoria).
  const [cumpleRequisitos, setCumpleRequisitos] = useState(false);
  // Productos de la tienda que suma a su pedido.
  const [extras, setExtras] = useState<ExtraElegido[]>([]);
  const [extrasEnviados, setExtrasEnviados] = useState<string[]>([]);
  const [pedidoPrioritario, setPedidoPrioritario] =
  useState(false);
  const [archivos, setArchivos] = useState<File[]>([]);
  const [archivoPesadoWhatsapp, setArchivoPesadoWhatsapp] = useState(false);
  // Modelo de internet (link) en vez de archivo propio: la página pasa a «modelos en línea»
  // (sin escala ni armado; pide el link y de qué tamaño lo quiere).
  const [origen, setOrigen] = useState<"archivo" | "link">("archivo");
  const [linkModelo, setLinkModelo] = useState("");
  const [tamanoModo, setTamanoModo] = useState<"original" | "medida">("medida");
  const [tamanoCm, setTamanoCm] = useState("");
  const [tamanoDesde, setTamanoDesde] = useState("");
  const [tamanoHasta, setTamanoHasta] = useState("");
  // Volumen y medidas de los STL elegidos, para el precio estimado.
  const [medidasArchivos, setMedidasArchivos] = useState<{ mm3: number; mm2: number; medidas: number[] }[] | null>(null);
  const [midiendoArchivos, setMidiendoArchivos] = useState(false);
  // Revisión rápida del STL (lib/revision-rapida): null = sin STL; "revisando" mientras analiza.
  const [revision, setRevision] = useState<import("@/lib/revision-rapida").RevisionRapida | "revisando" | null>(null);
  // Por defecto se manda la copia arreglada; el cliente puede elegir mandar la suya tal cual.
  const [enviarOriginal, setEnviarOriginal] = useState(false);
  // Llegó desde el visor 3D con «Cotizar este archivo».
  const [traidoDelVisor, setTraidoDelVisor] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);

  /* Suma archivos a los que ya estaban (elegir o arrastrar otra vez no borra los anteriores). */
  function sumarArchivos(lista: FileList | File[]) {
    const nuevos = Array.from(lista).filter((archivo) => /\.(stl|skp|obj|3mf)$/i.test(archivo.name));
    if (!nuevos.length) return;
    setArchivos((actuales) => [
      ...actuales,
      ...nuevos.filter((nuevo) => !actuales.some((actual) => actual.name === nuevo.name && actual.size === nuevo.size)),
    ]);
    setTraidoDelVisor(false);
  }
  // Rango que vio el cliente en «¿Cuánto saldría?» (va en el correo al dueño).
  const [rangoEstimado, setRangoEstimado] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [numeroPedido, setNumeroPedido] = useState("");
  const [premioReclamado, setPremioReclamado] = useState("");
  const [
  pedidoRepetidoOrigen,
  setPedidoRepetidoOrigen,
] = useState("");

const [
  codigoRepetidoOrigen,
  setCodigoRepetidoOrigen,
] = useState("");

const [
  archivosRepetidos,
  setArchivosRepetidos,
] = useState<
  {
    tipo: string;
    nombre: string;
    link: string;
    id: string;
  }[]
>([]);

const [
  cargandoRepeticion,
  setCargandoRepeticion,
] = useState(false);

const [
  errorRepeticion,
  setErrorRepeticion,
] = useState("");
// Viene marcada: el que no quiera que se usen las fotos la destilda.
const [aceptaUsoImagenes, setAceptaUsoImagenes] =
  useState(true);

const [medidaCalculadora, setMedidaCalculadora] =
  useState("");

const [unidadCalculadora, setUnidadCalculadora] =
  useState<"mm" | "cm" | "m">("cm");

  const [configuracion, setConfiguracion] =
  useState<Configuracion>({});

  const [promocion, setPromocion] =
  useState<{
    activa: boolean;
    descuento: number;
    mensaje: string;
    inicio: string;
    fin: string;
  } | null>(null);

const [cargandoConfiguracion, setCargandoConfiguracion] =
  useState(true);

const [errorConfiguracion, setErrorConfiguracion] =
  useState("");


useEffect(() => {
  const emailLimpio =
    email.trim();

  setClienteExiste(null);
setEstadoCliente("");
setAliasDisponible(null);
setMensajeAlias("");
setNombre("");
setPuntosDisponibles(0);
setBeneficiosDisponibles([]);


  if (!emailLimpio) {
    setAlias("");
    return;
  }

  /*
   * Esperamos a que parezca un
   * correo válido antes de consultar.
   */
  const emailValido =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      emailLimpio
    );

  if (!emailValido) {
    setAlias("");
    return;
  }

  const controller =
    new AbortController();

  const temporizador =
    setTimeout(async () => {
      setConsultandoCliente(true);

      try {
        const response =
          await fetch(
            "/api/pedidos",
            {
              method: "POST",
              headers: {
                "Content-Type":
                  "application/json",
              },
              body: JSON.stringify({
                tipo:
                  "consultar_cliente",
                email:
                  emailLimpio,
              }),
              signal:
                controller.signal,
            }
          );

        const data =
  await response.json();

if (!response.ok || !data.ok) {
  throw new Error(
    data.error ||
      "No se pudo consultar el cliente."
  );
}

setBeneficiosDisponibles(
  Array.isArray(
    data.beneficios?.codigos
  )
    ? data.beneficios.codigos
    : []
);

setEstadoCliente(
          String(
            data.estado || ""
          )
        );

        setTieneTelefono(
          data.tieneTelefono === true
        );

        /*
         * Si existe Y ya tiene alias,
         * lo cargamos y bloqueamos.
         *
         * Si existe pero es un cliente
         * antiguo sin alias, dejamos
         * que cree uno.
         */
        if (
  data.existe &&
  String(data.alias || "").trim()
) {
  setClienteExiste(true);

  setAlias(
    String(data.alias)
  );

  setNombre(
    String(data.nombre || "")
  );

  setPuntosDisponibles(
  Number(
    data.puntosDisponibles || 0
  )
);

  setAliasDisponible(true);

  setMensajeAlias(
    "Alias asociado a este correo."
  );
} else {
  setClienteExiste(false);
  setAlias("");
  setAliasDisponible(null);
  setMensajeAlias("");
  setPuntosDisponibles(0);
}

      } catch (error) {
        if (
          error instanceof DOMException &&
          error.name ===
            "AbortError"
        ) {
          return;
        }

        console.error(error);

        setClienteExiste(null);
setAlias("");
setAliasDisponible(null);
setBeneficiosDisponibles([]);

setMensajeAlias(
  "No pudimos comprobar este correo."
);
      } finally {
        setConsultandoCliente(false);
      }
    }, 500);

  return () => {
    clearTimeout(temporizador);
    controller.abort();
  };
}, [email]);

useEffect(() => {
  /*
   * Un cliente que ya tiene alias
   * no necesita comprobarlo otra vez.
   */
  if (clienteExiste === true) {
    return;
  }

  const aliasLimpio =
    alias.trim();

  setAliasDisponible(null);
  setMensajeAlias("");

  if (!aliasLimpio) {
    return;
  }

  const cantidad =
    Array.from(aliasLimpio).length;

  if (cantidad < 3) {
    setAliasDisponible(false);

    setMensajeAlias(
      "El alias debe tener al menos 3 caracteres."
    );

    return;
  }

  if (cantidad > 20) {
    setAliasDisponible(false);

    setMensajeAlias(
      "El alias puede tener como máximo 20 caracteres."
    );

    return;
  }

  const controller =
    new AbortController();

  const temporizador =
    setTimeout(async () => {
      setVerificandoAlias(true);

      try {
        const response =
          await fetch(
            "/api/pedidos",
            {
              method: "POST",
              headers: {
                "Content-Type":
                  "application/json",
              },
              body:
                JSON.stringify({
                  tipo:
                    "verificar_alias",
                  email:
                    email.trim(),
                  alias:
                    aliasLimpio,
                }),
              signal:
                controller.signal,
            }
          );

        const data =
          await response.json();

        if (!response.ok || !data.ok) {
          throw new Error(
            data.error ||
              "No se pudo verificar el alias."
          );
        }

        setAliasDisponible(
          data.disponible === true
        );

        setMensajeAlias(
          data.mensaje || ""
        );

      } catch (error) {
        if (
          error instanceof DOMException &&
          error.name ===
            "AbortError"
        ) {
          return;
        }

        console.error(error);

        setAliasDisponible(false);

        setMensajeAlias(
          "No pudimos verificar el alias."
        );
      } finally {
        setVerificandoAlias(false);
      }
    }, 500);

  return () => {
    clearTimeout(temporizador);
    controller.abort();
  };
}, [
  alias,
  email,
  clienteExiste,
]);

useEffect(() => {
  async function cargarConfiguracion() {
    try {
      const response = await fetch(
  "/api/configuracion"
);;

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(
          data.error ||
            "No se pudo cargar la configuración."
        );
      }

      setConfiguracion(data.configuracion || {});
setPromocion(data.promocion || null);
    } catch (error) {
      console.error(error);

      setErrorConfiguracion(
        error instanceof Error
          ? error.message
          : "No se pudo cargar la configuración."
      );
    } finally {
      setCargandoConfiguracion(false);
    }
  }

  cargarConfiguracion();
}, []);

useEffect(() => {
  if (cargandoConfiguracion) {
    return;
  }

  const parametros =
    new URLSearchParams(
      window.location.search
    );

  const pedido =
    String(
      parametros.get(
        "repetirPedido"
      ) || ""
    ).trim();

  const codigo =
    String(
      parametros.get(
        "codigo"
      ) || ""
    ).trim();

  if (!pedido || !codigo) {
    return;
  }

  let cancelado = false;

  async function cargarPedidoAnterior() {
    setCargandoRepeticion(true);
    setErrorRepeticion("");

    try {
      const response =
        await fetch(
          `/api/pedidos?tipo=repetir_pedido&pedido=${encodeURIComponent(
            pedido
          )}&codigo=${encodeURIComponent(
            codigo
          )}`,
          {
            cache: "no-store",
          }
        );

      const data =
        await response.json();

      if (
        !response.ok ||
        !data.ok
      ) {
        throw new Error(
          data.error ||
            "No se pudo cargar el pedido anterior."
        );
      }

      if (cancelado) {
        return;
      }

      const datos =
        data.datos || {};

      setPedidoRepetidoOrigen(
        String(
          data.pedidoOrigen ||
            pedido
        )
      );

      setCodigoRepetidoOrigen(
        codigo
      );

      setEmail(
        String(
          datos.email || ""
        )
      );

      setTelefono(
        String(
          datos.telefono || ""
        )
      );

      const escalaAnterior =
        String(
          datos.escala || ""
        )
          .replace(/^'/, "")
          .trim();

      const escalasNormales = [
        "1:50",
        "1:75",
        "1:100",
        "1:200",
        "1:250",
        "1:500",
        "1:1000",
        "No es necesario",
      ];

      if (
        escalasNormales.includes(
          escalaAnterior
        )
      ) {
        setEscala(
          escalaAnterior
        );

        setEscalaPersonalizada(
          ""
        );
      } else if (
        /^1:\d+(?:[.,]\d+)?$/.test(
          escalaAnterior
        )
      ) {
        setEscala(
          "Otra escala"
        );

        setEscalaPersonalizada(
          escalaAnterior.replace(
            /^1:/,
            ""
          )
        );
      }

      setColor(
        String(
          datos.color || ""
        )
          .split(",")
          .map(
            (item) =>
              item.trim()
          )
          .filter(Boolean)
      );

      setArmado(
        String(
          datos.armado || ""
        )
      );

      setAlisado(
        String(
          datos.alisado ||
            "No requiero este servicio"
        )
      );

      setBoquilla(
        String(
          datos.boquilla || ""
        )
      );

      setArchivosRepetidos(
        Array.isArray(
          data.archivos
        )
          ? data.archivos
          : []
      );

    } catch (error) {
      console.error(error);

      setErrorRepeticion(
        error instanceof Error
          ? error.message
          : "No se pudo cargar el pedido anterior."
      );

    } finally {
      if (!cancelado) {
        setCargandoRepeticion(false);
      }
    }
  }

  cargarPedidoAnterior();

  return () => {
    cancelado = true;
  };

}, [cargandoConfiguracion]);

const estadoAceptarPedidos = String(
  configuracion.aceptar_pedidos?.valor || ""
)
  .trim()
  .toLowerCase();

const pedidosDeshabilitados =
  estadoAceptarPedidos !== "habilitada" &&
  estadoAceptarPedidos !== "habilitado";

const pedidoUrgenteHabilitado =
  String(
    configuracion.pedido_urgente?.valor || ""
  ).toLowerCase() === "habilitada";

const pedidoUrgenteValor = Number(
  configuracion.pedido_urgente_valor?.valor || 0
);

const pedidoUrgenteCupos = Number(
  configuracion.pedido_urgente_cupos?.valor || 0
);

const pedidoUrgenteComentario =
  configuracion.pedido_urgente?.comentario ||
  "Tu pedido tendrá prioridad en la cola de producción. El recargo se aplicará al presupuesto final y está sujeto a disponibilidad.";

const pedidoUrgenteDisponible =
  pedidoUrgenteHabilitado &&
  pedidoUrgenteCupos > 0;

  const armadoHabilitado =
  String(configuracion.armado?.valor || "")
    .trim()
    .toLowerCase() === "habilitada";

    const alisadoHabilitado =
  String(configuracion.alisado?.valor || "")
    .trim()
    .toLowerCase() === "habilitada";

const boquilla02Habilitada =
  String(configuracion.boquilla_0_2?.valor || "")
    .trim()
    .toLowerCase() === "habilitada";

const boquilla04Habilitada =
  String(configuracion.boquilla_0_4?.valor || "")
    .trim()
    .toLowerCase() === "habilitada";

 const filamentosConfigurados =
  Object.entries(configuracion)
    .filter(([clave]) =>
      clave.startsWith("filamento_")
    )
    .map(([clave, opcion]) => {
      const estado = String(
        opcion?.valor || ""
      )
        .trim()
        .toLowerCase();

      return {
        nombre: nombreFilamentoDesdeClave(clave),

        // Lo que ve el cliente; al pedido se manda `nombre` (la clave).
        etiqueta:
          extrasFilamento(String(opcion?.comentario || "")).nombre ||
          nombreFilamentoDesdeClave(clave),

        clave,

        habilitado: [
          "habilitada",
          "habilitado",
          "sí",
          "si",
        ].includes(estado),

        comentario: String(
          opcion?.comentario || ""
        ).trim(),
      };
    })
    .sort((a, b) => {
      // Primero el orden que eligió el dueño en el panel; sin orden, los disponibles adelante.
      const ordenA = extrasFilamento(a.comentario).orden ?? Infinity;
      const ordenB = extrasFilamento(b.comentario).orden ?? Infinity;
      if (ordenA !== ordenB) {
        return ordenA - ordenB;
      }

      if (a.habilitado === b.habilitado) {
        return 0;
      }

      return a.habilitado ? -1 : 1;
    });

  const mensajePedidosDeshabilitados =
  configuracion.aceptar_pedidos?.comentario ||
  `Cotizaciones no disponibles

En este momento no estamos aceptando nuevos pedidos.`;

const lineasMensajePedidos =
  mensajePedidosDeshabilitados.split(/\r?\n/);

const tituloPedidosDeshabilitados =
  lineasMensajePedidos[0] ||
  "Cotizaciones no disponibles";

const detallePedidosDeshabilitados =
  lineasMensajePedidos.slice(1).join("\n").trim();

  useEffect(() => {
  if (!pedidoUrgenteDisponible) {
    setPedidoPrioritario(false);
  }
}, [pedidoUrgenteDisponible]);

useEffect(() => {
  if (cargandoConfiguracion) {
    return;
  }

  if (!armadoHabilitado) {
    setArmado("No requiero este servicio");
  }
}, [
  armadoHabilitado,
  cargandoConfiguracion,
]);

useEffect(() => {
  if (!alisadoHabilitado) {
    setAlisado("No requiero este servicio");
  }
}, [alisadoHabilitado]);

useEffect(() => {
  if (
    boquilla.includes("0.2") &&
    !boquilla02Habilitada
  ) {
    setBoquilla("");
  }

  if (
    boquilla.includes("0.4") &&
    !boquilla04Habilitada
  ) {
    setBoquilla("");
  }
}, [
  boquilla,
  boquilla02Habilitada,
  boquilla04Habilitada,
]);
 useEffect(() => {
  setColor((actual) => {
    const coloresHabilitados = new Set(
      Object.entries(configuracion)
        .filter(([clave, opcion]) => {
          if (!clave.startsWith("filamento_")) {
            return false;
          }

          const estado = String(
            opcion?.valor || ""
          )
            .trim()
            .toLowerCase();

          return [
            "habilitada",
            "habilitado",
            "sí",
            "si",
          ].includes(estado);
        })
        .map(([clave]) =>
          nombreFilamentoDesdeClave(clave)
        )
    );

    const coloresValidos = actual.filter(
      (nombreSeleccionado) =>
        coloresHabilitados.has(nombreSeleccionado)
    );

    return coloresValidos.length === actual.length
      ? actual
      : coloresValidos;
  });
}, [configuracion]);

const esLink = origen === "link";
const linkValido = /^https?:\/\/[^\s/]+\.[^\s]{2,}/i.test(linkModelo.trim());
const tamanoCompleto =
  tamanoModo === "original" ||
  (Number(tamanoCm.replace(",", ".")) > 0 && Boolean(tamanoDesde.trim()) && Boolean(tamanoHasta.trim()));
// Lo que le llega al dueño en los comentarios del pedido.
const textoModelo = esLink
  ? [
      `Modelo de internet: ${linkModelo.trim()}`,
      tamanoModo === "original"
        ? "Tamaño: el original del modelo"
        : `Tamaño: ${tamanoCm.replace(",", ".")} cm, medido de ${tamanoDesde.trim()} a ${tamanoHasta.trim()}`,
    ].join("\n")
  : "";

const escalaCompleta =
  esLink ||
  Boolean(escala) &&
  (
    escala !== "Otra escala" ||
    Boolean(escalaPersonalizada.trim())
  );

const armadoCompleto =
  esLink ||
  !armadoHabilitado ||
  Boolean(armado);

/* Precio estimado: activo salvo que se apague en Configuración. */
const precioEstimadoActivo =
  !configuracion.precio_estimado ||
  ["habilitada", "habilitado"].includes(
    String(configuracion.precio_estimado.valor || "").trim().toLowerCase()
  );

/* Opciones únicas: se eligen solas y no se muestran (menos para leer). */
const coloresDisponibles = filamentosConfigurados.filter((item) => item.habilitado);
const colorUnico = coloresDisponibles.length === 1 ? coloresDisponibles[0].nombre : "";
const mostrarBoquilla = boquilla02Habilitada && boquilla04Habilitada;
const boquillaPorDefecto =
  boquilla02Habilitada && !boquilla04Habilitada
    ? "0.2 mm — Máximo detalle"
    : boquilla04Habilitada && !boquilla02Habilitada
    ? "0.4 mm — Mejor equilibrio"
    : "Que Kint 3D decida";

useEffect(() => {
  if (cargandoConfiguracion) return;
  // Con boquilla fija por un código especial, manda esa (no la de siempre).
  const fijaDelCodigo = codigoEspecial?.disponible ? codigoEspecial.boquillaFija : "";
  if (fijaDelCodigo) {
    if (boquilla !== fijaDelCodigo) setBoquilla(fijaDelCodigo);
    return;
  }
  if (!mostrarBoquilla && boquilla !== boquillaPorDefecto) setBoquilla(boquillaPorDefecto);
}, [cargandoConfiguracion, mostrarBoquilla, boquilla, boquillaPorDefecto, codigoEspecial]);

/*
 * Lo que viene elegido: lo decide el dueño en Configuración › Cotizar
 * («Que elijan» = vacío, lo tiene que elegir el cliente).
 */
function predeterminados() {
  const leer = (clave: string) => {
    const valor = String(configuracion[clave]?.valor ?? "").trim();
    return !valor || valor === "Que elijan" ? "" : valor;
  };
  const escalaElegida = leer("cotizar_escala");
  const colorElegido = leer("cotizar_color");
  const armadoElegido = leer("cotizar_armado");
  const boquillaElegida = leer("cotizar_boquilla");
  return {
    escala: /^1:\d+$|^No es necesario$|^Ya está a escala$/.test(escalaElegida) ? escalaElegida : "",
    color: coloresDisponibles.some((item) => item.nombre === colorElegido) ? [colorElegido] : [],
    armado: !armadoHabilitado
      ? "No requiero este servicio"
      : armadoElegido === "Sí"
      ? "Sí, quiero incluir este servicio"
      : armadoElegido === "No"
      ? "No requiero este servicio"
      : "",
    boquilla: !mostrarBoquilla
      ? boquillaPorDefecto
      : boquillaElegida === "0.2"
      ? "0.2 mm — Máximo detalle"
      : boquillaElegida === "0.4"
      ? "0.4 mm — Mejor equilibrio"
      : boquillaElegida === "Que Kint 3D decida"
      ? "Que Kint 3D decida"
      : "",
  };
}

// Una sola vez al cargar la configuración (sin pisar lo que ya venga de «repetir pedido»).
const predeterminadosPuestos = useRef(false);
useEffect(() => {
  if (cargandoConfiguracion || predeterminadosPuestos.current) return;
  predeterminadosPuestos.current = true;
  const inicial = predeterminados();
  setEscala((actual) => actual || inicial.escala);
  setColor((actual) => (actual.length ? actual : inicial.color));
  setArmado((actual) => actual || inicial.armado);
  setBoquilla((actual) => actual || inicial.boquilla);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [cargandoConfiguracion]);

useEffect(() => {
  if (colorUnico && (color.length !== 1 || color[0] !== colorUnico)) setColor([colorUnico]);
}, [colorUnico, color]);

/* Entró con el código que pasa la pausa (components/EstadoPagina): viene puesto. */
useEffect(() => {
  let pase = "";
  try {
    pase = sessionStorage.getItem("kint_pausa_codigo") || "";
  } catch {
    /* sin almacenamiento */
  }
  if (pase) setCodigoDescuento((actual) => actual || pase);
  const alPasar = (evento: Event) => {
    const codigo = String((evento as CustomEvent<string>).detail || "");
    if (codigo) setCodigoDescuento((actual) => actual || codigo);
  };
  window.addEventListener("kint-pausa-codigo", alPasar);
  return () => window.removeEventListener("kint-pausa-codigo", alPasar);
}, []);

/* Código especial: al escribirlo se consulta (con una pausa) y se aplican sus colores. */
const codigoParaConsultar =
  codigoDescuento
    .split(/[\s,;]+/)
    .find((parte) => parte.length >= 3 && !parte.startsWith("VALE-")) || "";
useEffect(() => {
  let cancelado = false;
  const espera = window.setTimeout(async () => {
    if (!codigoParaConsultar) {
      setCodigoEspecial(null);
      return;
    }
    setConsultandoCodigo(true);
    try {
      const respuesta = await fetch(`/api/pedidos?tipo=codigo_especial&codigo=${encodeURIComponent(codigoParaConsultar)}`);
      const info = (await respuesta.json()) as CodigoEspecialInfo & { ok?: boolean };
      if (cancelado) return;
      const especial = info.ok && info.existe ? info : null;
      setCodigoEspecial(especial);
      // Los fijos se ponen solos; se sacan los que no van (y si va uno solo, queda uno).
      if (especial?.disponible) {
        const igual = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
        const fijos = filamentosConfigurados
          .filter((item) => item.habilitado && (especial.bloqueados || []).some((c) => igual(c, item.nombre)))
          .map((item) => item.nombre);
        setColor((actual) => {
          const permitidos = especial.colores?.length
            ? actual.filter((nombre) => [...especial.colores!, ...fijos].some((c) => igual(c, nombre)))
            : actual;
          const otros = permitidos.filter((nombre) => !fijos.includes(nombre));
          if (especial.unSoloColor) return fijos.length ? fijos.slice(0, 1) : otros.slice(0, 1);
          return [...fijos, ...otros];
        });
        if (especial.boquillaFija) setBoquilla(especial.boquillaFija);
        if (especial.armadoFijo) setArmado(especial.armadoFijo);
        // Sube a los colores para que vea los cambios (lo fijo ya marcado).
        document.getElementById("seccion-colores")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch {
      if (!cancelado) setCodigoEspecial(null);
    } finally {
      if (!cancelado) setConsultandoCodigo(false);
    }
  }, 400);
  return () => {
    cancelado = true;
    window.clearTimeout(espera);
  };
  // filamentosConfigurados solo se lee al llegar la respuesta: no hace falta volver a consultar si cambia.
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [codigoParaConsultar]);

const especialActivo = codigoEspecial?.disponible ? codigoEspecial : null;

/*
 * Los colores fijos del código (ej. el púrpura de un curso) tienen que estar
 * siempre elegidos. Si el código llegó antes que los colores (desde el cartel
 * de pausa), se ponen apenas cargan: no se pueden tocar a mano.
 */
useEffect(() => {
  const bloqueados = especialActivo?.bloqueados || [];
  if (!bloqueados.length) return;
  const igual = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const fijos = filamentosConfigurados
    .filter((item) => item.habilitado && bloqueados.some((c) => igual(c, item.nombre)))
    .map((item) => item.nombre);
  if (!fijos.length || fijos.every((nombre) => color.includes(nombre))) return;
  setColor((actual) => {
    const otros = actual.filter((nombre) => !fijos.includes(nombre));
    return especialActivo?.unSoloColor ? fijos.slice(0, 1) : [...fijos, ...otros];
  });
}, [especialActivo, filamentosConfigurados, color]);

/* Fijo del código especial: viene puesto y no se puede sacar. */
const colorFijo = (nombre: string) =>
  Boolean(especialActivo?.bloqueados?.some((c) => c.toLowerCase() === nombre.toLowerCase()));
const colorPermitido = (nombre: string) => {
  if (colorFijo(nombre)) return true;
  // Un solo color y ya hay uno fijo: no se puede elegir otro.
  if (especialActivo?.unSoloColor && especialActivo.bloqueados?.length) return false;
  return !especialActivo?.colores?.length || especialActivo.colores.some((c) => c.toLowerCase() === nombre.toLowerCase());
};

function tocarColor(nombre: string, habilitado: boolean) {
  if (!habilitado || !colorPermitido(nombre) || colorFijo(nombre)) return;
  setColor((actual) =>
    actual.includes(nombre)
      ? actual.filter((c) => c !== nombre)
      : especialActivo?.unSoloColor
      ? [nombre]
      : [...actual, nombre]
  );
}

/* La grilla de colores (en «Color de impresión» y, con un código especial, al lado del código). */
function grillaColores(compacta: boolean) {
  return (
    <div className={compacta ? "grid grid-cols-4 gap-1.5 sm:grid-cols-6" : "grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-4"}>
      {filamentosConfigurados
        .filter((item) => !compacta || (item.habilitado && colorPermitido(item.nombre)))
        .map((item) => {
          const fijo = colorFijo(item.nombre);
          const bloqueado = !item.habilitado || !colorPermitido(item.nombre);
          return (
            <button
              key={item.nombre}
              type="button"
              disabled={bloqueado}
              aria-pressed={color.includes(item.nombre)}
              title={fijo ? `Va fijo con el código ${especialActivo?.codigo}` : undefined}
              onClick={() => tocarColor(item.nombre, item.habilitado)}
              className={`relative rounded-2xl border transition ${compacta ? "p-1.5" : "p-2 sm:p-3"} ${
                fijo
                  ? "cursor-default border-violet-600 bg-violet-600/10 ring-4 ring-violet-600/40"
                  : bloqueado
                  ? "cursor-not-allowed border-[var(--border-color)] bg-[var(--page-bg)] opacity-[0.72]"
                  : color.includes(item.nombre)
                  ? "border-red-600 ring-2 ring-red-600"
                  : "border-[var(--border-color)] hover:border-red-600"
              }`}
            >
              {fijo && (
                <span className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-black text-white shadow">
                  🔒 Fijo
                </span>
              )}
              <div className={compacta ? "[&_img]:h-12 [&_img]:w-12 [&>div]:h-12 [&>div]:w-12" : ""}>
                <ImagenFilamento nombre={item.nombre} habilitado={item.habilitado} comentario={item.comentario} />
              </div>

              <p className={`mt-1.5 text-center font-semibold ${compacta ? "text-[11px] leading-4" : "text-xs sm:mt-2 sm:text-sm"}`}>
                {item.etiqueta}
              </p>

              {!compacta && fijo && (
                <p className="mt-1 text-center text-[11px] font-bold leading-4 text-violet-700 dark:text-violet-300">
                  No se puede cambiar
                </p>
              )}

              {!compacta && item.habilitado && !colorPermitido(item.nombre) && (
                <p className="mt-2 text-center text-[11px] leading-4 text-[var(--text-muted)] opacity-70">
                  No va con {especialActivo?.codigo}
                </p>
              )}

              {!compacta && !item.habilitado && (
                <p className="mt-2 text-center text-[11px] leading-4 text-[var(--text-muted)] opacity-70">
                  {extrasFilamento(item.comentario).nota || "Color no disponible"}
                </p>
              )}
            </button>
          );
        })}
    </div>
  );
}

/* Texto de los colores del código especial (ej. «🔒 Púrpura va fijo; podés sumar Cristal o Blanco»). */
function textoColoresEspecial(especial: CodigoEspecialInfo) {
  // Con el nombre que ve el cliente (ej. «Purpura» en vez de «Violeta Beto»).
  const visible = (nombre: string) =>
    filamentosConfigurados.find((item) => item.nombre.toLowerCase() === nombre.toLowerCase())?.etiqueta ?? nombre;
  const fijos = (especial.bloqueados || []).map(visible);
  if (especial.unSoloColor && fijos.length) return `La maqueta va en ${fijos[0]}: ya está puesto y no se puede cambiar.`;
  const partes: string[] = [];
  if (fijos.length) partes.push(`🔒 ${fijos.join(", ")} va fijo (ya está puesto y no se puede sacar)`);
  if (especial.unSoloColor) partes.push("la maqueta va en un solo color");
  const otros =
    especial.colores
      ?.filter((c) => !(especial.bloqueados || []).some((f) => f.toLowerCase() === c.toLowerCase()))
      .map(visible) ?? [];
  if (!especial.unSoloColor) {
    partes.push(
      otros.length
        ? `${fijos.length ? "podés sumar" : "podés elegir"}: ${otros.join(", ")}`
        : fijos.length
        ? "podés sumar los colores que quieras"
        : "podés elegir cualquier color"
    );
  } else if (otros.length) {
    partes.push(`a elegir entre: ${otros.join(", ")}`);
  }
  const texto = partes.join("; ");
  return texto.charAt(0).toUpperCase() + texto.slice(1) + ".";
}


/* Celular: obligatorio si la cuenta es nueva o todavía no tiene uno. */
// Solo se saltea si ya sabemos que la cuenta tiene uno guardado.
const necesitaTelefono =
  !(clienteExiste === true && tieneTelefono);

const telefonoCompleto = (() => {
  const digitos = telefono.replace(/\D/g, "");
  return digitos.length >= 8 && digitos.length <= 15;
})();

/*
 * «Antes de enviar»: tocar un pendiente lleva hasta ese campo, lo resalta
 * un momento y deja el cursor ahí (así nadie se pierde la casilla de requisitos).
 */
const BUSCAR_CAMPO: Record<string, string> = {
  "Tu nombre": 'input[placeholder="Tu nombre"]',
  "Celular (WhatsApp)": 'input[type="tel"]',
  "Correo electrónico": 'input[type="email"]',
  "Nombre público": 'input[placeholder="Ej.: Vale Arquitecta"]',
  "Color de impresión": "#seccion-colores",
};
const TEXTO_CAMPO: Record<string, string> = {
  "Escala de la maqueta": "Escala de la maqueta",
  "Armado de piezas": "Armado de piezas",
  Boquilla: "Boquilla",
  "Requisitos del modelo": "Mi modelo cumple los requisitos",
};

function irACampo(nombre: string) {
  let destino: HTMLElement | null = BUSCAR_CAMPO[nombre] ? document.querySelector<HTMLElement>(BUSCAR_CAMPO[nombre]) : null;
  if (!destino && TEXTO_CAMPO[nombre]) {
    const texto = TEXTO_CAMPO[nombre];
    destino =
      [...document.querySelectorAll<HTMLElement>("label, h2, p")].find((el) => (el.textContent || "").trim().startsWith(texto)) || null;
  }
  if (!destino) return;
  // El bloque del campo (la etiqueta sola es muy chica para resaltar).
  const bloque = destino.matches("input, select") ? destino.closest<HTMLElement>("div") || destino : destino.closest<HTMLElement>("label, div") || destino;
  bloque.scrollIntoView({ behavior: "smooth", block: "center" });
  bloque.classList.add("ring-4", "ring-red-600/50", "rounded-xl");
  window.setTimeout(() => bloque.classList.remove("ring-4", "ring-red-600/50"), 1800);
  const campo = destino.matches("input, select") ? destino : bloque.querySelector<HTMLElement>("input, select");
  window.setTimeout(() => campo?.focus({ preventScroll: true }), 450);
}

const camposPendientes = [
  {
    nombre: "Tu nombre",
    completo: Boolean(nombre.trim()),
  },
  ...(necesitaTelefono
    ? [{ nombre: "Celular (WhatsApp)", completo: telefonoCompleto }]
    : []),
  {
  nombre: "Correo electrónico",
  completo:
    Boolean(email.trim()) &&
    clienteExiste !== null &&
    !consultandoCliente,
},
{
  nombre: "Nombre público",
  completo:
    Boolean(alias.trim()) &&
    aliasDisponible === true &&
    !verificandoAlias,
},
...(esLink
  ? [
      { nombre: "Link del modelo", completo: linkValido },
      { nombre: "Tamaño del modelo", completo: tamanoCompleto },
    ]
  : [{ nombre: "Escala de la maqueta", completo: escalaCompleta }]),
  {
    nombre: "Color de impresión",
    completo: color.length > 0,
  },
  ...(esLink ? [] : [{ nombre: "Armado de piezas", completo: armadoCompleto }]),

  {
    nombre: "Boquilla",
    completo: Boolean(boquilla),
  },
  {
    nombre: "Requisitos del modelo",
    completo: esLink || cumpleRequisitos,
  },
  {
    nombre: "Autorización de imágenes",
    completo: aceptaUsoImagenes,
  },
].filter(
  (campo) => !campo.completo
);


const todoListo =
  camposPendientes.length === 0;

/* Precio estimado: se miden los STL apenas se eligen (en el navegador). */
useEffect(() => {
  let cancelado = false;
  const stls = archivos.filter((archivo) => /\.stl$/i.test(archivo.name));
  setMidiendoArchivos(stls.length > 0);
  Promise.all(stls.map((archivo) => archivo.arrayBuffer().then(medirSTL)))
    .then((medidas) => {
      if (!cancelado) setMedidasArchivos(medidas.length ? medidas : null);
    })
    .catch(() => {
      if (!cancelado) setMedidasArchivos(null);
    })
    .finally(() => {
      if (!cancelado) setMidiendoArchivos(false);
    });
  return () => {
    cancelado = true;
  };
}, [archivos]);

/*
 * Archivos del visor 3D («Cotizar este archivo»): llegan por la dirección
 * (?desdeVisor=<id>&escala=100) o, si el visor se abrió desde esta pestaña,
 * por un mensaje. Se suman a los que había (solo reemplazan la versión anterior del mismo archivo) y, si en el
 * visor eligió escala, se pone la misma.
 */
useEffect(() => {
  async function recibir(id: string, escalaVisor: string) {
    try {
      const nuevos = await leerParaVisor(id);
      if (!nuevos.length) return;
      const base = (nombreArchivo: string) => nombreArchivo.replace(/(-preparado)?\.[^.]+$/i, "").toLowerCase();
      setArchivos((actuales) => [
        ...actuales.filter((archivo) => !nuevos.some((nuevo) => base(nuevo.name) === base(archivo.name))),
        ...nuevos,
      ]);
      if (/^\d+(?:[.,]\d+)?$/.test(escalaVisor)) {
        const elegida = `1:${escalaVisor}`;
        if (["1:50", "1:75", "1:100", "1:200", "1:250", "1:500", "1:1000"].includes(elegida)) {
          setEscala(elegida);
          setEscalaPersonalizada("");
        } else {
          setEscala("Otra escala");
          setEscalaPersonalizada(escalaVisor);
        }
      }
      setTraidoDelVisor(true);
      document.getElementById("archivo-3d-input")?.closest("div")?.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch {
      // Si no se pudo leer, el cliente sube el archivo a mano como siempre.
    }
  }
  const parametros = new URLSearchParams(window.location.search);
  const id = parametros.get("desdeVisor");
  if (id) {
    void recibir(id, parametros.get("escala") || "");
    parametros.delete("desdeVisor");
    parametros.delete("escala");
    const resto = parametros.toString();
    window.history.replaceState(null, "", window.location.pathname + (resto ? `?${resto}` : ""));
  }
  const alRecibir = (evento: MessageEvent) => {
    if (evento.origin !== window.location.origin || evento.data?.tipo !== "kint-visor-a-cotizar") return;
    void recibir(String(evento.data.id || ""), String(evento.data.escala || ""));
  };
  window.addEventListener("message", alRecibir);
  return () => window.removeEventListener("message", alRecibir);
}, []);

/* Revisión rápida: se carga el análisis solo si hay STL (no pesa en la página). */
useEffect(() => {
  const stls = archivos.filter((archivo) => /\.stl$/i.test(archivo.name));
  if (!stls.length) {
    setRevision(null);
    return;
  }
  let cancelado = false;
  setRevision("revisando");
  const espera = window.setTimeout(async () => {
    try {
      const { revisarArchivos } = await import("@/lib/revision-rapida");
      const resultado = await revisarArchivos(stls);
      if (!cancelado) setRevision(resultado);
    } catch {
      if (!cancelado) setRevision(null);
    }
  }, 50);
  return () => {
    cancelado = true;
    window.clearTimeout(espera);
  };
}, [archivos]);

/* Embudo anónimo: hasta qué paso llega cada visita (se ve en el panel). */
useEffect(() => {
  if (!cargandoConfiguracion) marcarPaso("entro");
}, [cargandoConfiguracion]);
useEffect(() => {
  if (clienteExiste !== null) marcarPaso("correo");
}, [clienteExiste]);
useEffect(() => {
  if (archivos.length > 0 || archivoPesadoWhatsapp || (esLink && linkValido)) marcarPaso("archivo");
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [archivos.length, archivoPesadoWhatsapp, esLink, linkValido]);
useEffect(() => {
  if (todoListo) marcarPaso("completo");
}, [todoListo]);

  const escalaCalculadora = (() => {
  const valorEscala =
    escala === "Otra escala"
      ? escalaPersonalizada
      : escala;

  const limpio = String(valorEscala || "")
    .trim()
    .replace(",", ".");

  const coincidencia = limpio.match(
    /(?:1\s*:\s*)?(\d+(?:\.\d+)?)/
  );

  if (!coincidencia) {
    return null;
  }

  const numero = Number(coincidencia[1]);

  return Number.isFinite(numero) &&
    numero > 0
    ? numero
    : null;
})();

const boquillaCalculadora =
  boquilla.includes("0.2")
    ? 0.2
    : boquilla.includes("0.4")
    ? 0.4
    : null;

const valorMedidaCalculadora = Number(
  medidaCalculadora
    .replace(",", ".")
    .trim()
);

const factorUnidadCalculadora =
  unidadCalculadora === "m"
    ? 1000
    : unidadCalculadora === "cm"
    ? 10
    : 1;

const medidaRealMm =
  Number.isFinite(valorMedidaCalculadora) &&
  valorMedidaCalculadora > 0
    ? valorMedidaCalculadora *
      factorUnidadCalculadora
    : null;

const medidaImpresaMm =
  medidaRealMm !== null &&
  escalaCalculadora
    ? medidaRealMm / escalaCalculadora
    : null;

const minimoRealMm =
  escalaCalculadora &&
  boquillaCalculadora
    ? escalaCalculadora *
      boquillaCalculadora
    : null;

const minimoRealEnUnidad =
  minimoRealMm !== null
    ? minimoRealMm /
      factorUnidadCalculadora
    : null;

    const minimoRealCm =
  minimoRealMm !== null
    ? minimoRealMm / 10
    : null;

const margenImpresion =
  medidaImpresaMm !== null &&
  boquillaCalculadora
    ? medidaImpresaMm -
      boquillaCalculadora
    : null;

const estadoCalculadora =
  medidaImpresaMm === null ||
  boquillaCalculadora === null
    ? null
    : medidaImpresaMm <
      boquillaCalculadora
    ? "no"
    : medidaImpresaMm <
      boquillaCalculadora * 1.25
    ? "justo"
    : "si";

  /* Abre el visor 3D con los STL elegidos (pasan por el navegador, sin subirse). */
  async function revisarEnVisor() {
    // La pestaña se abre ya (si no, el navegador la bloquea) y después se le da la dirección.
    const ventana = window.open("", "_blank");
    try {
      const id = await guardarParaVisor(archivos.filter((archivo) => /.stl$/i.test(archivo.name)));
      const direccion = `/preparador-3d?archivos=${id}`;
      if (ventana) ventana.location.href = direccion;
      else window.open(direccion, "_blank");
    } catch {
      ventana?.close();
      alert("No pudimos abrir el visor. Probá de nuevo.");
    }
  }

  async function enviarPedido() {

if (cargandoConfiguracion) {
  alert(
    "Esperá un momento mientras cargamos la configuración."
  );
  return;
}

if (errorConfiguracion) {
  alert(
    "No pudimos verificar si estamos aceptando pedidos. Recargá la página."
  );
  return;
}

if (pedidosDeshabilitados) {
  alert(
    configuracion.aceptar_pedidos?.comentario ||
      "En este momento no estamos aceptando nuevos pedidos."
  );
  return;
}

if (!esLink && !cumpleRequisitos) {
  alert("Marcá que tu modelo cumple los requisitos.");
  return;
}

if (esLink && !linkValido) {
  alert("Pegá el link completo del modelo (empieza con https://).");
  return;
}

if (esLink && !tamanoCompleto) {
  alert("Decinos de qué tamaño lo querés: los centímetros y de dónde a dónde se miden (o elegí el tamaño original).");
  return;
}


  if (!email.trim()) {
  alert(
    "Por favor, ingresá un correo electrónico."
  );
  return;
}

const emailValido =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    email.trim()
  );

if (!emailValido) {
  alert(
    "Ingresá un correo electrónico válido."
  );
  return;
}

if (
  consultandoCliente ||
  clienteExiste === null
) {
  alert(
    "Esperá un momento mientras verificamos tu correo."
  );
  return;
}

if (!nombre.trim()) {
  alert(
    "Por favor, escribí tu nombre o apodo."
  );
  return;
}

const estadoClienteNormalizado =
  estadoCliente
    .trim()
    .toLowerCase();

if (
  estadoClienteNormalizado ===
    "bloqueado" ||
  estadoClienteNormalizado ===
    "bloqueada"
) {
  alert(
    "Este correo se encuentra bloqueado. Contactá a Kint 3D."
  );
  return;
}

if (!alias.trim()) {
  alert(
    "Elegí tu nombre público."
  );
  return;
}

if (
  aliasDisponible !== true
) {
  alert(
    "El alias todavía no está disponible o no pudo verificarse."
  );
  return;
}
  if (!aceptaUsoImagenes) {
  alert(
    "Para enviar la cotización tenés que autorizar el uso de imágenes del proyecto."
  );
  return;
}

const coloresNoDisponibles = color.filter(
  (nombreSeleccionado) => {
    const item = filamentosConfigurados.find(
      (filamento) =>
        filamento.nombre === nombreSeleccionado
    );

    return !item?.habilitado;
  }
);

if (coloresNoDisponibles.length > 0) {
  alert(
    `Estos colores ya no están disponibles: ${coloresNoDisponibles.join(
      ", "
    )}. Seleccioná otra opción.`
  );
  return;
}

  const armadoValido =
  !armadoHabilitado || Boolean(armado);

const alisadoValido =
  !alisadoHabilitado || Boolean(alisado);

if (
  !escalaCompleta ||
  color.length === 0 ||
  !armadoValido ||
  !alisadoValido ||
  !boquilla
) {
  alert(
    "Por favor completá todas las opciones que dicen 'Seleccionar...'."
  );
  return;
}

  setEnviando(true);

  try {
    const escalaFinal =
  esLink
    ? "No es necesario"
    : escala === "Otra escala"
    ? `1:${escalaPersonalizada}`
    : escala;

    const archivosOriginales = [];

// Se manda siempre el archivo del cliente tal como lo subió (nunca una copia modificada).
const aEnviar = archivos;

if (aEnviar.length > 0) {
  const firmaResponse = await fetch("/api/archivos-firma", {
    method: "POST",
    body: JSON.stringify({
      pedido: "cotizacion-temp",
      archivos: aEnviar.map((archivo) => ({
        nombre: archivo.name,
        size: archivo.size,
      })),
    }),
  });

  const firmaData = await firmaResponse.json();

  if (!firmaData.ok) {
    throw new Error(firmaData.error || "No se pudo preparar el archivo.");
  }

  for (let i = 0; i < aEnviar.length; i++) {
    const archivo = aEnviar[i];
    const firmado = firmaData.archivos[i];

    // Reintenta si el servidor de archivos tiene un corte corto.
    let uploadError: { message: string } | null = null;
    for (let intento = 0; intento < 3; intento++) {
      if (intento) await new Promise((listo) => setTimeout(listo, 2000 * intento));
      const resultado = await supabase.storage
        .from("kint-archivos")
        .uploadToSignedUrl(firmado.ruta, firmado.token, archivo);
      uploadError = resultado.error;
      if (!uploadError) break;
    }

    if (uploadError) {
      throw new Error(
        `No se pudo subir ${archivo.name}: ${uploadError.message}`
      );
    }

    archivosOriginales.push({
      nombreArchivo: firmado.nombreArchivo,
      link: firmado.link,
      idDrive: firmado.ruta,
    });
  }
}

    const response = await fetch("/api/pedidos", {
      method: "POST",
      body: JSON.stringify({
  nombre,
  email,
  alias,
  telefono,

  repetirPedidoOrigen:
    pedidoRepetidoOrigen,

  repetirCodigoOrigen:
    codigoRepetidoOrigen,

        fechaEntrega,
        fechasEntrega: diasEntrega,
        escala: escalaFinal,
        color: color.join(", "),
        // Para el correo: el nombre que ve el cliente (no el interno).
        colorVisible: color
          .map((nombre) => filamentosConfigurados.find((item) => item.nombre === nombre)?.etiqueta || nombre)
          .join(", "),
        armado: !esLink && armadoHabilitado
  ? armado
  : "No requiero este servicio",

alisado: alisadoHabilitado
  ? alisado
  : "No requiero este servicio",
        boquilla,
        // Modelo de internet: el link y el tamaño van arriba de los comentarios.
        comentarios: esLink ? [textoModelo, comentarios.trim()].filter(Boolean).join("\n\n") : comentarios,
        linkModelo: esLink ? linkModelo.trim() : "",
        codigoDescuento,
        extras,
        pedidoPrioritario,
archivosOriginales,
archivoPesadoWhatsapp,
usoImagenesAutorizado: aceptaUsoImagenes,
// Lo que vio el cliente como precio estimado (solo para el correo al dueño).
precioEstimado: precioEstimadoActivo ? rangoEstimado : "",
      }),
      headers: {
        "Content-Type": "application/json",
      },
    });

    const text = await response.text();

    let data;

    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(text || "El servidor no devolvió una respuesta válida.");
    }

    if (!response.ok) {
      throw new Error(data.error || "Error al enviar el pedido");
    }

    // La próxima vez el correo aparece solo en este dispositivo.
    recordarCorreo(email);

    setNombre("");
setEmail("");
setAlias("");
setClienteExiste(null);
setEstadoCliente("");
setAliasDisponible(null);
setMensajeAlias("");
setPuntosDisponibles(0);
setTelefono("");
    setFechaEntrega("");
    setDiasEntrega([]);
    {
      // De vuelta a lo que viene elegido (Configuración › Cotizar).
      const inicial = predeterminados();
      setEscala(inicial.escala);
      setEscalaPersonalizada("");
      setColor(inicial.color);
      setArmado(inicial.armado);
      setAlisado("No requiero este servicio");
      setBoquilla(inicial.boquilla);
    }
setComentarios("");
setCodigoDescuento("");
setExtras([]);
setBeneficiosDisponibles([]);
setPedidoPrioritario(false);

setPedidoRepetidoOrigen("");
setCodigoRepetidoOrigen("");
setArchivosRepetidos([]);
setErrorRepeticion("");

    setArchivos([]);
    setArchivoPesadoWhatsapp(false);
    setCumpleRequisitos(false);
    setAceptaUsoImagenes(true);

    setNumeroPedido(data.pedido || "");
    setPremioReclamado(data.premioReclamado || "");
    setExtrasEnviados(Array.isArray(data.extras) ? data.extras : []);
    marcarPaso("envio");
    setEnviado(true);
  } catch (error) {
    console.error(error);
    alert(
      error instanceof Error
        ? error.message
        : "Hubo un error al enviar el pedido."
    );
  }

  setEnviando(false);
}

if (cargandoConfiguracion) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--page-bg)] px-6 text-[var(--text-main)]">
      <p className="text-lg font-semibold">
        Cargando...
      </p>
    </main>
  );
}

if (errorConfiguracion) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--page-bg)] px-6 text-[var(--text-main)]">
      <div className="max-w-xl rounded-3xl border border-red-600 bg-red-600/10 p-8 text-center">
        <h1 className="mb-3 text-2xl font-bold text-red-600">
          No pudimos cargar la página
        </h1>

        <p className="text-[var(--text-muted)]">
          Recargá la página dentro de unos momentos.
        </p>
      </div>
    </main>
  );
}

if (pedidosDeshabilitados) {
  return (
    <main className="min-h-screen bg-[var(--page-bg)] px-6 py-20 text-[var(--text-main)]">
      <div className="fixed left-8 top-8">
        <Link href="/">
          <button className="flex items-center gap-1 text-2xl font-bold transition hover:opacity-70">
            <span className="relative -top-1 text-6xl leading-none">
              ‹
            </span>

            <span>Inicio</span>
          </button>
        </Link>
      </div>

      <section className="mx-auto flex min-h-[75vh] max-w-3xl items-center justify-center">
        <div className="w-full rounded-3xl border border-red-600 bg-[var(--card-bg)] p-10 text-center shadow-xl">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-600/10 text-3xl">
            !
          </div>

          <h1 className="mb-4 text-3xl font-bold text-red-600">
  {tituloPedidosDeshabilitados}
</h1>

          {detallePedidosDeshabilitados && (
  <p className="whitespace-pre-wrap text-lg leading-8 text-[var(--text-muted)]">
    {detallePedidosDeshabilitados}
  </p>
)}

          <Link href="/">
            <button className="mt-8 rounded-2xl bg-red-600 px-8 py-4 font-bold text-white transition hover:bg-black">
              Volver al inicio
            </button>
          </Link>
        </div>
      </section>
    </main>
  );
}

if (enviado) {
  return (
    <main className="min-h-screen bg-[var(--page-bg)] px-6 py-20 text-[var(--text-main)] transition">

      <section className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-[var(--border-color)] text-4xl font-bold">
          ✓
        </div>

        <h1 className="mb-4 text-4xl font-bold text-[var(--text-main)]">
          Tu pedido fue enviado
        </h1>
        <div className="mb-6">
  <p className="text-sm uppercase tracking-widest text-[var(--text-muted)]">
    Número de pedido
  </p>

  <p className="mt-2 text-3xl font-bold text-[var(--text-main)]">
    {numeroPedido}
  </p>
</div>

        {extrasEnviados.length > 0 && (
          <p className="mb-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-3 text-base font-bold text-[var(--text-main)]">
            🛍️ Sumaste a tu pedido: {extrasEnviados.join(", ")}. Se cobran junto con la maqueta.
          </p>
        )}

        {premioReclamado && (
          <p className="mb-6 rounded-2xl border border-amber-400/50 bg-amber-400/10 px-5 py-3 text-base font-bold text-[var(--text-main)]">
            🎁 Premio reclamado: {premioReclamado}. Va con este pedido.
          </p>
        )}

        <p className="mb-5 max-w-xl text-lg text-[var(--text-muted)]">
          Recibimos tu solicitud correctamente. Pronto recibirás
          actualizaciones sobre el estado de tu pedido.
        </p>

        {/* Muchos correos caen en spam: que lo sepa desde ya. */}
        <p className="mb-8 max-w-xl rounded-2xl border border-amber-500/40 bg-amber-500/10 px-5 py-3 text-sm leading-6 text-[var(--text-main)]">
          📩 Te mandamos un correo de confirmación. <strong>Si no lo ves, revisá Spam o Promociones</strong> y
          marcalo como «No es spam»: así te llegan bien el presupuesto y los avisos.
        </p>

        <Link href="/">
          <button className="rounded-2xl bg-black px-8 py-4 text-lg font-semibold text-white transition hover:opacity-90">
            Volver al inicio
          </button>
        </Link>
      </section>
    </main>
  );
}

return (
    <main className="relative min-h-screen px-4 pb-20 pt-6 text-[var(--text-main)] transition sm:px-6">


      {/* Banner: el fondo animado del tema, que se funde hacia abajo. */}
      <section className="relative isolate -mx-4 -mt-[8.5rem] mb-[-7rem] overflow-hidden px-4 pb-40 pt-60 sm:-mx-6 sm:-mt-[9.5rem] sm:px-6 sm:pt-64">
        <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]">
          <FondoKintAnimado />
        </div>
        <div className="relative z-10 mx-auto max-w-4xl">
          <p className="text-[11px] font-black uppercase tracking-[0.32em] text-[var(--blue-main)] dark:text-sky-300">
            Cotizá tu maqueta
          </p>
          <h1 className="mt-2 bg-[linear-gradient(90deg,var(--text-main),#60a5fa_60%,#f87171)] bg-clip-text text-4xl font-black leading-tight text-transparent sm:text-6xl">
            Configurar impresión 3D
          </h1>
          <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-black uppercase tracking-[0.14em]">
            {["Subís tu archivo", "Elegís escala y colores", "Te mandamos el presupuesto"].map((paso, indice) => (
              <span
                key={paso}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[color-mix(in_srgb,var(--kint-panel)_60%,transparent)] px-3 py-1.5 text-[var(--text-main)] backdrop-blur"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] text-white">
                  {indice + 1}
                </span>
                {paso}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="cotizar-form relative z-10 mx-auto max-w-4xl rounded-[2rem] border border-[var(--kint-panel-border)] bg-[color-mix(in_srgb,var(--kint-panel)_82%,transparent)] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.30)] backdrop-blur-xl sm:p-10">

        {promocion?.activa && (
  <div className="mb-10 drop-shadow-[0_8px_10px_rgba(0,0,0,0.30)]">
    <p className="text-[11px] font-black uppercase tracking-[0.28em] text-red-600">
      Promoción activa
    </p>

    <p className="mt-1 text-5xl font-black leading-none text-red-600 sm:text-6xl">
      {promocion.descuento}% OFF
    </p>

    {promocion.mensaje && (
      <p className="mt-3 text-sm font-semibold text-[var(--text-main)]">
        {promocion.mensaje}
      </p>
    )}
  </div>
)}

{cargandoRepeticion && (
  <div className="mb-8 rounded-2xl border border-[var(--border-color)] bg-[var(--page-bg)] p-5">
    <p className="font-bold text-[var(--text-main)]">
      Cargando pedido anterior...
    </p>
  </div>
)}

{errorRepeticion && (
  <div className="mb-8 rounded-2xl border border-red-600 bg-red-600/10 p-5">
    <p className="font-bold text-red-600">
      {errorRepeticion}
    </p>
  </div>
)}

{pedidoRepetidoOrigen && (
  <div className="mb-8 rounded-2xl border border-[#87A4B5]/50 bg-[#B9D3E2]/10 p-5">
    <p className="text-xs font-black uppercase tracking-[0.16em] text-[#4C6C81] dark:text-[#87A4B5]">
      Volver a pedir
    </p>

    <p className="mt-2 font-black text-[var(--text-main)]">
      Pedido {pedidoRepetidoOrigen}
    </p>

    <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
      Cargamos la configuración de tu pedido anterior.
      Revisala antes de enviar la nueva cotización.
    </p>

    {archivosRepetidos.length > 0 && (
      <div className="mt-4">
        <p className="text-xs font-bold text-[var(--text-main)]">
          Archivos que se reutilizarán:
        </p>

        {archivosRepetidos.map(
          (archivo, index) => (
            <p
              key={index}
              className="mt-1 text-xs text-[var(--text-muted)]"
            >
              • {archivo.nombre}
            </p>
          )
        )}
      </div>
    )}
  </div>
)}


{/* Ejemplos reales arriba de todo: la gente copia lo que ve que funciona. */}
{!esLink && <EjemplosBienArmados conArmado={/^s[ií]/i.test(armado)} />}

<h2 className="mb-5 flex items-center gap-3 text-xl font-black text-[var(--text-main)]">
  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm text-white">1</span>
  {esLink ? "Tu modelo de internet" : "Tu archivo"}
</h2>

{/* Archivo propio (maquetas) o link a un modelo de internet (figuras, repuestos…) */}
<div role="tablist" aria-label="Qué querés imprimir" className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-1.5">
  {([
    { valor: "archivo", titulo: "Archivo", detalle: "Tu STL o SKP (maquetas)" },
    { valor: "link", titulo: "Link", detalle: "Un modelo de internet" },
  ] as const).map((opcion) => {
    const activa = origen === opcion.valor;
    return (
      <button
        key={opcion.valor}
        type="button"
        role="tab"
        aria-selected={activa}
        onClick={() => setOrigen(opcion.valor)}
        className={`rounded-xl px-3 py-3 text-left transition ${
          activa ? "bg-red-600 text-white shadow-sm" : "text-[var(--text-main)] hover:bg-[var(--border-color)]/40"
        }`}
      >
        <span className="block text-sm font-black">{opcion.titulo}</span>
        <span className={`block text-xs ${activa ? "text-white/85" : "text-[var(--text-muted)]"}`}>{opcion.detalle}</span>
      </button>
    );
  })}
</div>

{esLink && (
  <div className="mb-6 space-y-6">
    <p className="text-sm leading-6 text-[var(--text-muted)]">
      Figuras, repuestos, regalos o cualquier modelo que encontraste en internet: pegá el link y decinos de qué tamaño lo querés.
    </p>

    <label className="block">
      <span className="mb-1 block font-semibold text-[var(--text-main)]">
        Link del modelo <span className="text-red-600">*</span>
      </span>
      <span className="mb-2 block text-xs text-[var(--text-muted)]">De Printables, MakerWorld, Thingiverse, Cults3D o de donde sea.</span>
      <input
        type="url"
        inputMode="url"
        value={linkModelo}
        onChange={(e) => setLinkModelo(e.target.value.slice(0, 500))}
        placeholder="https://www.printables.com/model/…"
        className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 text-[var(--text-main)] outline-none transition placeholder:text-[var(--text-muted)] placeholder:opacity-60 focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark]"
      />
      {linkModelo.trim() && !linkValido && (
        <span className="mt-1.5 block text-xs font-semibold text-red-600">Pegá el link completo (empieza con https://).</span>
      )}
    </label>

    <div>
      <p className="mb-1 font-semibold text-[var(--text-main)]">
        ¿De qué tamaño lo querés? <span className="text-red-600">*</span>
      </p>
      <p className="mb-3 text-xs text-[var(--text-muted)]">Así lo imprimimos a la medida que necesitás.</p>
      <div className="mb-3 grid grid-cols-2 gap-2">
        {([
          { valor: "medida", titulo: "Una medida que elijo" },
          { valor: "original", titulo: "El tamaño original" },
        ] as const).map((opcion) => (
          <button
            key={opcion.valor}
            type="button"
            aria-pressed={tamanoModo === opcion.valor}
            onClick={() => setTamanoModo(opcion.valor)}
            className={`rounded-xl border px-3 py-3 text-sm font-bold transition ${
              tamanoModo === opcion.valor
                ? "border-red-600 bg-red-600/10 text-[var(--text-main)]"
                : "border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
            }`}
          >
            {opcion.titulo}
          </button>
        ))}
      </div>

      {tamanoModo === "medida" && (
        <div className="space-y-3 rounded-2xl border border-[var(--border-color)] p-4">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[var(--text-main)]">Medida</span>
            <span className="flex items-center gap-2">
              <input
                type="number"
                min="0.5"
                step="0.5"
                inputMode="decimal"
                value={tamanoCm}
                onChange={(e) => setTamanoCm(e.target.value.slice(0, 6))}
                placeholder="15"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 text-[var(--text-main)] outline-none transition placeholder:text-[var(--text-muted)] placeholder:opacity-60 focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark] max-w-[8rem]"
              />
              <span className="text-sm font-semibold text-[var(--text-muted)]">cm</span>
            </span>
          </label>
          <div>
            <span className="mb-1 block text-sm font-semibold text-[var(--text-main)]">Medido de dónde a dónde</span>
            <div className="grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-2 sm:grid-cols-[auto_1fr_auto_1fr]">
              <span className="text-sm text-[var(--text-muted)]">De</span>
              <input
                value={tamanoDesde}
                onChange={(e) => setTamanoDesde(e.target.value.slice(0, 60))}
                placeholder="la base"
                aria-label="Desde dónde se mide"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 text-[var(--text-main)] outline-none transition placeholder:text-[var(--text-muted)] placeholder:opacity-60 focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark]"
              />
              <span className="text-sm text-[var(--text-muted)]">a</span>
              <input
                value={tamanoHasta}
                onChange={(e) => setTamanoHasta(e.target.value.slice(0, 60))}
                placeholder="la punta de la cabeza"
                aria-label="Hasta dónde se mide"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 text-[var(--text-main)] outline-none transition placeholder:text-[var(--text-muted)] placeholder:opacity-60 focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark]"
              />
            </div>
            <p className="mt-2 text-xs text-[var(--text-muted)]">Ej.: 15 cm, de la base a la punta de la cabeza. Así sabemos qué parte mide eso.</p>
          </div>
        </div>
      )}
    </div>
  </div>
)}

{!esLink && (
        <div className="mb-6">
          <p className="mb-2 text-sm text-[var(--text-muted)]">
            STL o SKP, hasta 50 MB. ¿Son varios? Subilos todos acá: van en este mismo pedido.
          </p>
          <p className="-mt-2 mb-3 text-xs text-[var(--text-muted)]">
            ¿Ya hiciste el pedido y querés mandar otro archivo o reemplazarlo?{" "}
            <Link href="/seguimiento" className="font-semibold text-[var(--text-main)] underline underline-offset-4">
              Hacelo desde Consultar pedido
            </Link>
            .
          </p>

          <label className="mb-3 flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border-color)] p-4 text-sm font-semibold text-[var(--text-main)]">
            <input
              type="checkbox"
              checked={cumpleRequisitos}
              onChange={(e) => setCumpleRequisitos(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 accent-red-600"
            />
            <span>
              Mi modelo cumple los requisitos de la{" "}
              <Link href="/tutorial" target="_blank" className="underline underline-offset-4">
                guía
              </Link>{" "}
              <span className="text-red-600">*</span>
            </span>
          </label>

          <div
  role="button"
  tabIndex={0}
  onClick={() => !archivoPesadoWhatsapp && document.getElementById("archivo-3d-input")?.click()}
  onKeyDown={(e) => {
    if ((e.key === "Enter" || e.key === " ") && !archivoPesadoWhatsapp) document.getElementById("archivo-3d-input")?.click();
  }}
  onDragOver={(e) => {
    e.preventDefault();
    if (!archivoPesadoWhatsapp) setArrastrando(true);
  }}
  onDragLeave={() => setArrastrando(false)}
  onDrop={(e) => {
    e.preventDefault();
    setArrastrando(false);
    if (!archivoPesadoWhatsapp) sumarArchivos(e.dataTransfer.files);
  }}
  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed text-center transition hover:border-red-600 ${
    archivos.length ? "p-5" : "p-8"
  } ${arrastrando ? "border-red-600 bg-red-600/5" : "border-[var(--border-color)]"}`}
>
  <span className="mb-2 text-3xl">{archivos.length ? "➕" : "📁"}</span>

  <span className="font-semibold text-[var(--text-main)]">
    {archivos.length ? "¿Te faltó algo? Agregá otro archivo" : "Arrastrá acá tu archivo STL o SKP"}
  </span>

  <span className="mt-2 text-sm text-[var(--text-muted)]">
    {archivos.length ? "Se suma a los que ya elegiste" : "o hacé clic para elegirlo"}
  </span>
</div>

<input
  id="archivo-3d-input"
  type="file"
  multiple
  accept=".stl,.skp,.obj,.3mf"
  disabled={archivoPesadoWhatsapp}
  onChange={(e) => {
    if (e.target.files) sumarArchivos(e.target.files);
    e.target.value = "";
  }}
  className="hidden"
/>

{archivos.length > 0 && (
  <div className="mt-3 rounded-xl border border-[var(--border-color)] p-4">
    <p className="mb-2 font-semibold">
      {archivos.length === 1 ? "Vas a mandar este archivo:" : `Vas a mandar ${archivos.length} archivos juntos en el mismo pedido:`}
    </p>
    {traidoDelVisor && (
      <p className="mb-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
        ✓ Lo trajimos del visor 3D, listo para enviar.
      </p>
    )}

    {archivos.map((archivo, index) => (
      <p key={`${archivo.name}-${index}`} className="flex items-center gap-2 py-0.5 text-sm text-[var(--text-muted)]">
        <span className="min-w-0 flex-1 truncate">• {archivo.name}</span>
        <span className="shrink-0 text-xs">{(archivo.size / 1024 / 1024).toFixed(1)} MB</span>
        <button
          type="button"
          onClick={() => setArchivos((actuales) => actuales.filter((_, i) => i !== index))}
          aria-label={`Quitar ${archivo.name}`}
          title="Quitar"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-base transition hover:bg-red-600/10 hover:text-red-600"
        >
          ×
        </button>
      </p>
    ))}
  </div>
)}

{/* Filtro antes de enviar: el visor 3D muestra errores y consejos (se abre en otra pestaña). */}
{archivos.some((archivo) => /.stl$/i.test(archivo.name)) && (
  <div className="mt-3 rounded-xl border border-sky-500/40 bg-sky-500/10 p-4">
    {revision === "revisando" ? (
      <p className="mb-3 animate-pulse text-sm font-semibold text-[var(--text-muted)]">Revisando tu archivo…</p>
    ) : revision ? (
      (() => {
        const { arreglos } = revision;
        const arreglado = [
          arreglos.agujeros > 0 && `tapamos ${arreglos.agujeros} ${arreglos.agujeros === 1 ? "agujero" : "agujeros"}`,
          arreglos.laminas > 0 &&
            `le dimos espesor a ${arreglos.laminas} ${arreglos.laminas === 1 ? "cara suelta" : "caras sueltas"} (paredes o techos de una sola cara)`,
          arreglos.costuras > 0 && "cosimos uniones entre caras",
          arreglos.carasDadasVuelta > 0 && "dimos vuelta las caras al revés",
        ].filter(Boolean) as string[];
        const avisos = [
          !revision.reparados.length && revision.agujeros > 0 &&
            `${revision.agujeros} ${revision.agujeros === 1 ? "agujero" : "agujeros"} (caras que faltan)`,
          !revision.reparados.length && revision.carasAlReves && "caras dadas vuelta",
          revision.paradas > 0 &&
            `${revision.paradas} ${revision.paradas === 1 ? "pieza parada" : "piezas paradas"}: conviene acostarlas`,
          revision.partes > 0 && `conviene cortarlo en ${revision.partes} partes para no usar soportes`,
        ].filter(Boolean) as string[];
        return (
          <>
            {revision.reparados.length > 0 && (
              <div className="mb-3 rounded-lg bg-emerald-500/10 p-3 text-sm">
                <p className="font-bold text-emerald-700 dark:text-emerald-400">✓ Tu archivo tenía errores y lo arreglamos solo</p>
                {arreglado.length > 0 && (
                  <p className="mt-1 text-[13px] text-[var(--text-main)]">
                    {arreglado.join(", ").replace(/^./, (letra) => letra.toUpperCase())}.
                  </p>
                )}
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {enviarOriginal
                    ? "Vas a enviar solo tu archivo original, sin arreglar."
                    : "Vamos a enviar tu archivo y también la copia arreglada. No tenés que hacer nada."}
                </p>
                <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-[var(--text-muted)]">
                  <input type="checkbox" checked={enviarOriginal} onChange={(e) => setEnviarOriginal(e.target.checked)} />
                  Enviar solo mi archivo original (sin la copia arreglada)
                </label>
              </div>
            )}
            {avisos.length ? (
              <div className="mb-3 text-sm">
                <p className="font-bold text-amber-700 dark:text-amber-400">
                  {revision.reparados.length ? "Consejos para imprimirlo mejor" : "⚠ Revisión rápida: encontramos cosas para mejorar"}
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] text-[var(--text-main)]">
                  {avisos.map((aviso) => (
                    <li key={aviso}>{aviso}</li>
                  ))}
                </ul>
                <p className="mt-1 text-xs text-[var(--text-muted)]">Tocá el botón para verlo en 3D. Igual podés enviarlo así.</p>
              </div>
            ) : (
              !revision.reparados.length && (
                <p className="mb-3 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                  ✓ Revisión rápida: no encontramos problemas en tu archivo.
                </p>
              )
            )}
          </>
        );
      })()
    ) : null}
    <button
      type="button"
      onClick={() => void revisarEnVisor()}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-sky-700"
    >
      🔍 Revisá tu archivo antes de enviarlo
    </button>
    <p className="mt-2 text-xs leading-5 text-[var(--text-muted)]">
      Te mostramos en 3D si tiene errores y cómo imprimirlo mejor (más rápido y más barato). Se abre en otra pestaña:
      no perdés lo que completaste.
    </p>
  </div>
)}

          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border-color)] p-4 text-sm text-[var(--text-main)]">
  <input
    type="checkbox"
    checked={archivoPesadoWhatsapp}
    onChange={(e) => {
      setArchivoPesadoWhatsapp(e.target.checked);
      if (e.target.checked) {
        setArchivos([]);
      }
    }}
    className="mt-1"
  />

  <span>
    Mi archivo supera los 50 MB. Enviaré el archivo por WhatsApp luego de completar la solicitud.
  </span>
</label>


        </div>
)}

<h2 className="mb-5 flex items-center gap-3 text-xl font-black text-[var(--text-main)] mt-10 border-t border-[var(--border-color)] pt-8">
  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm text-white">2</span>
  Cómo lo querés
</h2>
{!esLink && (
        <div className="mb-6">
          <label className="mb-2 block font-semibold text-[var(--text-main)]">
            Escala de la maqueta <span className="text-red-600">*</span>
          </label>
          <p className="mb-3 text-sm text-[var(--text-muted)]">
            Ej: 1:100. Si no está la tuya, elegí «Otra escala».
          </p>
         <select
  value={escala}
  onChange={(e) => setEscala(e.target.value)}
  className={`w-full rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark] ${
    escala === "" ? "text-red-600" : "text-[var(--text-main)]"
  }`}
>
   <option value="">
    Seleccionar escala
  </option>
  <option>1:50</option>
  <option>1:75</option>
  <option>1:100</option>
  <option>1:200</option>
  <option>1:250</option>
  <option>1:500</option>
  <option>1:1000</option>
  <option>Ya está a escala</option>
  <option>No es necesario</option>
  <option>Otra escala</option>
</select>

          {escala === "Otra escala" && (
  <div className="mt-3 flex items-center gap-3">
    <span className="text-lg font-semibold text-[var(--text-main)]">
      1 :
    </span>

    <input
      type="number"
      min="1"
      value={escalaPersonalizada}
      onChange={(e) =>
        setEscalaPersonalizada(e.target.value)
      }
      className="w-32 rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 text-[var(--text-main)] shadow-inner outline-none transition placeholder:text-[var(--text-muted)] placeholder:opacity-60 focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark]"
      placeholder="125"
    />
  </div>
)}

{/* Precio estimado (se apaga en Configuración › Precio estimado). */}
{precioEstimadoActivo && (
  <details className="group mt-3">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl border border-sky-400/40 px-4 py-3 text-sm font-bold text-sky-700 transition hover:bg-sky-500/10 dark:text-sky-300">
      Ver precio aproximado
      <span className="text-xl font-light transition group-open:rotate-45">+</span>
    </summary>
    <TarjetaPrecioEstimado
      medidas={medidasArchivos}
      midiendo={midiendoArchivos}
      // "No es necesario" = pieza que no es maqueta: se toma tal cual (1:1).
      escala={escala === "No es necesario" || escala === "Ya está a escala" ? 1 : escalaCalculadora || 0}
      recargoUrgente={pedidoUrgenteDisponible ? pedidoUrgenteValor : 0}
      onRango={setRangoEstimado}
    />
  </details>
)}
        </div>
)}

        <div className="mb-6">
          <label className="mb-2 block font-semibold text-[var(--text-main)]">
            Fecha de entrega <span className="text-sm font-normal text-[var(--text-muted)]">(opcional)</span>
          </label>
          <p className="mb-3 text-sm text-[var(--text-muted)]">
            Para cuándo la necesitás. Si no tenés fecha, dejalo vacío.
          </p>
          {/* Hasta cuándo está ocupada la impresora (cola del panel, sin nombres). */}
          <AgendaImpresora />
          {/* La agenda completa (FADU, cuándo respondo, impresora) en una ventana. */}
          <VerAgenda />
          {/* Días sin entrega en rojo; findes y feriados en gris (components/CalendarioEntrega). */}
          <div className="rounded-2xl bg-[var(--kint-panel)]">
            <CalendarioEntrega
              costoEnvio={Math.max(0, Number(configuracion.envio_sin_facultad?.valor) || 0)}
              valor={fechaEntrega}
              onCambiar={setFechaEntrega}
              dias={diasEntrega}
              onCambiarDias={setDiasEntrega}
            />
          </div>
        </div>

{/* Un solo color disponible: va elegido solo y no se muestra. */}
{!colorUnico && (
        <div id="seccion-colores" className="mb-6 scroll-mt-24">
  <label className="mb-2 block font-semibold text-[var(--text-main)]">
    Color de impresión <span className="text-red-600">*</span>
  </label>

  <p className="mb-3 text-sm text-[var(--text-muted)]">
    {especialActivo?.unSoloColor ? "Elegí un color." : "Podés elegir uno o varios colores."}
  </p>

  {especialActivo && (
    <p className="mb-4 rounded-xl border border-violet-600/40 bg-violet-600/10 px-4 py-3 text-sm text-[var(--text-main)]">
      🎟️ Con el código <strong>{especialActivo.codigo}</strong>: {textoColoresEspecial(especialActivo)}
    </p>
  )}

{grillaColores(false)}

</div>
)}

{/* Sin servicio de armado: no se muestra (se manda "No requiero"). */}
{armadoHabilitado && !esLink && (
<div className="mb-6">
  <label className="mb-2 block font-semibold text-[var(--text-main)]">
    Armado de piezas <span className="text-red-600">*</span>
  </label>

  <p className="mb-3 text-sm text-[var(--text-muted)]">
    Incluye el pegado de piezas.
    Nos encargamos de entregar el producto completamente terminado
    y ensamblado.
  </p>

  <ul className="mb-3 space-y-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-5 text-[var(--text-main)]">
    <li>
      <strong>💲 Tiene un costo extra</strong> que se suma al presupuesto.
    </li>
    {/* Solo si pide el armado: sin armado, el modelo entero no hace falta y confunde. */}
    {/^s[ií]/i.test(armado) && (
      <li>
        <strong>📁 Poné también el modelo armado</strong> (entero, como tiene que quedar) en el mismo archivo, al costado
        de las piezas, para saber cómo va cada una. Si no está, lo tomamos como que no querés el servicio.
      </li>
    )}
    <li>
      <strong>📅 No está disponible en días de entregas</strong> ni en los días cercanos. Tenelo en cuenta al elegir la fecha.
    </li>
  </ul>

  {especialActivo?.armadoFijo && (
    <p className="mb-2 rounded-xl border border-violet-600/40 bg-violet-600/10 px-3 py-2 text-sm font-bold text-violet-800 dark:text-violet-200">
      🔒 Fijo con el código {especialActivo.codigo}: no se puede cambiar.
    </p>
  )}

  {armadoHabilitado ? (
    <select
      value={armado}
      disabled={Boolean(especialActivo?.armadoFijo)}
      onChange={(e) => setArmado(e.target.value)}
      className={`w-full rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark] ${
        armado === "" ? "text-red-600" : "text-[var(--text-main)]"
      }`}
    >
      <option value="" className="text-red-600">
        Seleccionar opción
      </option>

      <option>Sí, quiero incluir este servicio</option>
      <option>No requiero este servicio</option>
    </select>
  ) : (
    <div className="w-full rounded-xl border border-gray-300 bg-gray-100 p-4 text-gray-400">
      {configuracion.armado?.comentario ||
        "Servicio de armado no disponible"}
    </div>
  )}
</div>
)}

{/* Una sola boquilla (o ninguna) habilitada: va puesta sola y no se muestra (salvo que un código la fije). */}
{(mostrarBoquilla || Boolean(especialActivo?.boquillaFija)) && (
        <div className="mb-6">
          <label className="mb-2 block font-semibold text-[var(--text-main)]">
            Boquilla <span className="text-red-600">*</span>
          </label>
          <p className="mb-3 text-sm text-[var(--text-muted)]">
            Un mayor diámetro aumenta la velocidad de impresión, pero reduce el
            nivel de detalle. Un diámetro menor produce impresiones más lentas
            pero con mucha más precisión.
          </p>
          {especialActivo?.boquillaFija ? (
            <p className="rounded-xl border-2 border-violet-600 bg-violet-600/10 p-4 font-bold text-[var(--text-main)]">
              🔒 {especialActivo.boquillaFija}
              <span className="mt-1 block text-xs font-semibold text-violet-800 dark:text-violet-200">
                Fija con el código {especialActivo.codigo}: no se puede cambiar.
              </span>
            </p>
          ) : (
          <select
  value={boquilla}
  disabled={Boolean(especialActivo?.boquillaFija)}
  onChange={(e) => setBoquilla(e.target.value)}
  className={`w-full rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark] ${
    boquilla === "" ? "text-red-600" : "text-[var(--text-main)]"
  }`}
>
              <option value="" className="text-red-600">
                Seleccionar boquilla
              </option>
            <option
  disabled={!boquilla02Habilitada}
  className={
    boquilla02Habilitada
      ? "text-[var(--text-main)]"
      : "text-gray-400"
  }
>
  0.2 mm — Máximo detalle
  {!boquilla02Habilitada &&
  configuracion.boquilla_0_2?.comentario
    ? ` — ${configuracion.boquilla_0_2.comentario}`
    : ""}
</option>

<option
  disabled={!boquilla04Habilitada}
  className={
    boquilla04Habilitada
      ? "text-[var(--text-main)]"
      : "text-gray-400"
  }
>
  0.4 mm — Mejor equilibrio
  {!boquilla04Habilitada &&
  configuracion.boquilla_0_4?.comentario
    ? ` — ${configuracion.boquilla_0_4.comentario}`
    : ""}
</option>

<option>Que Kint 3D decida</option>
          </select>
          )}
        </div>
)}

{pedidoUrgenteHabilitado && (
  <div
    className={`mb-6 rounded-2xl border p-5 transition ${
      pedidoPrioritario
        ? "border-red-600 bg-red-600/10"
        : "border-[var(--border-color)] bg-[var(--page-bg)]"
    } ${
      !pedidoUrgenteDisponible
        ? "opacity-60"
        : ""
    }`}
  >
    <label
      className={`flex items-start gap-4 ${
        pedidoUrgenteDisponible
          ? "cursor-pointer"
          : "cursor-not-allowed"
      }`}
    >
      <input
        type="checkbox"
        checked={pedidoPrioritario}
        disabled={!pedidoUrgenteDisponible}
        onChange={(e) =>
          setPedidoPrioritario(e.target.checked)
        }
        className="mt-1 h-5 w-5 accent-red-600"
      />

      <span>
        <span className="block font-bold text-[var(--text-main)]">
  Pedido urgente

  {pedidoUrgenteValor > 0 && (
    <span className="ml-2 text-red-600">
      · +{pedidoUrgenteValor}% en el precio
    </span>
  )}
</span>

<span className="mt-2 block text-sm leading-6 text-[var(--text-muted)]">
  {pedidoUrgenteComentario}
</span>

        {pedidoUrgenteDisponible ? (
          <span className="mt-3 block text-xs font-semibold text-[var(--text-muted)]">
            Cupos disponibles: {pedidoUrgenteCupos}
          </span>
        ) : (
          <span className="mt-3 block text-sm font-bold text-red-600">
            No hay cupos urgentes disponibles en este momento.
          </span>
        )}

        {pedidoPrioritario && (
          <span className="mt-3 block text-sm font-bold text-red-600">
            ✓ Pedido urgente seleccionado
          </span>
        )}
      </span>
    </label>
  </div>
)}

<div className="mb-6">
  <label className="mb-2 block font-semibold text-[var(--text-main)]">
    Comentarios <span className="font-normal text-[var(--text-muted)]">(opcional)</span>
  </label>
  <textarea
    value={comentarios}
    onChange={(e) => setComentarios(e.target.value)}
    className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 text-[var(--text-main)] shadow-inner outline-none transition placeholder:text-[var(--text-muted)] placeholder:opacity-60 focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark]"
    rows={4}
    placeholder="Ej.: el techo en violeta y el resto en cristal, el pasto en verde…"
  />
</div>

<h2 className="mb-5 flex items-center gap-3 text-xl font-black text-[var(--text-main)] mt-10 border-t border-[var(--border-color)] pt-8">
  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm text-white">3</span>
  Tus datos
</h2>
        <div className="mb-6">
  <label className="mb-2 block font-semibold text-[var(--text-main)]">
    Correo electrónico *
  </label>

  <p className="mb-3 text-sm text-[var(--text-muted)]">
    📩 Por este correo te llegan el presupuesto y todas las novedades de tu pedido.
  </p>

  <input
    type="email"
    name="email"
    autoComplete="email"
    value={email}
    onChange={(e) => {
      setEmail(e.target.value);
      setCorreoAutomatico(false);
    }}
    className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 text-[var(--text-main)] shadow-inner outline-none transition placeholder:text-[var(--text-muted)] placeholder:opacity-60 focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark]"
    placeholder="ejemplo@gmail.com"
  />

  {correoAutomatico && email && (
    <button
      type="button"
      onClick={() => {
        olvidarCorreo();
        setEmail("");
        setCorreoAutomatico(false);
      }}
      className="mt-2 text-xs font-semibold text-[var(--text-muted)] underline underline-offset-4 hover:text-[var(--text-main)]"
    >
      ¿No sos vos? Usar otro correo
    </button>
  )}

  {consultandoCliente && (
    <p className="mt-2 text-xs font-semibold text-[var(--text-muted)]">
      Comprobando cliente...
    </p>
  )}
</div>

{clienteExiste === true && (
  <div className="mb-6 rounded-xl border border-[var(--border-color)] bg-[var(--page-bg)] px-5 py-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-lg font-bold text-[var(--text-main)]">
          ¡Hola, {nombre}!
        </p>

        <p className="mt-1 text-xs text-[var(--text-muted)]">
          {alias}
        </p>
      </div>

      {[
        "habilitada",
        "habilitado",
        "sí",
        "si",
      ].includes(
        String(
          configuracion.puntos?.valor || ""
        )
          .trim()
          .toLowerCase()
      ) && (
        <div className="text-right">
          <p className="text-lg font-black text-red-600">
            {puntosDisponibles.toLocaleString(
              "es-UY"
            )}
          </p>

          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
            puntos Kint
          </p>
        </div>
      )}
    </div>
  </div>
)}

{clienteExiste === false && (
  <div className="mb-6 overflow-hidden rounded-2xl border-2 border-red-600/50 bg-[linear-gradient(135deg,rgba(220,38,38,0.10),rgba(31,63,133,0.10))] p-5 shadow-[0_10px_40px_rgba(220,38,38,0.10)]">
    <div className="mb-5 flex items-start gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-600 text-xl text-white shadow-lg">
        ✨
      </span>
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-red-600">
          Primera vez en Kint 3D
        </p>
        <p className="text-lg font-black text-[var(--text-main)]">Creá tu cuenta</p>
        <p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">
          Estos datos se piden una sola vez y quedan en tu cuenta. La próxima vez solo ponés tu correo.
        </p>
      </div>
    </div>

    <div className="mb-6">
      <label className="mb-2 flex flex-wrap items-center gap-2 font-semibold text-[var(--text-main)]">
        Nombre público *
        <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300">
          👁 Lo ve todo el mundo
        </span>
      </label>

      <p className="mb-3 text-sm leading-6 text-[var(--text-muted)]">
        Aparece en tus reseñas y en el ranking Top Kint. Podés usar un apodo.
      </p>

      <input
        value={alias}
        maxLength={20}
        onChange={(e) =>
          setAlias(e.target.value)
        }
        className={`w-full rounded-xl border bg-[var(--kint-input-bg)] p-4 text-[var(--text-main)] shadow-inner outline-none transition placeholder:text-[var(--text-muted)] placeholder:opacity-60 focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark] ${
          aliasDisponible === false
            ? "border-red-600"
            : aliasDisponible === true
            ? "border-green-600"
            : "border-[var(--border-color)]"
        }`}
        placeholder="Ej.: Vale Arquitecta"
      />

      {verificandoAlias && (
        <p className="mt-2 text-xs font-semibold text-[var(--text-muted)]">
          Verificando disponibilidad...
        </p>
      )}

      {!verificandoAlias &&
        mensajeAlias && (
          <p
            className={`mt-2 text-xs font-bold ${
              aliasDisponible
                ? "text-green-600"
                : "text-red-600"
            }`}
          >
            {aliasDisponible
              ? "✓ Nombre público disponible."
              : `✕ ${mensajeAlias}`}
          </p>
        )}

      {alias.trim() && (
        <p className="mt-2 text-xs text-[var(--text-muted)]">
          Así te van a ver:{" "}
          <span className="font-bold text-[var(--text-main)]">★★★★★ {alias.trim()}</span>
        </p>
      )}
    </div>

    <div className="mb-6">
      <label className="mb-2 flex flex-wrap items-center gap-2 font-semibold text-[var(--text-main)]">
        Tu nombre *
        <span className="rounded-full bg-[var(--kint-panel-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--text-muted)]">
          🔒 Privado, solo para Kint 3D
        </span>
      </label>

      <input
        value={nombre}
        onChange={(e) =>
          setNombre(e.target.value)
        }
        className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 text-[var(--text-main)] shadow-inner outline-none transition placeholder:text-[var(--text-muted)] placeholder:opacity-60 focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark]"
        placeholder="Tu nombre"
      />
    </div>

  <div className="">
    <label className="mb-2 flex flex-wrap items-center gap-2 font-semibold text-[var(--text-main)]">
      <span>Celular (WhatsApp) <span className="text-red-600">*</span></span>
      <span className="rounded-full bg-[var(--kint-panel-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--text-muted)]">
        🔒 Privado
      </span>
    </label>
    <p className="mb-3 text-sm text-[var(--text-muted)]">
      Lo usamos para coordinar tu pedido. Queda guardado en tu cuenta (nunca se muestra).
    </p>
    <input
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      value={telefono}
      onChange={(e) => setTelefono(e.target.value)}
      className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 text-[var(--text-main)] shadow-inner outline-none transition placeholder:text-[var(--text-muted)] placeholder:opacity-60 focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark]"
      placeholder="+598 99 123 456"
    />
  </div>
  </div>
)}

{clienteExiste === true && necesitaTelefono && (
  <div className="mb-6 rounded-2xl border-2 border-amber-500/50 bg-amber-500/10 p-5">
    <p className="mb-4 text-sm font-bold text-[var(--text-main)]">
      A tu cuenta le falta el celular. Lo pedimos una sola vez.
    </p>
  <div className="">
    <label className="mb-2 block font-semibold text-[var(--text-main)]">
      Celular (WhatsApp) <span className="text-red-600">*</span>
    </label>
    <p className="mb-3 text-sm text-[var(--text-muted)]">
      Lo usamos para coordinar tu pedido. Queda guardado en tu cuenta (nunca se muestra).
    </p>
    <input
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      value={telefono}
      onChange={(e) => setTelefono(e.target.value)}
      className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 text-[var(--text-main)] shadow-inner outline-none transition placeholder:text-[var(--text-muted)] placeholder:opacity-60 focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark]"
      placeholder="+598 99 123 456"
    />
  </div>
  </div>
)}

<div className="mb-6">
  <label className="mb-2 block font-semibold text-[var(--text-main)]">
    Código de descuento o premio
  </label>

  <p className="mb-3 text-sm text-[var(--text-muted)]">
    Si tenés un código promocional o premios de la Ruleta Kint (VALE-…), ingresalos acá separados por un
    espacio. Premios van todos los que quieras; descuento con % uno solo por pedido.
  </p>

  <input
    value={codigoDescuento}
    onChange={(e) =>
      setCodigoDescuento(
        e.target.value.toUpperCase()
      )
    }
    className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--kint-input-bg)] p-4 text-[var(--text-main)] shadow-inner outline-none transition placeholder:text-[var(--text-muted)] placeholder:opacity-60 focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 dark:[color-scheme:dark]"
    placeholder="Ej: KINT10 VALE-AB12 VALE-CD34"
  />

  {consultandoCodigo && !codigoEspecial && (
    <p className="mt-2 animate-pulse text-xs font-semibold text-[var(--text-muted)]">Revisando el código…</p>
  )}

  {codigoEspecial && (
    <div
      className={`mt-3 rounded-xl border p-4 text-sm ${
        codigoEspecial.disponible ? "border-pink-500/40 bg-pink-500/10" : "border-red-600/40 bg-red-600/10"
      }`}
    >
      {codigoEspecial.disponible ? (
        <>
          <p className="font-black text-[var(--text-main)]">
            ✓ {codigoEspecial.codigo}
            {codigoEspecial.nombre ? ` · ${codigoEspecial.nombre}` : ""}: {codigoEspecial.descuento}% de descuento
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Lo aplicamos en el presupuesto (si hay una promo mejor, va la mejor).
          </p>
          <p className="mt-2 text-xs font-semibold text-[var(--text-main)]">
            {!colorUnico && <>🎨 {textoColoresEspecial(codigoEspecial)} </>}
            {codigoEspecial.boquillaFija && <>🔒 Boquilla: {codigoEspecial.boquillaFija}. </>}
            {codigoEspecial.armadoFijo && <>🔒 Armado: {codigoEspecial.armadoFijo}. </>}
          </p>
          {!colorUnico && (
            <button
              type="button"
              onClick={() => document.getElementById("seccion-colores")?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className="mt-2 text-xs font-black text-violet-700 underline underline-offset-4 dark:text-violet-300"
            >
              Ver tus colores ↑
            </button>
          )}
        </>
      ) : (
        <p className="font-bold text-red-600">{codigoEspecial.motivo || "Este código no está disponible."}</p>
      )}
    </div>
  )}

  {beneficiosDisponibles.length > 0 && (
    <div className="mt-3 rounded-xl border border-[#87A4B5]/45 bg-[#B9D3E2]/10 p-4">
      <p className="text-xs font-black uppercase tracking-[0.16em] text-[#4C6C81] dark:text-[#87A4B5]">
        Tenés beneficios disponibles
      </p>

      <div className="mt-3 space-y-2">
        {beneficiosDisponibles.map(
          (beneficio) => (
            <div
              key={beneficio.codigo}
              className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-color)] bg-[var(--card-bg)] px-4 py-3"
            >
              <div className="min-w-0">
                <p className="font-black text-[var(--text-main)]">
                  {beneficio.codigo}
                </p>

                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {beneficio.descuento}% OFF
                  {beneficio.vencimiento
                    ? ` · vence ${beneficio.vencimiento}`
                    : ""}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setCodigoDescuento(
                    beneficio.codigo
                  )
                }
                className="shrink-0 rounded-lg border border-[#4C6C81]/50 px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-[#25435D] transition hover:bg-[#B9D3E2]/30 dark:text-[#B9D3E2]"
              >
                Usar
              </button>
            </div>
          )
        )}
      </div>

      {promocion?.activa && (
        <p className="mt-3 text-[11px] leading-5 text-[var(--text-muted)]">
          Si la promoción actual es mejor,
          aplicaremos automáticamente el
          beneficio más conveniente.
        </p>
      )}
    </div>
  )}
</div>

<div className="mb-6 rounded-xl border border-[var(--border-color)] bg-[var(--page-bg)] p-4">
  <label className="flex cursor-pointer items-start gap-3">
    <input
      type="checkbox"
      checked={aceptaUsoImagenes}
      onChange={(e) =>
        setAceptaUsoImagenes(e.target.checked)
      }
      className="mt-1 h-4 w-4 shrink-0 accent-red-600"
    />

    <span className="text-sm font-semibold leading-6 text-[var(--text-main)]">
      Autorizo el uso de imágenes del proyecto.
    </span>
  </label>

  <details className="ml-7 mt-2">
  <summary className="cursor-pointer text-xs font-semibold text-red-600">
    Ver alcance de la autorización
  </summary>

  <div className="mt-3">
    <p className="text-xs leading-6 text-[var(--text-muted)]">
      Autorizo a Kint 3D a fotografiar y registrar mi proyecto,
      incluyendo la pieza impresa, el proceso de trabajo y capturas
      o representaciones del modelo enviado. Este material podrá
      utilizarse en portfolio, redes sociales, publicidad y contenido
      educativo. No se publicarán datos personales vinculados a estas
      imágenes.
    </p>

    <div className="mt-4 border-t border-[var(--border-color)] pt-4">
      <p className="text-xs leading-6 text-[var(--text-muted)]">
        Si el proyecto es confidencial o tiene restricciones de
        publicación, informalo por WhatsApp antes de aprobar el
        presupuesto.
      </p>

      <a
        href="https://wa.me/59892023382?text=Hola%2C%20quiero%20informar%20que%20mi%20proyecto%20es%20confidencial%20y%20tiene%20restricciones%20para%20el%20uso%20o%20publicaci%C3%B3n%20de%20im%C3%A1genes."
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex text-xs font-bold text-red-600 underline underline-offset-4"
      >
        Avisar proyecto confidencial por WhatsApp
      </a>
    </div>
  </div>
</details>
</div>

{/* Productos de la tienda: chico y al final, antes de enviar. */}
<SumarProductosCotizar elegidos={extras} onCambiar={setExtras} colores={coloresVisiblesDesdeConfig(configuracion, true)} escala={escala === "Otra escala" ? escalaPersonalizada : escala} coloresTono={coloresConTonoDesdeConfig(configuracion, true)} preciosMonos={preciosMonosDesdeConfig(configuracion)} />

<div
  className={`mb-5 rounded-2xl border p-5 ${
    todoListo
      ? "border-green-600 bg-green-50"
      : "border-[var(--border-color)] bg-[var(--page-bg)]"
  }`}
>
  {todoListo ? (
    <div className="flex items-center gap-3 text-green-700">
      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-green-600 text-sm font-bold">
        ✓
      </span>

      <div>
        <p className="font-bold">
          Todo listo para enviar
        </p>

        <p className="mt-1 text-xs">
          Completaste todos los datos obligatorios.
        </p>
      </div>
    </div>
  ) : (
    <>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-bold text-[var(--text-main)]">
            Antes de enviar
          </p>

          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Completá los siguientes datos:
          </p>
        </div>

        <span className="rounded-full border border-red-600 px-3 py-1 text-xs font-bold text-red-600">
          {camposPendientes.length}{" "}
          {camposPendientes.length === 1
            ? "pendiente"
            : "pendientes"}
        </span>
      </div>

      <div className="mt-4 space-y-2">
        {camposPendientes.map(
          (campo) => (
            <button
              type="button"
              key={campo.nombre}
              onClick={() => irACampo(campo.nombre)}
              className="flex w-full items-center gap-3 rounded-lg px-1 py-0.5 text-left text-sm text-[var(--text-main)] transition hover:bg-red-600/10"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-red-600 text-[10px] font-bold text-red-600">
                !
              </span>

              <span className="flex-1 underline decoration-red-600/40 underline-offset-4">
                {campo.nombre}
              </span>
              <span className="text-xs font-bold text-red-600">Ir ↑</span>
            </button>
          )
        )}
      </div>
    </>
  )}
</div>

        <button
          onClick={enviarPedido}
          disabled={
  enviando ||
  !todoListo
}
          className="sticky bottom-4 z-30 w-full rounded-2xl bg-[linear-gradient(135deg,#ef4444,#b91c1c)] px-8 py-5 text-sm font-black uppercase tracking-[0.3em] text-white shadow-[0_14px_40px_rgba(220,38,38,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_20px_50px_rgba(220,38,38,0.45)] disabled:translate-y-0 disabled:bg-none disabled:bg-zinc-500 disabled:shadow-none"
        >
          {enviando
  ? "Enviando..."
  : todoListo
  ? "Enviar Cotización"
  : "Completá los datos pendientes"}
        </button>
      </div>

<div className="mt-10 text-center">
  <h3 className="mb-3 text-lg font-bold text-red-600">
    ¿Tenés una consulta o pedido especial?
  </h3>

  <p className="mb-5 text-sm leading-6 text-[var(--text-muted)]">
    Si necesitás explicar algo antes de cotizar, podés escribirnos por WhatsApp.
  </p>

  <a
    href="https://wa.me/59892023382"
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex rounded-2xl bg-zinc-800 px-8 py-5 text-sm font-bold uppercase tracking-[0.3em] text-white transition hover:bg-black"
  >
    Escribir por WhatsApp
  </a>
</div>

    </main>
  );
}