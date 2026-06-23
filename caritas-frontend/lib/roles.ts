import type { Role, RoleId } from "@/lib/types";

/** Mapa rol-interno → nombre mostrado / guardado en `user.rol`. */
export const ROLE_NAMES: Record<RoleId, Role> = {
  volunteer: "Voluntario",
  donor: "Donante",
  beneficiary: "Beneficiario",
};
