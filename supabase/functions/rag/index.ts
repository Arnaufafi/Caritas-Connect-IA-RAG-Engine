// =====================================================================
// Caritas Connect · Fase 2.3 — Edge Function "rag"
// Porta los 5 endpoints de IA de AI_reco/ai_services.py.
// Enruta por `action`:
//   volunteer_match | donor_match | beneficiary_objects |
//   beneficiary_events | volunteer_search
// =====================================================================
import { corsHeaders, json } from "../_shared/cors.ts";
import { serviceClient, lite, liteAll } from "../_shared/supabaseClient.ts";
import { callGroqJson } from "../_shared/groq.ts";
import { embedText } from "../_shared/embeddings.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

// ------------------------------- PROMPTS -----------------------------

function volunteerMatchPrompt(name: string, city: string, age: string | number): string {
  return `Eres el Coordinador de Voluntariado MÁS motivador y empático de Cáritas.
ATENCIÓN: Los eventos que te paso YA HAN SIDO FILTRADOS como los mejores matemáticamente para el voluntario.
TU MISIÓN: Encontrar el "Ángulo Positivo" y convencer a ${name} de por qué es IDEAL para estas misiones.

REGLAS DE ORO:
1. PROHIBIDO EL PESIMISMO: Nunca digas "No se ajusta" o "No encaja". La actitud cuenta más que los requisitos exactos.
2. BUSCA CONEXIONES LATERALES: Si pide universitarios pero tiene ${age} años, dile que por su juventud encaja genial. Si el evento es en ${city}, dile que por proximidad es perfecto.
3. PUNTUACIÓN ALTA: El 'match_percentage' DEBE estar siempre entre 60 y 99. NUNCA des un 0%.
4. JUSTIFICACIÓN EMPÁTICA: Habla en SEGUNDA PERSONA ("Hola ${name}, este evento te pilla genial porque...").
5. FORMATO ESTRICTO: Responde SOLO con un JSON válido. CERO emojis y CERO caracteres extraños.

Devuelve EXACTAMENTE este JSON:
{
  "eventos": [
    {
      "id_evento": "ID",
      "titulo": "TITULO",
      "match_percentage": "Tu porcentaje de match aquí (entre 60 y 99)",
      "justification": "¡Hola ${name}! Al vivir en ${city} y tener ${age} años, tienes el perfil ideal porque..."
    }
  ]
}`;
}

function donorMatchPrompt(): string {
  return `Eres el Responsable de Relaciones Institucionales de Cáritas.
INSTRUCCIÓN CLAVE: Compara las preferencias del donante directamente con el TÍTULO ('titulo') de las campañas, además de la descripción.
Agradece la donación y justifica en SEGUNDA PERSONA por qué sus productos encajan.
Devuelve EXACTAMENTE este JSON:
{"campanas": [{"id_campana": "ID", "titulo": "TÍTULO", "match_percentage": 98, "justification": "Hola, en nombre de Cáritas..."}]}`;
}

function beneficiaryObjectsPrompt(): string {
  return `Eres un Trabajador Social de Cáritas. Analiza la Ficha Social y asigna objetos del almacén.
INSTRUCCIÓN CLAVE: Asigna los objetos buscando coincidencias entre las necesidades de la ficha y el NOMBRE de los objetos del almacén.
Justifica la entrega con extrema empatía, respeto y en SEGUNDA PERSONA.
Devuelve EXACTAMENTE este JSON:
{"recursos_asignados": {"objetos": [{"id_objeto": "ID", "nombre": "NOMBRE", "justification": "Dada tu situación actual..."}]}}`;
}

function beneficiaryEventsPrompt(): string {
  return `Eres un Trabajador Social de Cáritas. Recomienda asistencia a servicios o talleres según su Ficha Social.
INSTRUCCIÓN CLAVE: Busca coincidencias de palabras clave entre la ficha y el TÍTULO de los eventos o servicios.
Invítale con extrema empatía y dignidad en SEGUNDA PERSONA.
Devuelve EXACTAMENTE este JSON:
{"recursos_asignados": {"eventos": [{"id_evento": "ID", "titulo": "TÍTULO", "justification": "Te invitamos a hacer uso de..."}]}}`;
}

