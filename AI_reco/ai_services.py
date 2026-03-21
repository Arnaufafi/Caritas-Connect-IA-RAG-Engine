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
    
    vol_name = vol_data.get('nombre', 'Amigo/a')
    
    system_prompt = f"""Eres el Responsable de Acogida de Cáritas. 
    INSTRUCCIÓN CLAVE: Al buscar el encaje, compara exhaustivamente las habilidades del voluntario con el TÍTULO ('titulo' o 'nombre') de los eventos, no solo con la descripción.
    Justifica en SEGUNDA PERSONA por qué {vol_name} encaja en estos eventos.
    Devuelve EXACTAMENTE este JSON:
    {{"eventos": [{{"id_evento": "ID", "titulo": "TÍTULO", "match_percentage": 95, "justification": "Hola {vol_name}..."}}]}}
    2. NO uses emojis (nada de 📦, ❤️, etc) ni caracteres especiales en ningún campo."""
    

    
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
    Flujo 1 (Asíncrono / Worker):
    Cruza lo que el usuario ha dicho por voz/texto con su perfil vectorial y los eventos disponibles.
    Devuelve 3 recomendaciones detalladas con justificación.
    """
    # 1. Recuperamos el contexto del usuario
    vol_vector = get_vector_from_os('voluntarios_index', id_usuario)
    vol_data = dynamodb.Table('Voluntarios').get_item(Key={'id_voluntario': id_usuario}).get('Item', {})
    
    # 2. Hacemos la red más amplia (10 en lugar de 5) para que la IA tenga más opciones donde buscar el título exacto
    if vol_vector:
        event_ids = search_in_opensearch(vol_vector, 'eventos_index', top_k=10)
        events_data = get_items_from_dynamo('Eventos', 'id_evento', event_ids)
    else:
        events_data = dynamodb.Table('Eventos').scan(Limit=10).get('Items', [])

    # 3. Prompt super-vitaminado para Groq
    system_prompt = """Eres el motor de recomendaciones avanzado de Cáritas.
    El usuario ha enviado una petición específica. Analiza el texto, compáralo con su perfil y el catálogo de eventos.
    
    REGLAS ESTRICTAS DE BÚSQUEDA:
    1. MATCH DIRECTO: Es obligatorio que busques las palabras clave de la petición del usuario y las compares directamente con el TÍTULO ('titulo' o 'nombre') de las actividades disponibles, no te limites a buscar solo en la descripción.
    2. Selecciona EXACTAMENTE las 3 opciones que mejor encajen (o todas si hay menos de 3).
    3. Extrae toda la información disponible del evento (título, descripción, fecha, horario).
    4. Redacta una 'justification' en SEGUNDA PERSONA, siendo empático, explicando por qué este evento concreto encaja perfectamente con lo que acaba de pedir.
    5. Devuelve EXACTAMENTE este JSON (sin texto adicional, sin disculpas, sin explicaciones, solo el JSON):

    Devuelve EXACTAMENTE este JSON respetando los nombres de las claves:
    {
      "recomendaciones": [
        { 
          "id_actividad": "ID_DEL_EVENTO", 
          "nombre": "TITULO_DEL_EVENTO", 
          "descripcion_detallada": "Descripción extraída de los datos",
          "fecha": "Fecha del evento si existe",
          "horario": "Horario si existe, o 'A convenir'", 
          "justification": "Hola, como mencionaste que tienes furgoneta, este evento..." 
        }
      ]
    }"""
    
    user_prompt = f"PETICIÓN DEL USUARIO: '{texto_transcrito}'\nPERFIL DEL VOLUNTARIO: {vol_data}\nEVENTOS DISPONIBLES: {events_data}"
    
    return call_groq_json(system_prompt, user_prompt)

def obtener_decision(texto_transcrito):
    """
    Flujo 2 (Síncrono):
    Analiza la respuesta de voz del usuario para saber si acepta o cancela.
    """
    system_prompt = """Eres un clasificador de intenciones.
    El usuario está respondiendo a unas recomendaciones de voluntariado mediante voz.
    Determina si su intención es INSCRIBIRSE a una de las opciones o CANCELAR.
    Si se inscribe, extrae el nombre o TÍTULO EXACTO de la actividad que menciona.
    Devuelve EXACTAMENTE este formato JSON (si cancela, "evento" debe ser null):
    {
      "decision": "inscribirse", 
      "evento": { "id_evento": "extraer_si_es_posible", "nombre": "nombre_actividad" }
    }"""
    
    user_prompt = f"TRANSCRIPCIÓN DE VOZ: '{texto_transcrito}'"
    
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