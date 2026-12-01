/*
 * Página pausada: ¿este código deja pasar a /cotizar? (Pausa_Kint3D.js)
 * POST { codigo } → { ok, valido }. La lista de códigos nunca llega a la web.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { codigo?: string };
    const codigo = String(body.codigo || "").trim().slice(0, 40);
    if (!codigo) return Response.json({ ok: true, valido: false });
    const respuesta = await fetch(
      `${process.env.GOOGLE_APPS_SCRIPT_URL}?tipo=pausa_codigo&codigo=${encodeURIComponent(codigo)}`,
      { cache: "no-store", redirect: "follow" }
    );
    const data = JSON.parse(await respuesta.text());
    return Response.json({ ok: Boolean(data.ok), valido: Boolean(data.valido) });
  } catch {
    return Response.json({ ok: false, valido: false, error: "No se pudo revisar el código. Probá de nuevo." });
  }
}