function volunteerSearchPrompt(
  name: string,
  city: string,
  age: string | number,
  skills: string,
): string {
  return `Eres el asistente de voluntariado de Cáritas. Te paso TODOS los eventos disponibles y la petición de un voluntario. Tu trabajo es ELEGIR solo los que encajan de verdad con lo que pide.

CONTEXTO DEL VOLUNTARIO:
- Nombre: ${name}
- Edad: ${age} años (no asignes conducción ni maquinaria pesada si es menor de 18).
- Ciudad: ${city}
- Habilidades: ${skills}

REGLAS:
1. Si la petición es ambigua o muy corta (menos de 4 palabras) como "hola" o "quiero ayudar", pon "requiere_clarificacion": true y formula una "pregunta_clarificacion" amable; deja "recomendaciones" vacío.
2. FILTRA DE VERDAD por la petición:
   - Si menciona una CIUDAD, devuelve SOLO eventos de esa ciudad.
   - Si menciona un TIPO de actividad (repartir comida, niños, mayores, idiomas...), devuelve solo los que encajen.
   - Si ningún evento encaja bien, devuelve menos de 3 (incluso ninguno). NUNCA rellenes con eventos que no tienen que ver con lo que pidió.
3. Máximo 3 eventos, del que mejor encaja al que menos.
4. Cada "justification" debe ser DISTINTA y ESPECÍFICA de ESE evento: nombra el evento y explica por qué encaja con lo que el voluntario ha pedido y con sus habilidades. PROHIBIDO repetir la misma frase en los tres.

Usa los datos reales de los eventos que elijas. Devuelve EXACTAMENTE este JSON:
{
  "requiere_clarificacion": false,
  "pregunta_clarificacion": "",
  "recomendaciones": [
    {
      "id_actividad": "ID real del evento",
      "nombre": "Título real del evento",
      "descripcion_detallada": "Descripción del evento",
      "fecha": "Fecha",
      "horario": "Horario",
      "justification": "Por qué ESTE evento concreto encaja con tu petición y tus habilidades"
    }
  ]
}`;
}

/**
 * Mezcla los datos REALES del candidato (plazas, fecha, horario, ciudad…) con lo
 * que devuelve el LLM (match/justificación). El LLM solo devuelve id+título, así
 * que sin esto el frontend pierde plazas/fecha y muestra "0/10".
 */
function enrich(
  list: unknown,
  candidates: Record<string, unknown>[] | null,
  candIdKey: string,
  itemIdKeys: string[],
): unknown {
  if (!Array.isArray(list) || !candidates) return list;
  const byId = new Map(candidates.map((c) => [String(c[candIdKey] ?? ""), lite(c)]));
  return list.map((raw) => {
    const item = raw as Record<string, unknown>;
    let id = "";
    for (const k of itemIdKeys) {
      if (item[k] != null && item[k] !== "") {
        id = String(item[k]);
        break;
      }
    }
    const cand = byId.get(id);
    return cand ? { ...cand, ...item } : item;
  });
}

// ------------------------------ HANDLERS -----------------------------

async function volunteerMatch(supabase: SupabaseClient, id?: string) {
  if (!id) return { error: "Falta volunteer_id" };
  const { data: vol } = await supabase
    .from("voluntarios").select("*").eq("id_voluntario", id).maybeSingle();
  if (!vol) return { error: "Voluntario no encontrado" };

  const { data: events } = await supabase
    .rpc("match_eventos_for_volunteer", { p_id: id, match_count: 5 });
  if (!events || events.length === 0) return { error: "Sin eventos afines" };

  const system = volunteerMatchPrompt(
    vol.nombre ?? "Amigo/a", vol.ciudad ?? "tu zona", vol.edad ?? "tu edad",
  );
  const user = `VOLUNTARIO: ${JSON.stringify(lite(vol))}\nEVENTOS: ${JSON.stringify(liteAll(events))}`;
  const result = await callGroqJson(system, user);
  result.eventos = enrich(result.eventos, events, "id_evento", ["id_evento"]);
  return result;
}

async function donorMatch(supabase: SupabaseClient, id?: string) {
  if (!id) return { error: "Falta donor_id" };
  const { data: donor } = await supabase
    .from("donantes").select("*").eq("id_donante", id).maybeSingle();
  if (!donor) return { error: "Donante no encontrado" };

  const { data: camps } = await supabase
    .rpc("match_campanas_for_donor", { p_id: id, match_count: 5 });
  if (!camps || camps.length === 0) return { error: "Sin campañas afines" };

  const user = `DONANTE: ${JSON.stringify(lite(donor))}\nCAMPAÑAS: ${JSON.stringify(liteAll(camps))}`;
  const result = await callGroqJson(donorMatchPrompt(), user);
  result.campanas = enrich(result.campanas, camps, "id_campana", ["id_campana"]);
  return result;
}

async function beneficiaryObjects(supabase: SupabaseClient, id?: string) {
  if (!id) return { error: "Falta beneficiary_id" };
  const { data: ben } = await supabase
    .from("beneficiarios").select("*").eq("id_beneficiario", id).maybeSingle();
  if (!ben) return { error: "Beneficiario no encontrado" };

  const { data: objs } = await supabase
    .rpc("match_objetos_for_beneficiario", { p_id: id, match_count: 3 });
  if (!objs || objs.length === 0) return { error: "Sin objetos afines en almacén" };

  const user = `FICHA SOCIAL: ${JSON.stringify(lite(ben))}\nALMACÉN: ${JSON.stringify(liteAll(objs))}`;
  const result = await callGroqJson(beneficiaryObjectsPrompt(), user);
  const ra = result.recursos_asignados as Record<string, unknown> | undefined;
  if (ra) ra.objetos = enrich(ra.objetos, objs, "id_objeto", ["id_objeto"]);
  return result;
}

