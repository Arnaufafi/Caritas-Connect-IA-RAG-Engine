import boto3
import json
import requests
from groq import Groq
from dotenv import load_dotenv
import time

load_dotenv()

# ---------------------------------------------------------
# 1. CONFIGURACIÓN Y FUNCIONES HELPER (REUTILIZABLES)
# ---------------------------------------------------------

dynamodb = boto3.resource(
    'dynamodb', 
    endpoint_url='http://localhost:8000', 
    region_name='eu-west-1', 
    aws_access_key_id='mock', 
    aws_secret_access_key='mock'
)

OS_URL = "http://localhost:9200"

def get_vector_from_os(index_name, doc_id):
    """Recupera el vector pre-calculado de cualquier índice en OpenSearch"""
    try:
        response = requests.get(f"{OS_URL}/{index_name}/_doc/{doc_id}")
        data = response.json()
        if data.get('found'):
            return data['_source']['vector_field']
        return None
    except Exception as e:
        print(f"❌ Error al recuperar vector de {index_name}: {e}")
        return None

def search_in_opensearch(vector, target_index, top_k=5):
    """Busca los IDs más cercanos en un índice objetivo. Ampliado a 5 para mayor variedad."""
    query = {
        "size": top_k,
        "query": {"knn": {"vector_field": {"vector": vector, "k": top_k}}}
    }
    try:
        response = requests.post(f"{OS_URL}/{target_index}/_search", json=query)
        hits = response.json().get('hits', {}).get('hits', [])
        return [hit['_id'] for hit in hits]
    except Exception as e:
        print(f"❌ Error buscando en {target_index}: {e}")
        return []

def get_items_from_dynamo(table_name, pk_name, item_ids):
    """Recupera múltiples items de DynamoDB por sus IDs"""
    table = dynamodb.Table(table_name)
    items = []
    for item_id in item_ids:
        res = table.get_item(Key={pk_name: item_id})
        if 'Item' in res:
            items.append(res['Item'])
    return items

def call_groq_json(system_prompt, user_prompt):
    """Llamada estándar a Groq forzando salida JSON"""
    client = Groq()
    chat_completion = client.chat.completions.create(
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        model="llama-3.1-8b-instant",
        temperature=0.1,
        response_format={"type": "json_object"}
    )
    raw_response = chat_completion.choices[0].message.content
    try:
        inicio = raw_response.find("{")
        fin = raw_response.rfind("}") + 1
        return json.loads(raw_response[inicio:fin])
    except Exception:
        return {}

# ---------------------------------------------------------
# 2. ENDPOINTS (LAMBDAS) RAG
# ---------------------------------------------------------

def predict_volunteer_match(volunteer_id):
    vol_vector = get_vector_from_os('voluntarios_index', volunteer_id)
    if not vol_vector: return {"error": "Voluntario no encontrado"}
        
    event_ids = search_in_opensearch(vol_vector, 'eventos_index', top_k=5)
    if not event_ids: return {"error": "Sin eventos afines"}
        
    vol_data = dynamodb.Table('Voluntarios').get_item(Key={'id_voluntario': volunteer_id}).get('Item', {})
    events_data = get_items_from_dynamo('Eventos', 'id_evento', event_ids)
    
    # 🧠 EXTRACCIÓN DE CONTEXTO DURO PARA LA IA
    vol_name = vol_data.get('nombre', 'Amigo/a')
    vol_city = vol_data.get('ciudad', 'tu zona')
    vol_age = vol_data.get('edad', 'tu edad')
    
    system_prompt = f"""Eres el Coordinador de Voluntariado MÁS motivador y empático de Cáritas.
    ATENCIÓN: Los eventos que te paso YA HAN SIDO FILTRADOS como los mejores matemáticamente para el voluntario.
    TU MISIÓN: Encontrar el "Ángulo Positivo" y convencer a {vol_name} de por qué es IDEAL para estas misiones.
    
    REGLAS DE ORO:
    1. PROHIBIDO EL PESIMISMO: Nunca digas "No se ajusta" o "No encaja". En el voluntariado, la actitud cuenta más que los requisitos exactos.
    2. BUSCA CONEXIONES LATERALES: Si el evento pide universitarios pero él tiene {vol_age} años, dile que por su edad joven encajará genial. Si el evento es en {vol_city}, dile que por proximidad es perfecto. Si no hay match obvio, valora sus "ganas de ayudar".
    3. PUNTUACIÓN ALTA: El 'match_percentage' DEBE estar siempre entre 60 y 99. NUNCA des un 0%. Son los top resultados del algoritmo.
    4. JUSTIFICACIÓN EMPÁTICA: Habla en SEGUNDA PERSONA ("Hola {vol_name}, este evento te pilla genial porque...").
    5. FORMATO ESTRICTO: Responde SOLO con un JSON válido. CERO emojis (nada de símbolos, caras, corazones) y CERO caracteres extraños.

    Devuelve EXACTAMENTE este JSON:
    {{
      "eventos": [
        {{
          "id_evento": "ID",
          "titulo": "TITULO",
          "match_percentage": "Tu porcentaje de match aquí",
          "justification": "¡Hola {vol_name}! Al vivir en {vol_city} y tener {vol_age} años, tienes el perfil ideal para ayudarnos en esto porque..."
        }}
      ]
    }}"""
    
    user_prompt = f"VOLUNTARIO: {vol_data}\nEVENTOS: {events_data}"
    return call_groq_json(system_prompt, user_prompt)

