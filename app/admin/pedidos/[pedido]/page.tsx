"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState, type ReactNode } from "react";
import { ETAPAS_WHATSAPP, mensajeWhatsapp } from "@/lib/whatsapp-etapas";
import {
  AlertTriangle,
  ArrowLeft,
  ClipboardList,
  CircleDot,
  Images,
  History,
  Paperclip,
  Palette,
  Percent,
  Puzzle,
  Quote,
  Ruler,
  ShoppingBag,
  Sparkles,
  Wallet,
  Zap,
  ArrowRight,
  BellRing,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  Mail,
  MessageCircle,
  Pencil,
  ReceiptText,
  RefreshCw,
  Trash2,
  ImagePlus,
  Send,
} from "lucide-react";
import FichaCliente from "@/components/admin/pedidos/FichaCliente";
import { accionAdmin, useDatosAdmin } from "@/lib/admin-cliente";
import {
  ESTADOS_PEDIDO,
  ESTADOS_PEDIDO_EDITABLES,
  type EstadoPedidoEditable,
  type PedidoDetalle,
} from "@/lib/admin-tipos";
import {
  Boton,
  CajaError,
  Campo,
  Chip,
  DialogoConfirmar,
  Encabezado,
  Esqueleto,
  Hoja,
  COLOR_FASE,
  Tarjeta,
  TituloSeccion,
  faseEstado,
  claseInput,
  fechaDia,
  fechaHora,
  linkWhatsapp,
  pesos,
  textoDiasHasta,
  textoEstado,
  tonoEstado,
  useAvisos,
  MarcaUrgente,
  MarcaEspecial,
} from "@/components/admin/ui";
import {
  FilaDato,
  entregaVencida,
  estaCancelado,
  situacionPago,
} from "@/components/admin/pedidos/utilidades";
import {
  FotoFinal,
  Historial,
  ProgresoEstados,
} from "@/components/admin/pedidos/partes";
import { SeccionArchivos } from "@/components/admin/pedidos/ArchivosPedido";
import { colorFilamento } from "@/lib/colores-filamento";
import { Calculator, Inbox, FileText, CreditCard, BadgeCheck, Printer, PackageCheck, Truck, XCircle, Link2, PenLine } from "lucide-react";
import {
  SeccionPresupuesto,
  estadoPresupuesto,
} from "@/components/admin/pedidos/PresupuestoPedido";
import { ExtrasPedidoAdmin } from "@/components/admin/pedidos/ExtrasPedidoAdmin";
import { CobrosExtraAdmin } from "@/components/admin/pedidos/CobrosExtraAdmin";
import { YaPagoAdmin } from "@/components/admin/pedidos/YaPagoAdmin";
import { EditarCelular } from "@/components/admin/pedidos/EditarCelular";

type Confirmacion = {
  titulo: string;
  mensaje: ReactNode;
  textoConfirmar: string;
  exito: string;
  ejecutar: () => Promise<{ pedido: PedidoDetalle; aviso?: string }>;
  // Cambios de estado: corren en segundo plano (no hay que quedarse mirando).
  enSegundoPlano?: { estado: string };
  peligro?: boolean;
};

/* Orden de los estados, para saber si un cambio va para adelante o para atrás. */
function ordenEstado(estado: string) {
  return (ESTADOS_PEDIDO as readonly string[]).indexOf(estado);
}

function vaHaciaAtras(pedido: PedidoDetalle, estado: EstadoPedidoEditable) {
  const actual = ordenEstado(pedido.estado);
  return actual !== -1 && ordenEstado(estado) < actual;
}

/* Saltearse el presupuesto: un pedido recién llegado que pasa directo a impresión (o más). */
function salteaPresupuesto(pedido: PedidoDetalle, estado: EstadoPedidoEditable) {
  return pedido.estado === "Recibido" && ordenEstado(estado) > ordenEstado("Presupuestado");
}

type ProximoPaso =
  | { tipo: "estado"; estado: EstadoPedidoEditable; texto: string }
  | { tipo: "pago" }
  | { tipo: "info"; texto: string };

const claseEnlaceBoton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--kint-panel-border)] bg-[var(--kint-panel)] px-4 text-sm font-bold text-[var(--text-main)] transition hover:border-[var(--kint-selected-border)] active:scale-[0.98]";

function tienePresupuestos(pedido: PedidoDetalle) {
  return pedido.presupuestos.some(
    (opcion) => opcion.precioTotal > 0 || opcion.precioBase > 0
  );
}

function saldoSinCobrar(pedido: PedidoDetalle) {
  const pago = pedido.pago;
  return Boolean(pago && pago.saldoPendiente > 0 && !pago.saldoConfirmado);
}

function proximoPaso(pedido: PedidoDetalle): ProximoPaso {
  switch (pedido.estado) {
    case "Recibido":
      return estadoPresupuesto(pedido).listo
        ? {
            tipo: "estado",
            estado: "Presupuestado",
            texto: "Enviar presupuesto al cliente",
          }
        : {
            tipo: "info",
            texto:
              "Revisá los archivos y cargá las opciones en «Presupuesto», más abajo. Después lo enviás al cliente desde ahí.",
          };
    case "Presupuestado":
      return {
        tipo: "info",
        texto: "Esperando que el cliente elija una opción y el método de pago.",
      };
    case "Método de pago seleccionado":
      return pedido.pago?.comprobante && !pedido.pago.confirmado
        ? { tipo: "pago" }
        : {
            tipo: "info",
            texto: "Esperando que el cliente suba el comprobante de pago.",
          };
    case "Pago confirmado":
      return { tipo: "estado", estado: "En impresión", texto: "Pasar a impresión" };
    case "En impresión":
      return { tipo: "estado", estado: "Terminado", texto: "Marcar como terminado" };
    case "Terminado":
      return { tipo: "estado", estado: "Entregado", texto: "Marcar como entregado" };
    case "Entregado":
      return { tipo: "info", texto: "Pedido entregado. No hay nada más para hacer." };
    default:
      return estaCancelado(pedido.estado)
        ? { tipo: "info", texto: "Pedido cancelado." }
        : { tipo: "info", texto: "Elegí el estado con “Cambiar estado”." };
  }
}

