import { fetchJson } from "./client";
import type { UserActivity, CancelType } from "@/lib/types";

export const getUserActivity = (id: string) =>
  fetchJson<UserActivity>(`/api/user/activity/${id}`);

export const cancelActivity = (
  user_id: string,
  item_id: string,
  tipo: CancelType,
) =>
  fetchJson<{ status: string; message: string }>("/api/user/activity/cancel", {
    method: "POST",
    body: { user_id, item_id, tipo },
  });
