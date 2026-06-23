/**
 * Datos simulados del panel de administración.
 * TODO (Fase 2): sustituir por datos reales del backend / Supabase
 * (usuarios, solicitudes pendientes y métricas).
 */
export interface AdminUser {
  id: string;
  email: string;
  rol: string[];
  estado: "activo" | "pendiente";
  fecha_registro: string;
  actividad: number;
  fiabilidad: number;
}

export const MOCK_ADMIN_USERS: AdminUser[] = [
  {
    id: "1",
    email: "juan@example.com",
    rol: ["Voluntario"],
    estado: "activo",
    fecha_registro: "2026-01-15",
    actividad: 3,
    fiabilidad: 92,
  },
  {
    id: "2",
    email: "maria@example.com",
    rol: ["Donante"],
    estado: "activo",
    fecha_registro: "2026-02-01",
    actividad: 1,
    fiabilidad: 85,
  },
  {
    id: "3",
    email: "carlos@example.com",
    rol: ["Beneficiario"],
    estado: "pendiente",
    fecha_registro: "2026-03-10",
    actividad: 0,
    fiabilidad: 0,
  },
  {
    id: "4",
    email: "ana@example.com",
    rol: ["Voluntario", "Donante"],
    estado: "activo",
    fecha_registro: "2025-12-20",
    actividad: 7,
    fiabilidad: 98,
  },
];
