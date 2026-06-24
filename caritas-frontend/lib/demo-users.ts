/**
 * Usuarios de demostración (del seed) con perfil completo, para que cualquiera
 * pueda ver todos los paneles sin rellenar formularios.
 */
export interface DemoUser {
  email: string;
  nombre: string;
  rol: "Voluntario" | "Donante" | "Beneficiario";
  emoji: string;
  descripcion: string;
}

export const DEMO_USERS: DemoUser[] = [
  {
    email: "pau@caritas.org",
    nombre: "Pau",
    rol: "Voluntario",
    emoji: "🙋‍♂️",
    descripcion:
      "Estudiante de 21 años en Tarragona, habla idiomas. Mira el panel de voluntario: recomendaciones de IA, mapa y búsqueda por voz.",
  },
  {
    email: "info@hotelsol.com",
    nombre: "Hotel Sol Salou",
    rol: "Donante",
    emoji: "🏨",
    descripcion:
      "Empresa hotelera de Salou que dona muebles y textil. Mira el panel de donante: campañas afines y seguimiento de recogidas.",
  },
  {
    email: "familia1@caritas.org",
    nombre: "Familia (madre + 2 hijos)",
    rol: "Beneficiario",
    emoji: "👩‍👧‍👦",
    descripcion:
      "Madre soltera con dos hijos en situación de necesidad. Mira el panel de beneficiario: recursos del almacén y servicios asignados por IA.",
  },
];