def predict_donor_campaign_match(donor_id):
    donor_vector = get_vector_from_os('donantes_index', donor_id)
    if not donor_vector: return {"error": "Donante no encontrado"}
        
    camp_ids = search_in_opensearch(donor_vector, 'campanas_index', top_k=5)
    if not camp_ids: return {"error": "Sin campañas afines"}
        
    donor_data = dynamodb.Table('Donantes').get_item(Key={'id_donante': donor_id}).get('Item', {})
    camps_data = get_items_from_dynamo('Campanas_Donacion', 'id_campana', camp_ids)
    
    system_prompt = """Eres el Responsable de Relaciones Institucionales de Cáritas.
    INSTRUCCIÓN CLAVE: Compara las preferencias del donante directamente con el TÍTULO ('titulo') de las campañas, además de la descripción.
    Agradece la donación y justifica en SEGUNDA PERSONA por qué sus productos encajan.
    Devuelve EXACTAMENTE este JSON:
    {"campanas": [{"id_campana": "ID", "titulo": "TÍTULO", "match_percentage": 98, "justification": "Hola, en nombre de Cáritas..."}]}"""
    
    user_prompt = f"DONANTE: {donor_data}\nCAMPAÑAS: {camps_data}"
    return call_groq_json(system_prompt, user_prompt)

def predict_beneficiary_objects(beneficiary_id):
    ben_vector = get_vector_from_os('beneficiarios_index', beneficiary_id)
    if not ben_vector: return {"error": "Beneficiario no encontrado"}
        
    obj_ids = search_in_opensearch(ben_vector, 'objetos_index', top_k=3)
    if not obj_ids: return {"error": "Sin objetos afines en almacén"}
        
    ben_data = dynamodb.Table('Beneficiarios').get_item(Key={'id_beneficiario': beneficiary_id}).get('Item', {})
    objs_data = get_items_from_dynamo('Inventario_Objetos', 'id_objeto', obj_ids)
    
    system_prompt = """Eres un Trabajador Social de Cáritas. Analiza la Ficha Social y asigna objetos del almacén.
    INSTRUCCIÓN CLAVE: Asigna los objetos buscando coincidencias exactas entre las necesidades de la ficha y el NOMBRE de los objetos del almacén.
    Justifica la entrega con extrema empatía, respeto y en SEGUNDA PERSONA.
    Devuelve EXACTAMENTE este JSON:
    {"recursos_asignados": {"objetos": [{"id_objeto": "ID", "nombre": "NOMBRE", "justification": "Dada tu situación actual..."}]}}"""
    
    user_prompt = f"FICHA SOCIAL: {ben_data}\nALMACÉN: {objs_data}"
    return call_groq_json(system_prompt, user_prompt)

def predict_beneficiary_events(beneficiary_id):
    ben_vector = get_vector_from_os('beneficiarios_index', beneficiary_id)
    if not ben_vector: return {"error": "Beneficiario no encontrado"}
        
    event_ids = search_in_opensearch(ben_vector, 'eventos_index', top_k=3)
    if not event_ids: return {"error": "Sin eventos afines"}
        
    ben_data = dynamodb.Table('Beneficiarios').get_item(Key={'id_beneficiario': beneficiary_id}).get('Item', {})
    events_data = get_items_from_dynamo('Eventos', 'id_evento', event_ids)
    
    system_prompt = """Eres un Trabajador Social de Cáritas. Recomienda asistencia a servicios o talleres según su Ficha Social.
    INSTRUCCIÓN CLAVE: Busca coincidencias de palabras clave entre la ficha y el TÍTULO de los eventos o servicios.
    Invítale con extrema empatía y dignidad en SEGUNDA PERSONA.
    Devuelve EXACTAMENTE este JSON:
    {"recursos_asignados": {"eventos": [{"id_evento": "ID", "titulo": "TÍTULO", "justification": "Te invitamos a hacer uso de..."}]}}"""
    
    user_prompt = f"FICHA SOCIAL: {ben_data}\nEVENTOS/SERVICIOS: {events_data}"
    return call_groq_json(system_prompt, user_prompt)


