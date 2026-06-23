"use client";

import { useCallback, useEffect, useState } from "react";
import { getUserActivity, cancelActivity } from "@/lib/api/activity";
import { completeEvent } from "@/lib/api/events";
import type { UserActivity, CancelType } from "@/lib/types";

const EMPTY: UserActivity = { voluntariado: [], donaciones: [], solicitudes: [] };

/**
 * Carga la actividad del usuario (voluntariados, donaciones, solicitudes) y
 * expone las acciones de cancelar / completar. Reúne la lógica repetida del
 * hub y del panel de donante.
 */
export function useUserActivity(userId: string | undefined) {
  const [activity, setActivity] = useState<UserActivity>(EMPTY);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const data = await getUserActivity(userId);
      setActivity({
        voluntariado: data.voluntariado ?? [],
        donaciones: data.donaciones ?? [],
        solicitudes: data.solicitudes ?? [],
      });
    } catch (e) {
      console.error(e);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const cancel = useCallback(
    async (itemId: string, tipo: CancelType) => {
      if (!userId) return;
      if (!confirm("¿Seguro que quieres cancelar esta actividad?")) return;
      try {
        await cancelActivity(userId, itemId, tipo);
        alert("Actividad cancelada.");
        await refresh();
      } catch {
        alert("Error al cancelar");
      }
    },
    [userId, refresh],
  );

  const complete = useCallback(
    async (idEvento: string) => {
      if (!confirm("¿Confirmar que esta tarea/paquete ha sido finalizada correctamente?"))
        return;
      try {
        await completeEvent(idEvento);
        await refresh();
      } catch {
        alert("Error al actualizar el estado.");
      }
    },
    [refresh],
  );

  return { activity, refresh, cancel, complete };
}
