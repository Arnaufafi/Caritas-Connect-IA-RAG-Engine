import { supabase } from "@/lib/supabase";
import type { UserActivity, CancelType } from "@/lib/types";

export async function getUserActivity(id: string): Promise<UserActivity> {
  const { data, error } = await supabase.rpc("get_user_activity", { p_user_id: id });
  if (error) throw error;
  return (data ?? { voluntariado: [], donaciones: [], solicitudes: [] }) as UserActivity;
}

export async function cancelActivity(item_id: string, tipo: CancelType) {
  if (tipo === "voluntariado") {
    const { error } = await supabase
      .from("inscripciones_voluntariado").delete().eq("id_inscripcion", item_id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("eventos").delete().eq("id_evento", item_id);
    if (error) throw error;
  }
  return { status: "success", message: "Cancelado" };
}