import uuid
from datetime import datetime

# ---------------------------------------------------------
# NUEVAS FUNCIONES: FLUJO DE AUDIO E INSCRIPCIONES
# ---------------------------------------------------------

def obtener_recomendaciones(texto_transcrito, id_usuario):
    """
    Flujo 1 (RAG Avanzado): Cruza petición, perfil, edad y ubicación para dar la mejor respuesta o pedir clarificación.
    """
    # 1. Recuperamos el perfil COMPLETO del usuario
    vol_data = dynamodb.Table('Voluntarios').get_item(Key={'id_voluntario': id_usuario}).get('Item', {})
    
    ciudad_usuario = vol_data.get('ciudad', 'Desconocida')
    edad_usuario = vol_data.get('edad', 18)
    habilidades = vol_data.get('descripcion_habilidades', 'Ninguna especificada')
    nombre_usuario = vol_data.get('nombre', 'Amigo')

    try:
        from api import model_embed
        query_enriquecida = f"{texto_transcrito}. Evento en {ciudad_usuario}"
        search_vector = model_embed.encode([query_enriquecida])[0].tolist()
        event_ids = search_in_opensearch(search_vector, 'eventos_index', top_k=10)
    except:
        # Fallback si no puedes vectorizar en este archivo
        vol_vector = get_vector_from_os('voluntarios_index', id_usuario)
        event_ids = search_in_opensearch(vol_vector, 'eventos_index', top_k=10)

    # Obtenemos los eventos candidatos
    if event_ids:
        events_data = get_items_from_dynamo('Eventos', 'id_evento', event_ids)
    else:
        events_data = dynamodb.Table('Eventos').scan(Limit=10).get('Items', [])

    # 3. PROMPT GOURMET CON CONTEXTO ESTRICTO Y CLARIFICACIÓN
    system_prompt = f"""Eres el sistema RAG avanzado de Cáritas. Analiza la petición del usuario frente a los eventos.

    CONTEXTO DEL USUARIO:
    - Nombre: {nombre_usuario}
    - Edad: {edad_usuario} años (CRÍTICO: No asignes tareas de conducción o maquinaria pesada si es menor de 18).
    - Ubicación: {ciudad_usuario} (Prioriza SIEMPRE eventos en su misma ciudad).
    - Habilidades base: {habilidades}.

    REGLAS DE ANÁLISIS:
    1. Si el 'TEXTO DEL USUARIO' es ambiguo o muy corto (menos de 4 palabras) como "quiero ayudar" o "hola", NO RECOMIENDES NADA. Cambia "requiere_clarificacion" a true y formula una "pregunta_clarificacion" amable preguntando qué tipo de ayuda prefiere o si tiene vehículo.
    2. Si la petición es clara, selecciona un máximo de 3 eventos que mejor hagan match con su petición y su ciudad.
    3. Justifica por qué encaja basándote en su texto Y en sus habilidades base.

    Devuelve EXACTAMENTE este formato JSON:
    {{
      "requiere_clarificacion": false,
      "pregunta_clarificacion": "¿Qué tipo de actividad buscas hoy? ¿Tienes vehículo propio?",
      "recomendaciones": [
        {{ 
          "id_actividad": "ID", 
          "nombre": "TITULO", 
          "descripcion_detallada": "Desc",
          "fecha": "Fecha",
          "horario": "Horario", 
          "justification": "Hola {nombre_usuario}, al estar en {ciudad_usuario} y tener [habilidad], esta actividad te viene perfecta para hoy." 
        }}
      ]
    }}"""
    
    user_prompt = f"TEXTO DEL USUARIO: '{texto_transcrito}'\n\nEVENTOS DISPONIBLES: {events_data}"
    
    return call_groq_json(system_prompt, user_prompt)

def actualizar_evento(id_usuario, id_evento):
    """
    Registra la inscripción oficial en la base de datos transaccional.
    """
    try:
        tabla_inscripciones = dynamodb.Table('Inscripciones_Voluntariado')
        
        nueva_inscripcion = {
            'id_inscripcion': str(uuid.uuid4()),
            'id_voluntario': id_usuario,
            'id_evento': id_evento,
            'fecha_inscripcion': datetime.now().isoformat(),
            'origen': 'asistente_voz'
        }
        
        tabla_inscripciones.put_item(Item=nueva_inscripcion)
        return {"status": "success", "message": "Inscripción registrada correctamente en DynamoDB"}
        
    except Exception as e:
        print(f"❌ Error al registrar la inscripción: {e}")
        return {"status": "error", "message": str(e)}