function mensajeEstado(
  pedido: PedidoDetalle,
  estado: EstadoPedidoEditable,
  opciones: { avisar: boolean; onAvisarIgual?: () => void }
) {
  const advertencias: string[] = [];
  let efecto = "";

  // Para atrás: arregla un cambio hecho sin querer, sin mandarle nada al cliente.
  if (vaHaciaAtras(pedido, estado)) {
    if (pedido.pago?.confirmado) {
      advertencias.push("El pago ya confirmado queda como está.");
    }
    return (
      <div className="space-y-3">
        <p>
          <span className="font-bold text-[var(--text-main)]">{pedido.pedido}</span>{" "}
          vuelve de «{textoEstado(pedido.estado)}» a «{estado}».
        </p>
        {opciones.avisar ? (
          <p>El cliente recibe de nuevo el correo con las opciones de presupuesto.</p>
        ) : (
          <p className="rounded-xl bg-[var(--kint-selected-bg)] px-3 py-2.5 font-semibold text-[var(--text-main)]">
            Al cliente no le llega ningún correo. En su seguimiento se borra lo
            que había pasado después de «{estado}».
          </p>
        )}
        {!opciones.avisar && opciones.onAvisarIgual && (
          <button
            type="button"
            onClick={opciones.onAvisarIgual}
            className="text-sm font-bold text-[var(--text-main)] underline underline-offset-4"
          >
            Es un presupuesto nuevo: mandárselo por correo
          </button>
        )}
        {advertencias.map((texto) => (
          <p
            key={texto}
            className="flex gap-2 rounded-xl bg-amber-500/12 px-3 py-2.5 font-semibold text-amber-800 dark:text-amber-300"
          >
            <AlertTriangle size={16} className="mt-1 shrink-0" />
            {texto}
          </p>
        ))}
      </div>
    );
  }

  const saltea = salteaPresupuesto(pedido, estado);
  if (
    !saltea &&
    (estado === "En impresión" || estado === "Terminado") &&
    pedido.pago &&
    !pedido.pago.confirmado
  ) {
    advertencias.push("Todavía no confirmaste el pago de este pedido.");
  }

  switch (estado) {
    case "Presupuestado": {
      const presupuesto = estadoPresupuesto(pedido);
      efecto = `El cliente recibe un correo con ${presupuesto.cantidad} ${
        presupuesto.cantidad === 1 ? "opción" : "opciones"
      } de presupuesto para elegir, el precio y cómo pagar.`;
      if (!presupuesto.listo) advertencias.push(presupuesto.motivo);
      break;
    }
    case "En impresión":
      efecto = "El cliente recibe un correo avisando que su maqueta está en impresión.";
      break;
    case "Terminado":
      efecto = "El cliente recibe un correo avisando que su maqueta está lista, con la foto final.";
      if (!pedido.fotoFinal) {
        advertencias.push("Todavía no hay foto final: el correo va a salir sin foto.");
      }
      if (saldoSinCobrar(pedido)) {
        advertencias.push(
          `El correo incluye el saldo pendiente de ${pesos(pedido.pago?.saldoPendiente ?? 0)}.`
        );
      }
      break;
    case "Entregado":
      efecto =
        "Se registra la entrega, se acreditan los puntos Kint y el cliente recibe el correo de agradecimiento.";
      if (saldoSinCobrar(pedido)) {
        advertencias.push(
          `Ojo: el saldo de ${pesos(pedido.pago?.saldoPendiente ?? 0)} todavía no está confirmado.`
        );
      }
      break;
  }

  return (
    <div className="space-y-3">
      {saltea && (
        <div className="flex gap-2.5 rounded-xl border-2 border-red-600 bg-red-600/10 px-3 py-3 font-semibold text-red-700 dark:text-red-400">
          <AlertTriangle size={20} className="mt-0.5 shrink-0" />
          <span>
            ¡Ojo! Este pedido es nuevo: todavía no lo presupuestaste ni pagó.
            ¿Seguro que es este pedido?
          </span>
        </div>
      )}
      <p>
        <span className="font-bold text-[var(--text-main)]">{pedido.pedido}</span>{" "}
        pasa de «{textoEstado(pedido.estado)}» a «{estado}».
      </p>
      <p>
        {efecto} El correo se manda solo en la próxima revisión automática.
      </p>
      {advertencias.map((texto) => (
        <p
          key={texto}
          className="flex gap-2 rounded-xl bg-amber-500/12 px-3 py-2.5 font-semibold text-amber-800 dark:text-amber-300"
        >
          <AlertTriangle size={16} className="mt-1 shrink-0" />
          {texto}
        </p>
      ))}
    </div>
  );
}