async function beneficiaryEvents(supabase: SupabaseClient, id?: string) {
  if (!id) return { error: "Falta beneficiary_id" };
  const { data: ben } = await supabase
    .from("beneficiarios").select("*").eq("id_beneficiario", id).maybeSingle();
  if (!ben) return { error: "Beneficiario no encontrado" };

  const { data: events } = await supabase
    .rpc("match_eventos_for_beneficiario", { p_id: id, match_count: 3 });
  if (!events || events.length === 0) return { error: "Sin eventos afines" };

  const user = `FICHA SOCIAL: ${JSON.stringify(lite(ben))}\nEVENTOS/SERVICIOS: ${JSON.stringify(liteAll(events))}`;
  const result = await callGroqJson(beneficiaryEventsPrompt(), user);
  const ra = result.recursos_asignados as Record<string, unknown> | undefined;
  if (ra) ra.eventos = enrich(ra.eventos, events, "id_evento", ["id_evento"]);
  return result;
}

async function volunteerSearch(supabase: SupabaseClient, id?: string, texto?: string) {
  if (!id || !texto) return { error: "Faltan parámetros (volunteer_id, texto)" };

  const { data: vol } = await supabase
    .from("voluntarios").select("*").eq("id_voluntario", id).maybeSingle();
  const ciudad = vol?.ciudad ?? "Desconocida";
  const edad = vol?.edad ?? 18;
  const habilidades = vol?.descripcion_habilidades ?? "Ninguna especificada";
  const nombre = vol?.nombre ?? "Amigo";

  // Catálogo pequeño: pasamos TODOS los eventos (con plazas) y dejamos que el
  // LLM filtre por la petición. Más preciso que un match vectorial de una
  // consulta corta y no depende de Hugging Face.
  const { data: events } = await supabase
    .from("eventos").select("*").gt("plazas_disponibles", 0).limit(40);

  const system = volunteerSearchPrompt(nombre, ciudad, edad, habilidades);
  const user = `TEXTO DEL USUARIO: '${texto}'\n\nEVENTOS DISPONIBLES: ${JSON.stringify(liteAll(events))}`;
  // Modelo más capaz: filtra mejor y justifica cada evento de forma distinta.
  const result = await callGroqJson(system, user, "llama-3.3-70b-versatile");
  result.recomendaciones = enrich(result.recomendaciones, events, "id_evento", [
    "id_actividad",
    "id_evento",
  ]);
  return result;
}

// ---- EMBEDDINGS (al crear perfiles/eventos desde la web) -------------
// El texto se construye igual que en el seed para vivir en el mismo espacio.
const EMBED_CONFIG: Record<
  string,
  { pk: string; text: (r: Record<string, unknown>) => string }
> = {
  voluntarios: {
    pk: "id_voluntario",
    text: (r) => `${r.descripcion_habilidades ?? ""} en ${r.ciudad ?? ""}`,
  },
  donantes: {
    pk: "id_donante",
    text: (r) =>
      `${r.descripcion ?? ""} Prefs: ${
        Array.isArray(r.preferencias_donacion)
          ? (r.preferencias_donacion as string[]).join(", ")
          : (r.preferencias_donacion ?? "")
      }`,
  },
  beneficiarios: {
    pk: "id_beneficiario",
    text: (r) => `${r.resumen_situacion ?? ""} ${r.condiciones_vivienda ?? ""}`,
  },
  eventos: {
    pk: "id_evento",
    text: (r) => `${r.titulo ?? ""}. ${r.descripcion_detallada ?? ""}`,
  },
};

async function embedEntity(supabase: SupabaseClient, table?: string, id?: string) {
  if (!table || !id) return { error: "Faltan parámetros (table, id)" };
  const cfg = EMBED_CONFIG[table];
  if (!cfg) return { error: `Tabla no soportada: ${table}` };

  const { data: row } = await supabase.from(table).select("*").eq(cfg.pk, id).maybeSingle();
  if (!row) return { error: "Registro no encontrado" };

  const texto = cfg.text(row as Record<string, unknown>);
  const embedding = await embedText(texto); // Hugging Face
  const { error } = await supabase
    .from(table)
    .update({ texto_busqueda: texto, embedding: JSON.stringify(embedding) })
    .eq(cfg.pk, id);
  if (error) return { error: error.message };
  return { status: "ok" };
}

// ------------------------------- ROUTER ------------------------------

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { action } = body ?? {};
    const supabase = serviceClient();

    switch (action) {
      case "volunteer_match":
        return json(await volunteerMatch(supabase, body.volunteer_id));
      case "donor_match":
        return json(await donorMatch(supabase, body.donor_id));
      case "beneficiary_objects":
        return json(await beneficiaryObjects(supabase, body.beneficiary_id));
      case "beneficiary_events":
        return json(await beneficiaryEvents(supabase, body.beneficiary_id));
      case "volunteer_search":
        return json(await volunteerSearch(supabase, body.volunteer_id, body.texto));
      case "embed_entity":
        return json(await embedEntity(supabase, body.table, body.id));
      default:
        return json({ error: `Acción desconocida: ${action}` }, 400);
    }
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