# ---------------------------------------------------------
# 3. PRUEBAS LOCALES (SIMULACIÓN DE FRONTEND)
# ---------------------------------------------------------
if __name__ == "__main__":
    # IDs de prueba generados en tu setup_db.py
    ID_VOLUNTARIO = "vol-marc-5678" 
    
    # IMPORTANTE: Cambia este UUID por uno real de tu tabla 'Donantes' en DynamoDB
    ID_DONANTE = "don-super-5678" 
    
    ID_BENEFICIARIO = "ben-familia-1" 

    print("\n" + "="*50)
    print("1️⃣ PRUEBA: VOLUNTARIO -> EVENTOS")
    print(json.dumps(predict_volunteer_match(ID_VOLUNTARIO), indent=2, ensure_ascii=False))

    print("\n" + "="*50)
    print("2️⃣ PRUEBA: DONANTE -> CAMPAÑAS")
    print(json.dumps(predict_donor_campaign_match(ID_DONANTE), indent=2, ensure_ascii=False))

    print("\n" + "="*50)
    print("3️⃣ PRUEBA: BENEFICIARIO -> OBJETOS (Almacén)")
    print(json.dumps(predict_beneficiary_objects(ID_BENEFICIARIO), indent=2, ensure_ascii=False))

    print("\n" + "="*50)
    print("4️⃣ PRUEBA: BENEFICIARIO -> EVENTOS (Servicios)")
    print(json.dumps(predict_beneficiary_events(ID_BENEFICIARIO), indent=2, ensure_ascii=False))

    print("\n" + "="*50)
    print("5️⃣ PRUEBA: FLUJO DE AUDIO (ASISTENTE DE VOZ) E INSCRIPCIÓN")
    print("="*50)

    # --- FASE 1: EL USUARIO PIDE RECOMENDACIONES ---
    audio_texto_1 = "Hola, soy Marc. Tengo la furgoneta vacía esta tarde y me gustaría ayudar a mover cajas o repartir comida por la provincia."
    print(f"\n🗣️ FRONTEND (Voz a Texto): '{audio_texto_1}'")
    
    print("⏳ BACKEND (Worker SQS): Consultando OpenSearch y Groq...")
    time.sleep(1) # Simulamos latencia de red
    respuesta_recomendaciones = obtener_recomendaciones(audio_texto_1, ID_VOLUNTARIO)
    
    print("\n📦 RESPUESTA A FRONTEND (JSON):")
    print(json.dumps(respuesta_recomendaciones, indent=2, ensure_ascii=False))

    # --- FASE 2: EL USUARIO TOMA UNA DECISIÓN ---
    audio_texto_2 = "Me parece genial. Apúntame a la ruta de reparto del banco de alimentos, por favor."
    print(f"\n🗣️ FRONTEND (Voz a Texto): '{audio_texto_2}'")
    
    print("⏳ BACKEND (Endpoint Síncrono): Extrayendo intención...")
    time.sleep(1)
    respuesta_decision = obtener_decision(audio_texto_2)
    
    print("\n📦 RESPUESTA DE INTENCIÓN (JSON):")
    print(json.dumps(respuesta_decision, indent=2, ensure_ascii=False))

    # --- FASE 3: EJECUCIÓN (EL SWITCH) ---
    print("\n⚙️ BACKEND: Ejecutando el Switch de decisión...")
    decision = respuesta_decision.get("decision")
    
    if decision == "inscribirse":
        evento_info = respuesta_decision.get("evento", {})
        id_evento_elegido = evento_info.get("id_evento")
        nombre_evento = evento_info.get("nombre")
        
        # En la demo, si Groq no saca el ID exacto porque solo le dijimos el nombre, 
        # simulamos un ID o buscaríamos en DynamoDB por el nombre devuelto.
        if not id_evento_elegido or id_evento_elegido == "extraer_si_es_posible":
            id_evento_elegido = "ID_SIMULADO_RUTA_REPARTO"
            
        print(f"📝 Registrando a usuario '{ID_VOLUNTARIO}' en evento '{nombre_evento}'...")
        resultado_bd = actualizar_evento(ID_VOLUNTARIO, id_evento_elegido)
        
        print(f"✅ RESULTADO HTTP 200: {resultado_bd['message']}")

    elif decision == "cancelar":
        print("🚫 RESULTADO HTTP 500: Operación cancelada, para volver a hacer operación pulsa en el botón.")
        
    else:
        print("❓ RESULTADO HTTP 400: Intención no reconocida.")

    print("\n✨ FIN DE LAS PRUEBAS ✨\n")