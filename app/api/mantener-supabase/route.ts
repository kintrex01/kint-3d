import { createClient } from "@supabase/supabase-js";

/*
 * Supabase (plan gratis) pausa el proyecto si pasa unos días sin actividad en
 * la base, y ahí dejan de verse todas las fotos (reseñas, galería, filamentos)
 * y no se pueden subir archivos. Vercel llama esta ruta una vez por día
 * (vercel.json › crons) y hace una consulta mínima para mantenerlo activo.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { error } = await supabase.from("embudo_cotizar").select("*", { count: "exact", head: true });
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}
