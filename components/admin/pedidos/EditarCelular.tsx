"use client";

import { useState } from "react";
import { Check, Pencil, Phone, X } from "lucide-react";
import { accionAdmin } from "@/lib/admin-cliente";
import type { PedidoDetalle } from "@/lib/admin-tipos";
import { claseInput, useAvisos } from "@/components/admin/ui";

/*
 * Celular del cliente en el pedido, con lápiz para cambiarlo. Se guarda en
 * el pedido y en su cuenta (si tiene), así WhatsApp y Reparto usan el nuevo.
 */
export function EditarCelular({ pedido, onActualizado }: { pedido: PedidoDetalle; onActualizado: (pedido: PedidoDetalle) => void }) {
  const avisar = useAvisos();
  const actual = pedido.whatsapp || pedido.telefonoCuenta || "";
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(actual);
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    setGuardando(true);
    try {
      const respuesta = await accionAdmin("admin_cliente_telefono", { email: pedido.email, pedido: pedido.pedido, telefono: texto.trim() });
      if (respuesta.pedido) onActualizado(respuesta.pedido);
      avisar(respuesta.aviso);
      setEditando(false);
    } catch (error) {
      avisar(error instanceof Error ? error.message : "No se pudo guardar el celular.", "error");
    } finally {
      setGuardando(false);
    }
  }

  if (!editando) {
    return (
      <button
        type="button"
        onClick={() => {
          setTexto(actual);
          setEditando(true);
        }}
        className="group mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)]"
        title="Cambiar el celular"
      >
        <Phone size={13} />
        {actual || "Sin celular"}
        <Pencil size={12} className="opacity-60 group-hover:opacity-100" />
      </button>
    );
  }

  return (
    <form
      onSubmit={(evento) => {
        evento.preventDefault();
        void guardar();
      }}
      className="mt-1.5 flex items-center gap-1.5"
    >
      <input
        value={texto}
        onChange={(evento) => setTexto(evento.target.value.slice(0, 25))}
        inputMode="tel"
        autoFocus
        placeholder="099 123 456"
        aria-label="Celular"
        className={`${claseInput} h-9 w-40 text-sm`}
      />
      <button
        type="submit"
        disabled={guardando}
        aria-label="Guardar celular"
        className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white disabled:opacity-50"
      >
        <Check size={16} />
      </button>
      <button
        type="button"
        disabled={guardando}
        onClick={() => setEditando(false)}
        aria-label="Cancelar"
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--kint-panel-border)] text-[var(--text-muted)]"
      >
        <X size={16} />
      </button>
    </form>
  );
}