/* Foto final: lado mayor 1600 px, JPEG (se ve bien en el correo) → base64. */
async function fotoEnBase64(archivo: File) {
  const imagen = await createImageBitmap(archivo);
  const escala = Math.min(1, 1600 / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  lienzo.getContext("2d")?.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  return lienzo.toDataURL("image/jpeg", 0.85).split(",")[1];
}

function decodificar(segmento: string) {
  try {
    return decodeURIComponent(segmento);
  } catch {
    return segmento;
  }
}

export default function DetallePedidoAdmin({
  params,
}: {
  params: Promise<{ pedido: string }>;
}) {
  const numero = decodificar(use(params).pedido);
  const { datos, setDatos, error, cargando, recargando, recargar } =
    useDatosAdmin("admin_pedido_detalle", { pedido: numero }, numero);
  const avisar = useAvisos();

  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [hojaEstado, setHojaEstado] = useState(false);
  const [hojaEntrega, setHojaEntrega] = useState(false);
  const [ficha, setFicha] = useState(false);
  const [hojaCorreo, setHojaCorreo] = useState(false);
  // Mensajes de WhatsApp por etapa (Configuración › Whatsapp).
  const [plantillasWhatsapp, setPlantillasWhatsapp] = useState<Record<string, string>>({});

  useEffect(() => {
    let activo = true;
    fetch("/api/configuracion")
      .then((respuesta) => respuesta.json())
      .then((data) => {
        if (!activo || !data?.ok) return;
        const plantillas: Record<string, string> = {};
        Object.values(ETAPAS_WHATSAPP).forEach(({ clave }) => {
          const valor = data.configuracion?.[clave]?.valor;
          if (typeof valor === "string") plantillas[clave] = valor;
        });
        setPlantillasWhatsapp(plantillas);
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, []);
  const [correoNuevo, setCorreoNuevo] = useState("");
  const [reenviarAlCambiar, setReenviarAlCambiar] = useState(true);
  const [fechaNueva, setFechaNueva] = useState("");
  const [pidiendoCancelar, setPidiendoCancelar] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  // Foto final: la primera es obligatoria, la segunda opcional (el correo lleva las dos).
  const [fotosNuevas, setFotosNuevas] = useState<(File | null)[]>([null, null]);
  const [vistasFoto, setVistasFoto] = useState<string[]>(["", ""]);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const router = useRouter();

  const pedido = datos?.pedido;

  /* Igual que elegir ❌❌❌ en la hoja: se borra todo y el número queda libre. */
  async function cancelarPedido() {
    if (!pedido) return;
    setCancelando(true);
    try {
      const respuesta = await accionAdmin("admin_pedido_cancelar", {
        pedido: pedido.pedido,
      });
      avisar(respuesta.aviso);
      router.push("/admin/todos");
    } catch (errorAccion) {
      avisar(
        errorAccion instanceof Error ? errorAccion.message : "No se pudo cancelar.",
        "error"
      );
      setCancelando(false);
    }
  }

  /* Pone una foto en un lugar (0 o 1). Si eligen dos juntas en el primero, llena los dos. */
  function elegirFotos(lugar: number, archivos: File[]) {
    if (!archivos.length) return;
    const nuevas = [...fotosNuevas];
    const vistas = [...vistasFoto];
    archivos.slice(0, 2 - lugar).forEach((archivo, i) => {
      if (vistas[lugar + i]) URL.revokeObjectURL(vistas[lugar + i]);
      nuevas[lugar + i] = archivo;
      vistas[lugar + i] = URL.createObjectURL(archivo);
    });
    setFotosNuevas(nuevas);
    setVistasFoto(vistas);
  }

  function quitarFoto(lugar: number) {
    if (vistasFoto[lugar]) URL.revokeObjectURL(vistasFoto[lugar]);
    setFotosNuevas((actuales) => actuales.map((foto, i) => (i === lugar ? null : foto)));
    setVistasFoto((actuales) => actuales.map((vista, i) => (i === lugar ? "" : vista)));
  }

  /* Sube la foto final (queda como «21.jpg», la segunda como «21-2.jpg») y el pedido pasa a Terminado. */
  async function enviarFotoFinal() {
    const [primera, segunda] = fotosNuevas.filter((foto): foto is File => Boolean(foto));
    if (!pedido || !primera) return;
    setSubiendoFoto(true);
    try {
      const foto = await fotoEnBase64(primera);
      const foto2 = segunda ? await fotoEnBase64(segunda) : undefined;
      const respuesta = await accionAdmin("admin_pedido_foto_final", {
        pedido: pedido.pedido,
        foto,
        foto2,
        mime: "image/jpeg",
      });
      setDatos({ pedido: respuesta.pedido });
      avisar(
        respuesta.aviso || "Foto enviada. Pedido terminado.",
        /^Cambiado, pero/.test(respuesta.aviso || "") ? "error" : undefined
      );
      vistasFoto.forEach((vista) => vista && URL.revokeObjectURL(vista));
      setFotosNuevas([null, null]);
      setVistasFoto(["", ""]);
    } catch (errorAccion) {
      avisar(
        errorAccion instanceof Error ? errorAccion.message : "No se pudo subir la foto.",
        "error"
      );
    } finally {
      setSubiendoFoto(false);
    }
  }

  async function confirmar() {
    if (!confirmacion) return;
    // Segundo plano: se cierra ya, se muestra el estado nuevo y se avisa cuando termina.
    if (confirmacion.enSegundoPlano && pedido) {
      const { ejecutar, exito, enSegundoPlano } = confirmacion;
      const numeroPedido = pedido.pedido;
      setConfirmacion(null);
      setDatos({ pedido: { ...pedido, estado: enSegundoPlano.estado } });
      avisar(`Cambiando ${numeroPedido} a «${enSegundoPlano.estado}»… podés seguir con otra cosa.`);
      ejecutar()
        .then((respuesta) => {
          setDatos({ pedido: respuesta.pedido });
          const texto = respuesta.aviso || exito;
          avisar(`${numeroPedido}: ${texto}`, /^Cambiado, pero/.test(respuesta.aviso || "") ? "error" : undefined);
        })
        .catch((errorAccion) => {
          avisar(
            `${numeroPedido}: ${errorAccion instanceof Error ? errorAccion.message : "no se pudo cambiar el estado."}`,
            "error"
          );
          recargar();
        });
      return;
    }
    setGuardando(true);
    try {
      const respuesta = await confirmacion.ejecutar();
      setDatos({ pedido: respuesta.pedido });
      // Si el correo al cliente no salió, se avisa en rojo.
      avisar(respuesta.aviso || confirmacion.exito, /^Cambiado, pero/.test(respuesta.aviso || "") ? "error" : undefined);
      setConfirmacion(null);
    } catch (errorAccion) {
      avisar(
        errorAccion instanceof Error ? errorAccion.message : "No se pudo guardar.",
        "error"
      );
    } finally {
      setGuardando(false);
    }
  }

  /* Link para mandarle al cliente: lo abre y ve su pedido en Consultar pedido. */
  async function copiarSeguimiento() {
    if (!pedido?.codigo) return;
    const link = `https://kint3d.com/seguimiento?pedido=${encodeURIComponent(pedido.pedido)}&codigo=${encodeURIComponent(pedido.codigo)}`;
    try {
      await navigator.clipboard.writeText(link);
      avisar("Link de seguimiento copiado: pegalo en WhatsApp o en un correo");
    } catch {
      window.prompt("Copiá el link de seguimiento:", link);
    }
  }

  function pedirEstado(estado: EstadoPedidoEditable, avisarIgual = false) {
    if (!pedido) return;
    setHojaEstado(false);
    const atras = vaHaciaAtras(pedido, estado);
    const saltea = salteaPresupuesto(pedido, estado);
    // Para atrás no se le avisa al cliente (salvo un presupuesto nuevo, si se elige).
    const avisar = !atras || avisarIgual;
    setConfirmacion({
      titulo: atras ? `Volver a «${estado}»` : `Pasar a «${estado}»`,
      mensaje: mensajeEstado(pedido, estado, {
        avisar,
        onAvisarIgual: atras && estado === "Presupuestado" ? () => pedirEstado(estado, true) : undefined,
      }),
      textoConfirmar: saltea ? "Sí, pasarlo igual" : atras && !avisar ? "Volver sin avisar" : "Cambiar estado",
      exito: atras && !avisar ? `Volvió a «${estado}» sin avisar al cliente` : `Pedido en «${estado}»`,
      ejecutar: () =>
        accionAdmin("admin_pedido_estado", { pedido: pedido.pedido, estado, avisar }),
      enSegundoPlano: { estado },
      peligro: saltea,
    });
  }

  function pedirConfirmarPago() {
    if (!pedido?.pago) return;
    const pago = pedido.pago;
    setConfirmacion({
      titulo: "Confirmar pago",
      mensaje: (
        <div className="space-y-3">
          <p>
            Revisá que el comprobante sea por{" "}
            <span className="font-bold text-[var(--text-main)]">
              {pesos(pago.importe)}
            </span>{" "}
            ({pago.metodo || "sin método"}
            {pago.modalidad ? `, ${pago.modalidad}` : ""}).
          </p>
          {pago.comprobante && (
            <a
              href={pago.comprobante}
              target="_blank"
              rel="noopener noreferrer"
              className={`${claseEnlaceBoton} w-full`}
            >
              <ReceiptText size={16} />
              Ver comprobante
            </a>
          )}
          <p>
            El pedido pasa a «Pago confirmado» y el cliente recibe el correo de
            confirmación en la próxima revisión automática.
          </p>
        </div>
      ),
      textoConfirmar: "Confirmar pago",
      exito: "Pago confirmado",
      ejecutar: () => accionAdmin("admin_pago_confirmar", { pedido: pedido.pedido }),
    });
  }

  function pedirConfirmarSaldo() {
    if (!pedido?.pago) return;
    setConfirmacion({
      titulo: "Confirmar saldo",
      mensaje: (
        <p>
          Confirmás que recibiste el saldo de{" "}
          <span className="font-bold text-[var(--text-main)]">
            {pesos(pedido.pago.saldoPendiente)}
          </span>{" "}
          de {pedido.pedido}. Revisá el comprobante antes de confirmar.
        </p>
      ),
      textoConfirmar: "Confirmar saldo",
      exito: "Saldo confirmado",
      ejecutar: () => accionAdmin("admin_saldo_confirmar", { pedido: pedido.pedido }),
    });
  }

  /* Etapas con correo para reenviar (como en el Apps Script). */
  const ETAPAS_REENVIABLES = ["Recibido", "Presupuestado", "En impresión", "Terminado"];

  function pedirReenvio() {
    if (!pedido) return;
    const opciones = pedido.presupuestos.filter((opcion) => opcion.precioTotal > 0 || opcion.precioBase > 0).length;
    setConfirmacion({
      titulo: "Reenviar correo",
      mensaje: (
        <div className="space-y-3">
          <p>
            Le mandamos de nuevo el correo de{" "}
            <span className="font-bold text-[var(--text-main)]">«{pedido.estado}»</span> a{" "}
            <span className="font-bold text-[var(--text-main)]">{pedido.email}</span>.
          </p>
          {pedido.estado === "Presupuestado" && (
            <p>
              Va con {opciones === 1 ? "la opción cargada" : `las ${opciones} opciones cargadas`} ahora (si sumaste
              opciones nuevas, las ve todas).
            </p>
          )}
          <p>Su seguimiento no cambia.</p>
        </div>
      ),
      textoConfirmar: "Reenviar",
      exito: "Correo reenviado",
      ejecutar: () => accionAdmin("admin_pedido_reenviar", { pedido: pedido.pedido }),
    });
  }

  function abrirCorreo() {
    setCorreoNuevo(pedido?.email || "");
    setReenviarAlCambiar(true);
    setHojaCorreo(true);
  }

  async function guardarCorreo() {
    if (!pedido) return;
    setGuardando(true);
    try {
      const respuesta = await accionAdmin("admin_pedido_correo", {
        pedido: pedido.pedido,
        email: correoNuevo.trim(),
        reenviar: reenviarAlCambiar && ETAPAS_REENVIABLES.includes(pedido.estado),
      });
      setDatos({ pedido: respuesta.pedido });
      avisar(respuesta.aviso || "Correo cambiado", /No salió/.test(respuesta.aviso || "") ? "error" : undefined);
      setHojaCorreo(false);
    } catch (errorAccion) {
      avisar(errorAccion instanceof Error ? errorAccion.message : "No se pudo guardar.", "error");
    } finally {
      setGuardando(false);
    }
  }

  function abrirEntrega() {
    setFechaNueva(pedido?.entrega || "");
    setHojaEntrega(true);
  }

  async function guardarEntrega() {
    // fechaNueva vacía = quitar la fecha.
    if (!pedido) return;
    setGuardando(true);
    try {
      const respuesta = await accionAdmin("admin_pedido_entrega", {
        pedido: pedido.pedido,
        fecha: fechaNueva,
      });
      setDatos({ pedido: respuesta.pedido });
      avisar("Fecha de entrega actualizada");
      setHojaEntrega(false);
    } catch (errorAccion) {
      avisar(
        errorAccion instanceof Error ? errorAccion.message : "No se pudo guardar.",
        "error"
      );
    } finally {
      setGuardando(false);
    }
  }

  const volver = (
    <Link
      href="/admin/todos"
      className="-ml-2 mb-2 inline-flex h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-bold text-[var(--text-muted)] transition hover:text-[var(--text-main)]"
    >
      <ArrowLeft size={17} />
      Maquetas
    </Link>
  );

  if (cargando) {
    return (
      <>
        {volver}
        <Esqueleto filas={6} />
      </>
    );
  }

  if (!pedido) {
    return (
      <>
        {volver}
        <CajaError
          mensaje={error || "No se encontró el pedido."}
          onReintentar={recargar}
        />
      </>
    );
  }

  const cancelado = estaCancelado(pedido.estado);
  const paso = proximoPaso(pedido);
  // El WhatsApp abre con el mensaje de la etapa (por si el correo le llegó a spam).
  const textoEtapa = mensajeWhatsapp(
    { estado: pedido.estado, nombre: pedido.nombre, pedido: pedido.pedido, email: pedido.email, codigo: pedido.codigo },
    plantillasWhatsapp
  );
  // El botón verde: el saludo de siempre. El aviso de la etapa va en «Avisar por WhatsApp».
  const whatsapp = linkWhatsapp(
    pedido.whatsapp || pedido.telefonoCuenta || "",
    `Hola ${pedido.nombre}, te escribo por tu pedido ${pedido.pedido} de Kint 3D`
  );
  const whatsappEtapa = textoEtapa ? linkWhatsapp(pedido.whatsapp || pedido.telefonoCuenta || "", textoEtapa) : "";
  const etapaWhatsapp = ETAPAS_WHATSAPP[pedido.estado];
  // revisarEstados saltea los pedidos sin email.
  const avisoPendiente =
    !cancelado &&
    Boolean(pedido.email) &&
    pedido.estado !== pedido.notificado &&
    pedido.estado !== "Método de pago seleccionado";
  const vencida = entregaVencida(pedido.entrega, pedido.estado);
  const pago = pedido.pago;
  const fase = faseEstado(pedido.estado);
  const colorFase = COLOR_FASE[fase];
  const IconoFase =
    {
      nuevo: Inbox,
      presupuestado: FileText,
      esperandoPago: CreditCard,
      pagado: BadgeCheck,
      imprimiendo: Printer,
      terminado: PackageCheck,
      entregado: Truck,
      cancelado: XCircle,
    }[fase] ?? Inbox;

  return (
    <>
      {volver}

      <Encabezado
        titulo={pedido.pedido}
        subtitulo={pedido.fecha ? `Entró el ${fechaHora(pedido.fecha)}` : undefined}
        accion={
          <Boton
            variante="fantasma"
            onClick={recargar}
            cargando={recargando}
            icono={<RefreshCw size={16} />}
            aria-label="Actualizar pedido"
            className="w-11 px-0"
          />
        }
      />

      {/* Urgente: franja roja arriba de todo para que no se pase */}
      {pedido.prioritario && pedido.estado !== "Entregado" && (
        <div className="mb-3 flex items-center gap-3 rounded-2xl bg-red-600 px-4 py-3 text-white shadow-[0_10px_30px_-12px_rgba(220,38,38,0.8)]">
          <MarcaUrgente className="bg-white/20" />
          <p className="text-sm font-bold">
            Pedido urgente{pedido.entrega ? ` · lo quiere para el ${fechaDia(pedido.entrega)} (${textoDiasHasta(pedido.entrega)})` : ""}
          </p>
        </div>
      )}

      {/* Cliente: tarjeta con el color de la fase del pedido (violeta del lado derecho si es de un curso) */}
      <div
        className="relative overflow-hidden rounded-3xl border p-5 shadow-[var(--shadow-soft)]"
        style={{
          borderColor: pedido.prioritario ? "rgb(220 38 38 / 0.7)" : `${colorFase}66`,
          background: pedido.codigoEspecial
            ? `radial-gradient(120% 140% at 0% 0%, ${colorFase}38 0%, transparent 55%), linear-gradient(270deg, rgba(139,92,246,0.22) 0%, rgba(139,92,246,0.06) 40%, transparent 70%), var(--kint-panel)`
            : `radial-gradient(120% 140% at 0% 0%, ${colorFase}38 0%, transparent 55%), radial-gradient(80% 80% at 100% 100%, ${colorFase}1f 0%, transparent 60%), var(--kint-panel)`,
        }}
      >
        {pedido.codigoEspecial && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-2 bg-violet-600" />}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black text-white shadow"
                style={{ background: colorFase }}
              >
                <IconoFase size={13} strokeWidth={2.6} />
                {textoEstado(pedido.estado)}
              </span>
              {pedido.prioritario && <MarcaUrgente className="px-2 py-1 text-[11px]" />}
              {pedido.codigoEspecial && <MarcaEspecial codigo={pedido.codigoEspecial} className="px-2 py-1 text-[11px]" />}
            </div>
            {/* Tocando el nombre: la ficha (cuándo llegó, presupuestó, pagó, cuánto…) y el dinero a favor */}
            <button
              type="button"
              onClick={() => setFicha(true)}
              className="group mt-3 flex items-center gap-2 text-left"
              title="Ver la ficha y el dinero a favor"
            >
              <span className="text-2xl font-black leading-tight underline-offset-4 group-hover:underline sm:text-3xl">{pedido.nombre || "Sin nombre"}</span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--kint-panel-border)] px-2.5 py-1 text-[11px] font-black text-[var(--text-muted)] group-hover:border-emerald-500 group-hover:text-emerald-600">
                <Info size={13} />
                Ficha
              </span>
            </button>
            <FichaCliente pedido={pedido} abierta={ficha} onCerrar={() => setFicha(false)} />
            {pedido.email && (
              <a
                href={`mailto:${pedido.email}`}
                className="mt-0.5 block break-all text-sm font-semibold text-[var(--text-muted)] underline-offset-2 hover:text-[var(--text-main)] hover:underline"
              >
                {pedido.email}
              </a>
            )}
            {/* Celular: se puede cambiar (pedido y cuenta) */}
            <EditarCelular pedido={pedido} onActualizado={(actualizado) => setDatos({ pedido: actualizado })} />
          </div>
          {pago && pago.precioFinal > 0 && (
            <div className="shrink-0 text-right">
              {(() => {
                // Con seña: arriba lo que te tienen que pagar ahora (la seña, o el saldo si la seña ya está paga).
                const situacion = situacionPago(pedido);
                const conSena = /^seña/i.test(pago.modalidad || "") && pago.importe > 0 && pago.importe < pago.precioFinal && situacion?.tipo !== "pagado";
                if (!conSena)
                  return (
                    <>
                      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--text-muted)]">Precio</p>
                      <p className="text-3xl font-black tabular-nums leading-none">{pesos(pago.precioFinal)}</p>
                    </>
                  );
                return (
                  <>
                    <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--text-muted)]">
                      {pago.confirmado ? "Falta el saldo" : "Seña"}
                    </p>
                    <p className="text-3xl font-black tabular-nums leading-none">{pesos(pago.confirmado ? pago.saldoPendiente : pago.importe)}</p>
                    <p className="mt-1 text-xs font-bold text-[var(--text-muted)]">Total {pesos(pago.precioFinal)}</p>
                    {/* Lo que ya te pagó (la seña), en verde */}
                    {pago.confirmado && (
                      <p className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                        Pagó {pesos(Math.max(0, pago.precioFinal - pago.saldoPendiente))}
                      </p>
                    )}
                  </>
                );
              })()}
              {situacionPago(pedido) && (
                <Chip tono={situacionPago(pedido)!.tono} className="mt-1.5">
                  {situacionPago(pedido)!.texto}
                </Chip>
              )}
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#25d366] px-4 text-sm font-black text-white shadow-[0_8px_20px_rgba(37,211,102,0.3)] transition hover:brightness-105 active:scale-[0.98]"
            >
              <MessageCircle size={17} />
              WhatsApp
            </a>
          ) : (
            <span className={`${claseEnlaceBoton} cursor-not-allowed opacity-50`} aria-disabled="true">
              <MessageCircle size={16} />
              Sin celular
            </span>
          )}
          {pedido.email ? (
            <a href={`mailto:${pedido.email}`} className={claseEnlaceBoton}>
              <Mail size={16} />
              Correo
            </a>
          ) : (
            <span className={`${claseEnlaceBoton} cursor-not-allowed opacity-50`} aria-disabled="true">
              <Mail size={16} />
              Sin correo
            </span>
          )}
        </div>
      </div>

        {/* Para no olvidarse: además de la maqueta pidió (y paga) monos u otros productos */}
        {(pedido.extras?.length ?? 0) > 0 && !cancelado && (
          <div className="mt-3 flex items-start gap-3 rounded-2xl border-2 border-amber-500/50 bg-amber-500/10 px-4 py-3">
            <ShoppingBag size={20} className="mt-0.5 shrink-0 text-amber-600" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black text-amber-800 dark:text-amber-300">Además de la maqueta pidió:</p>
              <ul className="mt-0.5 space-y-0.5 text-sm font-bold">
                {pedido.extras!.map((extra, indice) => (
                  <li key={`${extra.producto}-${extra.cadena}-${indice}`}>
                    {/monos?/i.test(extra.producto) && !/1\s*[:/]\s*\d+/.test(extra.producto)
                      ? `${extra.cantidad} monos ${extra.cadena}`
                      : `${extra.cantidad} × ${extra.producto}${extra.cadena ? ` (${extra.cadena})` : ""}`}
                    <span className="ml-1.5 font-semibold text-[var(--text-muted)]">{pesos(extra.subtotal)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">Imprimilos junto con la maqueta: ya están en el precio.</p>
            </div>
          </div>
        )}

        {/* Avisar por WhatsApp lo que dice el correo (muchos van a spam). */}
        {whatsappEtapa && etapaWhatsapp && !cancelado && (
          <a
            href={whatsappEtapa}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center gap-3 rounded-xl border border-[#25d366]/50 bg-[#25d366]/10 px-3 py-2.5 transition hover:bg-[#25d366]/15"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-white">
              <MessageCircle size={17} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-black">Avisar por WhatsApp: {etapaWhatsapp.titulo.toLowerCase()}</span>
              <span className="block truncate text-xs text-[var(--text-muted)]">{textoEtapa}</span>
            </span>
          </a>
        )}

        {pedido.codigo && (
          <button
            type="button"
            onClick={() => void copiarSeguimiento()}
            className={`${claseEnlaceBoton} mt-2 w-full`}
          >
            <Link2 size={16} />
            Copiar link de seguimiento
          </button>
        )}

        {!cancelado && pedido.estado !== "Entregado" && (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" onClick={abrirCorreo} className={claseEnlaceBoton}>
              <PenLine size={16} />
              Cambiar correo
            </button>
            <button
              type="button"
              onClick={pedirReenvio}
              disabled={!pedido.email || !ETAPAS_REENVIABLES.includes(pedido.estado)}
              title={ETAPAS_REENVIABLES.includes(pedido.estado) ? undefined : "En esta etapa no hay correo para reenviar"}
              className={`${claseEnlaceBoton} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <Send size={16} />
              Reenviar correo
            </button>
          </div>
        )}

      <div className="mt-3">
        <ProgresoEstados estado={pedido.estado} />
      </div>

      {avisoPendiente && (
        <div className="mt-3 flex gap-3 rounded-2xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm text-sky-800 dark:text-sky-200">
          <BellRing size={17} className="mt-0.5 shrink-0" />
          <p>
            El cliente todavía no recibió el aviso de «{pedido.estado}». Se le
            manda en la próxima revisión automática.
          </p>
        </div>
      )}

      {/* Próximo paso */}
      {!cancelado && (
        <>
          <TituloSeccion icono={<Zap size={14} />} color={colorFase}>Próximo paso</TituloSeccion>
          <div style={{ ["--fase" as string]: colorFase }}>
          <Tarjeta
            className="space-y-3 px-4 py-4"
            color="border-[color-mix(in_srgb,var(--fase)_45%,transparent)] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--fase)_14%,var(--kint-panel)),var(--kint-panel))]"
          >
            {pedido.estado === "En impresión" && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  {[0, 1].map((lugar) => {
                    const numeroFoto = pedido.pedido.match(/(\d+)$/)?.[1].replace(/^0+(?=\d)/, "") ?? pedido.pedido;
                    return (
                      <div key={lugar} className="relative">
                        <label className="block cursor-pointer overflow-hidden rounded-xl border-2 border-dashed border-[color-mix(in_srgb,var(--fase)_55%,transparent)] bg-[var(--kint-panel-soft)] text-sm font-bold text-[var(--text-muted)] transition hover:text-[var(--text-main)]">
                          {vistasFoto[lugar] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={vistasFoto[lugar]} alt={`Foto final ${lugar + 1} elegida`} className="aspect-[4/3] w-full object-cover" />
                          ) : (
                            <span className="flex aspect-[4/3] flex-col items-center justify-center gap-1.5 px-3 py-4 text-center">
                              <ImagePlus size={24} />
                              {lugar === 0 ? "Foto final" : "Segunda foto (opcional)"}
                              <span className="text-[11px] font-semibold">
                                Se guarda como «{numeroFoto}{lugar === 0 ? "" : "-2"}.jpg»
                              </span>
                            </span>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            multiple={lugar === 0}
                            className="sr-only"
                            disabled={subiendoFoto}
                            onChange={(evento) => {
                              const archivos = Array.from(evento.target.files ?? []);
                              evento.target.value = "";
                              elegirFotos(lugar, archivos);
                            }}
                          />
                        </label>
                        {vistasFoto[lugar] && !subiendoFoto && (
                          <button
                            type="button"
                            onClick={() => quitarFoto(lugar)}
                            aria-label={`Quitar la foto ${lugar + 1}`}
                            className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-sm font-black text-white"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-[var(--text-muted)]">El correo de «Terminado» lleva las fotos que elijas (una o dos).</p>
                <Boton
                  variante="principal"
                  tamano="grande"
                  className="w-full"
                  icono={<Send size={17} />}
                  disabled={!fotosNuevas.some(Boolean)}
                  cargando={subiendoFoto}
                  onClick={enviarFotoFinal}
                >
                  {fotosNuevas.filter(Boolean).length === 2 ? "Enviar fotos" : "Enviar foto"} y marcar como terminado
                </Boton>
              </div>
            )}
            {paso.tipo === "estado" && pedido.estado !== "En impresión" && (
              <Boton
                variante="principal"
                tamano="grande"
                className="w-full"
                icono={<ArrowRight size={17} />}
                onClick={() => pedirEstado(paso.estado)}
              >
                {paso.texto}
              </Boton>
            )}
            {paso.tipo === "pago" && (
              <Boton
                variante="exito"
                tamano="grande"
                className="w-full"
                icono={<CheckCircle2 size={17} />}
                onClick={pedirConfirmarPago}
              >
                {/^seña/i.test(pedido.pago?.modalidad || "") && !pedido.pago?.confirmado ? "Confirmar seña" : "Confirmar pago"}
              </Boton>
            )}
            {paso.tipo === "info" && (
              <p className="flex gap-2.5 text-sm text-[var(--text-muted)]">
                <Info size={17} className="mt-0.5 shrink-0" />
                {paso.texto}
              </p>
            )}
            <Boton className="w-full" onClick={() => setHojaEstado(true)}>
              Cambiar estado
            </Boton>
          </Tarjeta>
          </div>
        </>
      )}

      {/* Datos del pedido: en cuadritos */}
      <TituloSeccion icono={<ClipboardList size={14} />} color="#38bdf8">
        Datos del pedido
      </TituloSeccion>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <CuadroDato icono={<CalendarDays size={16} />} color="#fbbf24" titulo="Entrega">
          {pedido.entrega ? (
            <span className={vencida ? "text-red-600 dark:text-red-400" : ""}>
              {fechaDia(pedido.entrega)}
              {pedido.estado !== "Entregado" && !cancelado && (
                <span className="block text-xs font-semibold text-[var(--text-muted)]">
                  {textoDiasHasta(pedido.entrega)}
                </span>
              )}
            </span>
          ) : (
            <span className="text-[var(--text-muted)]">Sin fecha</span>
          )}
          {!cancelado && (
            <button
              type="button"
              onClick={abrirEntrega}
              className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-black text-[var(--blue-main)] hover:underline dark:text-sky-300"
            >
              <Pencil size={11} />
              Cambiar
            </button>
          )}
        </CuadroDato>
        <CuadroDato icono={<Ruler size={16} />} color="#38bdf8" titulo="Escala">
          {pedido.escala || "—"}
        </CuadroDato>
        <CuadroDato icono={<Palette size={16} />} color="#f472b6" titulo="Colores">
          {pedido.color ? (
            <span className="flex flex-wrap gap-x-2 gap-y-1">
              {(
                pedido.colores ??
                pedido.color.split(/\s*,\s*/).filter(Boolean).map((nombre) => ({ nombre, visible: nombre, hex: "" }))
              ).map((color) => (
                <span key={color.nombre} className="inline-flex items-center gap-1">
                  <span
                    className="h-3 w-3 rounded-full ring-1 ring-black/20 dark:ring-white/25"
                    style={{ background: color.hex || colorFilamento(color.nombre) }}
                  />
                  {color.visible}
                </span>
              ))}
            </span>
          ) : (
            "—"
          )}
        </CuadroDato>
        <CuadroDato icono={<Puzzle size={16} />} color="#a78bfa" titulo="Armado">
          {/^s[ií]/i.test(pedido.armado) ? "Sí, armado" : pedido.armado ? "No" : "—"}
        </CuadroDato>
        <CuadroDato icono={<CircleDot size={16} />} color="#fb923c" titulo="Boquilla">
          {pedido.boquilla || "—"}
        </CuadroDato>
        {/^s[ií]/i.test(pedido.alisado) && (
          <CuadroDato icono={<Sparkles size={16} />} color="#34d399" titulo="Alisado">
            Sí
          </CuadroDato>
        )}
        {(pedido.codigoDescuento || pedido.descuento > 0) && (
          <CuadroDato icono={<Percent size={16} />} color="#10b981" titulo="Descuento">
            {pedido.codigoDescuento && <span className="font-mono">{pedido.codigoDescuento}</span>}
            {pedido.codigoDescuento && pedido.descuento > 0 && " · "}
            {pedido.descuento > 0 && `${pedido.descuento}%`}
          </CuadroDato>
        )}
      </div>
      {pedido.comentarios && (
        <div className="mt-2.5 rounded-2xl border-l-4 border-sky-400/70 bg-[var(--kint-panel)] px-4 py-3 shadow-[var(--shadow-soft)]">
          <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)]">
            <Quote size={12} />
            Comentarios del cliente
          </p>
          <p className="mt-1 whitespace-pre-line break-words text-sm">{pedido.comentarios}</p>
        </div>
      )}

      {/* Archivos y presupuesto: el orden en que trabaja el dueño. */}
      <TituloSeccion icono={<Paperclip size={14} />} color="#94a3b8">
        Archivos{pedido.archivos.length > 0 ? ` (${pedido.archivos.length})` : ""}
      </TituloSeccion>
      <SeccionArchivos archivos={pedido.archivos} />

      <TituloSeccion icono={<Calculator size={14} />} color="#8b5cf6">Presupuesto</TituloSeccion>
      <SeccionPresupuesto
        pedido={pedido}
        onActualizado={(actualizado) => setDatos({ pedido: actualizado })}
        onEnviar={() => pedirEstado("Presupuestado")}
      />

      <TituloSeccion icono={<ShoppingBag size={14} />} color="#f87171">Productos de la tienda</TituloSeccion>
      <ExtrasPedidoAdmin pedido={pedido.pedido} extras={pedido.extras ?? []} onGuardado={recargar} />

      {/* Cobrar algo más (pieza olvidada…) aunque ya esté pago, sin otro pedido. */}
      <TituloSeccion icono={<ReceiptText size={14} />} color="#f59e0b">Cobros extra</TituloSeccion>
      <CobrosExtraAdmin
        pedido={pedido.pedido}
        nombre={pedido.nombre}
        telefono={pedido.whatsapp || pedido.telefonoCuenta || ""}
        codigo={pedido.codigo}
      />

      {/* Pago */}
      <TituloSeccion icono={<Wallet size={14} />} color="#10b981">Pago</TituloSeccion>
      {pago ? (
        <Tarjeta>
          <dl className="divide-y divide-[var(--kint-panel-border)]">
            <FilaDato etiqueta="Método">{pago.metodo || "Sin seleccionar"}</FilaDato>
            {pago.estado && <FilaDato etiqueta="Estado">{pago.estado}</FilaDato>}
            {pago.modalidad && (
              <FilaDato etiqueta="Modalidad">{pago.modalidad}</FilaDato>
            )}
            <FilaDato etiqueta={/^seña/i.test(pago.modalidad || "") ? "Seña (paga primero)" : "Importe"}>{pesos(pago.importe)}</FilaDato>
            {(pago.saldoPendiente > 0 || pago.comprobanteSaldo) && (
              <FilaDato etiqueta="Saldo">
                {pesos(pago.saldoPendiente)}
                {pago.saldoConfirmado && (
                  <span className="text-emerald-700 dark:text-emerald-300"> · cobrado</span>
                )}
              </FilaDato>
            )}
            <FilaDato etiqueta="Precio final">
              {pago.precioOriginal > 0 && pago.precioOriginal !== pago.precioFinal && (
                <span className="mr-1.5 text-xs font-normal text-[var(--text-muted)] line-through">
                  {pesos(pago.precioOriginal)}
                </span>
              )}
              <span className="font-black">{pesos(pago.precioFinal)}</span>
            </FilaDato>
          </dl>

          <div className="space-y-3 border-t border-[var(--kint-panel-border)] px-4 py-4">
            <EstadoComprobante
              titulo="Comprobante de pago"
              link={pago.comprobante}
              confirmado={pago.confirmado}
              accion={
                pago.comprobante && !pago.confirmado ? (
                  <Boton
                    variante="exito"
                    className="w-full"
                    icono={<CheckCircle2 size={16} />}
                    onClick={pedirConfirmarPago}
                  >
                    {/^seña/i.test(pedido.pago?.modalidad || "") && !pedido.pago?.confirmado ? "Confirmar seña" : "Confirmar pago"}
                  </Boton>
                ) : null
              }
            />
            {(pago.comprobanteSaldo || pago.saldoPendiente > 0) && (
              <EstadoComprobante
                titulo="Comprobante del saldo"
                link={pago.comprobanteSaldo}
                confirmado={pago.saldoConfirmado}
                accion={
                  pago.comprobanteSaldo && !pago.saldoConfirmado ? (
                    <Boton
                      variante="exito"
                      className="w-full"
                      icono={<CheckCircle2 size={16} />}
                      onClick={pedirConfirmarSaldo}
                    >
                      Confirmar saldo
                    </Boton>
                  ) : null
                }
              />
            )}
            {/* Pagó en efectivo o mandó el comprobante por WhatsApp */}
            {pedido.estado !== "❌❌❌" && (
              <YaPagoAdmin pedido={pedido} onActualizado={(actualizado) => setDatos({ pedido: actualizado })} />
            )}
          </div>
        </Tarjeta>
      ) : (
        <Tarjeta className="px-4 py-4 text-sm text-[var(--text-muted)]">
          Todavía no hay datos de pago: el cliente no eligió presupuesto.
        </Tarjeta>
      )}


      {pedido.fotoFinal && (
        <>
          <TituloSeccion icono={<Images size={14} />} color="#f472b6">Foto final</TituloSeccion>
          <FotoFinal link={pedido.fotoFinal} />
        </>
      )}

      {pedido.historial.length > 0 && (
        <>
          <TituloSeccion icono={<History size={14} />} color="#94a3b8">Historial</TituloSeccion>
          <Historial lineas={pedido.historial} />
        </>
      )}

      {pedido.estado !== "❌❌❌" && (
        <button
          type="button"
          onClick={() => setPidiendoCancelar(true)}
          className="mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-red-600/40 text-sm font-bold text-red-600 transition hover:bg-red-600 hover:text-white dark:text-red-400"
        >
          <Trash2 size={16} />
          Cancelar y borrar pedido
        </button>
      )}

      <DialogoConfirmar
        abierto={pidiendoCancelar}
        titulo={`Cancelar ${pedido.pedido}`}
        peligro
        cargando={cancelando}
        textoConfirmar="Sí, cancelar"
        mensaje={
          <div className="space-y-2">
            <p>
              Es lo mismo que elegir <strong>❌❌❌</strong> en la hoja: se borran
              sus archivos, presupuestos, pagos y gestión, y el número{" "}
              <strong>{pedido.pedido}</strong> queda libre para otro cliente.
            </p>
            <p>No se le manda correo al cliente. No se puede deshacer.</p>
          </div>
        }
        onConfirmar={cancelarPedido}
        onCancelar={() => setPidiendoCancelar(false)}
      />

      {/* Cambiar estado */}
      <Hoja
        abierta={hojaEstado}
        onCerrar={() => setHojaEstado(false)}
        titulo="Cambiar estado"
      >
        <p className="mb-3 text-sm text-[var(--text-muted)]">
          Elegí el nuevo estado. Para adelante, al cliente le llega el correo
          correspondiente. Para atrás (si lo cambiaste sin querer) no se le avisa nada.
        </p>
        <ul className="space-y-2">
          {ESTADOS_PEDIDO_EDITABLES.map((estado) => {
            const esActual = estado === pedido.estado;
            const sinPresupuestos =
              estado === "Presupuestado" && !tienePresupuestos(pedido);
            const atras = vaHaciaAtras(pedido, estado);
            // Entregado ya sumó puntos y mandó el agradecimiento: de ahí no se vuelve.
            const yaEntregado = atras && pedido.estado === "Entregado";
            const saltea = salteaPresupuesto(pedido, estado);
            return (
              <li key={estado}>
                <button
                  type="button"
                  disabled={esActual || sinPresupuestos || yaEntregado}
                  onClick={() => pedirEstado(estado)}
                  className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition disabled:cursor-not-allowed ${
                    esActual
                      ? "border-[var(--kint-selected-border)] bg-[var(--kint-selected-bg)]"
                      : "border-[var(--kint-panel-border)] hover:border-[var(--kint-selected-border)] disabled:opacity-50"
                  }`}
                >
                  <Chip tono={tonoEstado(estado)}>{estado}</Chip>
                  <span className="min-w-0 flex-1 text-xs text-[var(--text-muted)]">
                    {esActual ? (
                      "Estado actual"
                    ) : yaEntregado ? (
                      "Ya entregado: no se vuelve atrás"
                    ) : sinPresupuestos && !atras ? (
                      "Primero cargá los presupuestos"
                    ) : sinPresupuestos ? (
                      "No tiene presupuestos cargados"
                    ) : atras ? (
                      "↩ Volver, sin avisar al cliente"
                    ) : saltea ? (
                      <span className="font-bold text-red-600 dark:text-red-400">
                        Todavía no está presupuestado
                      </span>
                    ) : (
                      ""
                    )}
                  </span>
                  {!esActual && !sinPresupuestos && !yaEntregado && (
                    <ArrowRight size={16} className="shrink-0 text-[var(--text-muted)]" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </Hoja>

      {/* Cambiar el correo del cliente */}
      <Hoja
        abierta={hojaCorreo}
        onCerrar={() => {
          if (!guardando) setHojaCorreo(false);
        }}
        titulo="Correo del cliente"
        pie={
          <div className="grid grid-cols-2 gap-3">
            <Boton onClick={() => setHojaCorreo(false)} disabled={guardando}>
              Cancelar
            </Boton>
            <Boton
              variante="principal"
              onClick={guardarCorreo}
              cargando={guardando}
              disabled={!correoNuevo.trim() || correoNuevo.trim().toLowerCase() === (pedido.email || "").toLowerCase()}
            >
              Guardar
            </Boton>
          </div>
        }
      >
        <Campo etiqueta="Correo nuevo" ayuda="Por si lo escribió mal. Con este correo también consulta su pedido.">
          <input
            type="email"
            inputMode="email"
            autoComplete="off"
            value={correoNuevo}
            onChange={(evento) => setCorreoNuevo(evento.target.value)}
            className={`${claseInput} h-12`}
          />
        </Campo>
        {ETAPAS_REENVIABLES.includes(pedido.estado) && (
          <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm text-[var(--text-main)]">
            <input
              type="checkbox"
              checked={reenviarAlCambiar}
              onChange={(evento) => setReenviarAlCambiar(evento.target.checked)}
              className="mt-0.5 h-5 w-5 accent-[var(--kint-selected-border)]"
            />
            <span>
              Mandarle el correo de «{pedido.estado}» al correo nuevo
              {pedido.estado === "Presupuestado" ? " (con las opciones del presupuesto)" : ""}.
            </span>
          </label>
        )}
      </Hoja>

      {/* Fecha de entrega */}
      <Hoja
        abierta={hojaEntrega}
        onCerrar={() => {
          if (!guardando) setHojaEntrega(false);
        }}
        titulo="Fecha de entrega"
        pie={
          <div className="grid grid-cols-2 gap-3">
            <Boton onClick={() => setHojaEntrega(false)} disabled={guardando}>
              Cancelar
            </Boton>
            <Boton
              variante="principal"
              onClick={guardarEntrega}
              cargando={guardando}
              disabled={fechaNueva === pedido.entrega}
            >
              Guardar
            </Boton>
          </div>
        }
      >
        <Campo
          etiqueta="Nueva fecha"
          ayuda={
            fechaNueva ? (
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={12} />
                {fechaDia(fechaNueva)} · {textoDiasHasta(fechaNueva)}
              </span>
            ) : (
              "Elegí el día en que se entrega el pedido."
            )
          }
        >
          <input
            type="date"
            value={fechaNueva}
            onChange={(evento) => setFechaNueva(evento.target.value)}
            className={`${claseInput} h-12`}
          />
        </Campo>

        {fechaNueva && (
          <button
            type="button"
            onClick={() => setFechaNueva("")}
            className="mt-3 h-11 text-sm font-bold text-red-600 underline-offset-4 hover:underline dark:text-red-400"
          >
            Quitar la fecha
          </button>
        )}
      </Hoja>

      <DialogoConfirmar
        abierto={Boolean(confirmacion)}
        titulo={confirmacion?.titulo ?? ""}
        mensaje={confirmacion?.mensaje}
        textoConfirmar={confirmacion?.textoConfirmar}
        peligro={confirmacion?.peligro}
        cargando={guardando}
        onConfirmar={confirmar}
        onCancelar={() => setConfirmacion(null)}
      />
    </>
  );
}

function EstadoComprobante({
  titulo,
  link,
  confirmado,
  accion,
}: {
  titulo: string;
  link: string;
  confirmado: boolean;
  accion: ReactNode;
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-[var(--text-muted)]">{titulo}</span>
        {confirmado ? (
          <Chip tono="verde">
            <CheckCircle2 size={11} aria-hidden />
            Confirmado
          </Chip>
        ) : link ? (
          <Chip tono="ambar">
            <ReceiptText size={11} aria-hidden />
            Por validar
          </Chip>
        ) : (
          <Chip>
            <Clock size={11} aria-hidden />
            Sin comprobante
          </Chip>
        )}
      </div>
      {(link || accion) && (
        <div className="grid gap-2 sm:grid-cols-2">
          {link && (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className={claseEnlaceBoton}
            >
              <ExternalLink size={16} />
              Ver comprobante
            </a>
          )}
          {accion}
        </div>
      )}
    </div>
  );
}

/* Dato del pedido en un cuadrito con ícono de color. */
function CuadroDato({
  icono,
  color,
  titulo,
  children,
}: {
  icono: ReactNode;
  color: string;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-[var(--kint-panel-border)] bg-[var(--kint-panel)] p-3.5 shadow-[var(--shadow-soft)]">
      <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.12em] text-[var(--text-muted)]">
        <span
          className="flex h-7 w-7 items-center justify-center rounded-lg"
          style={{ color, background: `color-mix(in srgb, ${color} 16%, transparent)` }}
        >
          {icono}
        </span>
        {titulo}
      </p>
      <div className="mt-2 break-words text-sm font-black">{children}</div>
    </div>
  );
}
