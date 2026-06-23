from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
import boto3
import requests
import uuid
import traceback
from datetime import datetime
import sys
import os
import random
import urllib.parse
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from dotenv import load_dotenv

load_dotenv()

# Credenciales SMTP desde variables de entorno (antes estaban hardcodeadas).
SMTP_USER = os.environ.get("SMTP_USER", "")
SMTP_PASS = os.environ.get("SMTP_PASS", "")

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sentence_transformers import SentenceTransformer

# 👇 AQUÍ IMPORTAMOS TU MAGIA DE IA 👇
from AI_reco.ai_services import predict_donor_campaign_match, predict_volunteer_match, obtener_recomendaciones

app = FastAPI(title="Cáritas AI - Back Cloud Core")

# --- 1. CONFIGURACIÓN DE CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- 2. INICIALIZACIÓN DE SERVICIOS CORE ---
print("⏳ Cargando API Core...")
try:
    model_embed = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')
    dynamodb = boto3.resource(
        'dynamodb', 
        endpoint_url='http://localhost:8000', 
        region_name='eu-west-1',
        aws_access_key_id='mock', 
        aws_secret_access_key='mock'
    )
    OS_URL = "http://localhost:9200"
except Exception as e:
    print(f"❌ Error al inicializar servicios core: {e}")

# --- 3. MODELOS PYDANTIC ---
class UserSignUp(BaseModel):
    email: str
    password: str
    rol: List[str]

class DonorProfile(BaseModel):
    id_usuario: str
    nombre: str
    tipo_donante: str
    ciudad: str
    descripcion: str
    preferencias_donacion: List[str]

class BeneficiaryProfile(BaseModel):
    id_usuario: str
    estado_ficha: str
    resumen_situacion: str
    condiciones_vivienda: str

class VolunteerProfile(BaseModel):
    id_usuario: str
    nombre: str
    ciudad: str
    edad: int
    descripcion_habilidades: str

class EventCreate(BaseModel):
    titulo: str
    ciudad: str
    fecha: str
    horario: str
    codigo_postal: str
    plazas_disponibles: int
    descripcion_detallada: str
    id_creador: str = "N/A"

# --- 4. SALVAVIDAS Y HELPERS ---
def init_db():
    tablas = {'Usuarios': 'id_usuario', 'Voluntarios': 'id_voluntario', 'Donantes': 'id_donante', 'Beneficiarios': 'id_beneficiario'}
    try:
        existentes = dynamodb.meta.client.list_tables()['TableNames']
        for nombre, pk in tablas.items():
            if nombre not in existentes:
                print(f"📦 Creando tabla '{nombre}'...")
                dynamodb.create_table(
                    TableName=nombre,
                    KeySchema=[{'AttributeName': pk, 'KeyType': 'HASH'}],
                    AttributeDefinitions=[{'AttributeName': pk, 'AttributeType': 'S'}],
                    ProvisionedThroughput={'ReadCapacityUnits': 5, 'WriteCapacityUnits': 5}
                ).wait_until_exists()
    except Exception as e:
        print(f"⚠️ Error DB: {e}")

init_db()

def clean_dict(d: dict):
    return {k: (v if v != "" else "N/A") for k, v in d.items()}

def append_user_role(id_usuario: str, nuevo_rol: str):
    try:
        table = dynamodb.Table('Usuarios')
        res = table.get_item(Key={'id_usuario': id_usuario})
        if 'Item' in res:
            roles = res['Item'].get('rol', [])
            if nuevo_rol not in roles:
                nuevos = [nuevo_rol] if roles == ["Pendiente"] else roles + [nuevo_rol]
                table.update_item(
                    Key={'id_usuario': id_usuario},
                    UpdateExpression="SET rol = :r",
                    ExpressionAttributeValues={':r': nuevos}
                )
    except Exception as e:
        print(f"⚠️ Error actualizando rol: {e}")

async def sync_to_opensearch(index: str, id_val: str, texto: str):
    try:
        vector = model_embed.encode([texto])[0].tolist()
        payload = {"id": id_val, "vector_field": vector, "texto_busqueda": texto}
        requests.post(f"{OS_URL}/{index}/_doc/{id_val}", json=payload, timeout=2)
    except:
        print(f"⚠️ OpenSearch no disponible para {index}.")

# ---------------------------------------------------------
# 5. ENDPOINTS DE AUTENTICACIÓN
# ---------------------------------------------------------
@app.post("/auth/signup")
async def auth_signup(user_data: UserSignUp):
    try:
        if not user_data.email.strip() or not user_data.password.strip():
            raise HTTPException(status_code=400, detail="Datos vacíos")
        table = dynamodb.Table('Usuarios')
        user_id = str(uuid.uuid4())
        new_user = {
            "id_usuario": user_id, "email": user_data.email.strip(),
            "password_hash": f"hashed_{user_data.password.strip()}",
            "rol": user_data.rol, "fecha_registro": datetime.now().isoformat()
        }
        table.put_item(Item=new_user)
        return {"message": "OK", "id_usuario": user_id, "user": new_user}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/auth/login")
async def auth_login(login_data: dict = Body(...)):
    try:
        email = login_data.get('email', '').strip()
        if not email: raise HTTPException(status_code=400, detail="Falta email")
        user = next((i for i in dynamodb.Table('Usuarios').scan().get('Items', []) if i.get('email') == email), None)
        if not user: raise HTTPException(status_code=404, detail="Usuario no encontrado")
        return {"token": "mock-jwt", "user": user}
    except HTTPException as he: raise he
    except Exception as e: raise HTTPException(status_code=500, detail="Error interno")

# ---------------------------------------------------------
# 6. ENDPOINTS DE PERFILES (Guardado y Sincronización)
# ---------------------------------------------------------
@app.post("/profiles/volunteer")
async def create_volunteer(profile: VolunteerProfile):
    try:
        item = clean_dict(profile.dict())
        item['id_voluntario'] = profile.id_usuario
        del item['id_usuario']
        dynamodb.Table('Voluntarios').put_item(Item=item)
        append_user_role(profile.id_usuario, "Voluntario")
        await sync_to_opensearch("voluntarios_index", item['id_voluntario'], f"Voluntario {profile.nombre} en {profile.ciudad}. Habilidades: {profile.descripcion_habilidades}")
        return {"status": "OK", "id": item['id_voluntario']}
    except Exception as e: raise HTTPException(status_code=500, detail=str(e))

@app.post("/profiles/donor")
async def create_donor(profile: DonorProfile):
    try:
        item = clean_dict(profile.dict())
        item['id_donante'] = profile.id_usuario
        del item['id_usuario']
        dynamodb.Table('Donantes').put_item(Item=item)
        append_user_role(profile.id_usuario, "Donante")
        await sync_to_opensearch("donantes_index", item['id_donante'], f"Donante {profile.nombre} en {profile.ciudad}. Tipo: {profile.tipo_donante}")
        return {"status": "OK", "id": item['id_donante']}
    except Exception as e: raise HTTPException(status_code=500, detail=str(e))

@app.post("/profiles/beneficiary")
async def create_beneficiary(profile: BeneficiaryProfile):
    try:
        item = clean_dict(profile.dict())
        item['id_beneficiario'] = profile.id_usuario
        del item['id_usuario']
        
        # 1. Guardamos en DynamoDB
        dynamodb.Table('Beneficiarios').put_item(Item=item)
        append_user_role(profile.id_usuario, "Beneficiario")
        
        # 2. MAGIA CORREGIDA: Creamos el vector de IA solo con los datos que sí existen
        texto_busqueda = f"Ficha Social Beneficiario. Situación: {profile.resumen_situacion}. Vivienda: {profile.condiciones_vivienda}"
        await sync_to_opensearch("beneficiarios_index", item['id_beneficiario'], texto_busqueda)
        
        return {"status": "OK", "id": item['id_beneficiario']}
    except Exception as e: 
        print(f"❌ Error al guardar beneficiario: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/profiles/volunteer/{volunteer_id}")
def get_volunteer_profile(volunteer_id: str):
    """Devuelve los datos reales del voluntario desde DynamoDB"""
    try:
        table = dynamodb.Table('Voluntarios')
        res = table.get_item(Key={'id_voluntario': volunteer_id})
        if 'Item' in res:
            return res['Item']
        raise HTTPException(status_code=404, detail="Perfil no encontrado")
    except Exception as e:
        print(f"❌ Error obteniendo perfil de voluntario: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/profiles/donor/{donor_id}")
def get_donor_profile(donor_id: str):
    try:
        table = dynamodb.Table('Donantes')
        res = table.get_item(Key={'id_donante': donor_id})
        if 'Item' in res:
            return res['Item']
        raise HTTPException(status_code=404, detail="Perfil no encontrado")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/recommendations/donor/{donor_id}")
def get_donor_recommendations(donor_id: str):
    try:
        return predict_donor_campaign_match(donor_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail="Error en el motor de IA")
# (Aquí puedes mantener los de donante y beneficiario igual de simplificados si quieres)

@app.get("/api/recommendations/beneficiary/objects/{beneficiary_id}")
def get_beneficiary_objects_reco(beneficiary_id: str):
    """Asigna recursos físicos del almacén al beneficiario vía IA"""
    try:
        from AI_reco.ai_services import predict_beneficiary_objects
        return predict_beneficiary_objects(beneficiary_id)
    except Exception as e:
        print(f"❌ Error IA Objetos: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/recommendations/beneficiary/events/{beneficiary_id}")
def get_beneficiary_events_reco(beneficiary_id: str):
    """Recomienda talleres o servicios al beneficiario vía IA"""
    try:
        from AI_reco.ai_services import predict_beneficiary_events
        return predict_beneficiary_events(beneficiary_id)
    except Exception as e:
        print(f"❌ Error IA Eventos: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ---------------------------------------------------------
# 7. ENDPOINTS DE INTELIGENCIA ARTIFICIAL (Vía ai_services.py)
# ---------------------------------------------------------
class SearchRequest(BaseModel):
    texto: str

@app.get("/api/recommendations/volunteer/{volunteer_id}")
def get_volunteer_recommendations(volunteer_id: str):
    """Llama al servicio de IA externo para obtener match de voluntario"""
    try:
        # Llamamos directamente a la función de tu archivo ai_services.py
        resultado = predict_volunteer_match(volunteer_id)
        return resultado
    except Exception as e:
        print(f"❌ Error en IA: {e}")
        raise HTTPException(status_code=500, detail="Error en el motor de IA")

@app.post("/api/search/volunteer/{volunteer_id}")
def search_volunteer_events(volunteer_id: str, req: SearchRequest):
    """Llama al servicio de IA externo para cruzar texto con perfil"""
    try:
        # Llamamos directamente a la función de tu archivo ai_services.py
        resultado = obtener_recomendaciones(req.texto, volunteer_id)
        return resultado
    except Exception as e:
        print(f"❌ Error en IA de Búsqueda: {e}")
        raise HTTPException(status_code=500, detail="Error en el motor de IA")

# ---------------------------------------------------------
# 8. ENDPOINTS DE MAPAS Y EVENTOS LOCALES
# ---------------------------------------------------------

# Mapeo hardcodeado de las ciudades principales de Cáritas en Tarragona y sus coordenadas
COORDENADAS_CIUDADES = {
    "Tarragona": {"lat": 41.1189, "lng": 1.2445},
    "Reus": {"lat": 41.1561, "lng": 1.1069},
    "Valls": {"lat": 41.290110232678344, "lng": 1.2509188229136172},
    "Salou": {"lat": 41.07990485533638, "lng": 1.1330683056059616},
    "Cambrils": {"lat": 41.07045589881402, "lng":  1.059917322216661},
    "Tortosa": {"lat": 40.81101798410134, "lng": 0.5212416965281889}, 
    "El Vendrell": {"lat": 41.222416573640075, "lng": 1.5341207630430962},
    "Vila-seca": {"lat": 41.1114947785195, "lng": 1.1466300063677244}
}

@app.get("/api/events/map")
def get_map_events():
    """Recupera todos los eventos y les asigna coordenadas según su ciudad para el mapa"""
    try:
        table = dynamodb.Table('Eventos')
        items = table.scan().get('Items', [])
        
        eventos_con_coords = []
        for item in items:
            ciudad = item.get('ciudad', '').strip()
            # Si la ciudad del evento está en nuestro diccionario, le ponemos las coordenadas
            # Le sumamos un pequeño número aleatorio para que los pines no se pisen si hay varios en la misma ciudad
            if ciudad in COORDENADAS_CIUDADES:
                coords = COORDENADAS_CIUDADES[ciudad]
                lat_jitter = random.uniform(-0.005, 0.005)
                lng_jitter = random.uniform(-0.005, 0.005)
                
                item_con_coords = {
                    **item,
                    "lat": coords["lat"] + lat_jitter,
                    "lng": coords["lng"] + lng_jitter
                }
                eventos_con_coords.append(item_con_coords)
                
        return {"eventos_mapa": eventos_con_coords}
    except Exception as e:
        print(f"❌ Error al recuperar eventos para el mapa: {e}")
        return {"eventos_mapa": []}

@app.get("/api/sedes")
def get_sedes():
    """Recupera todas las sedes de Cáritas para pintar en el mapa"""
    try:
        table = dynamodb.Table('Sedes_Caritas')
        items = table.scan().get('Items', [])
        return {"sedes": items}
    except Exception as e:
        print(f"❌ Error al recuperar sedes: {e}")
        return {"sedes": []}

@app.get("/api/events/city/{ciudad}")
def get_city_events(ciudad: str):
    """Recupera hasta 5 eventos filtrados por la ciudad del usuario. Si no hay, devuelve 5 aleatorios."""
    try:
        table = dynamodb.Table('Eventos')
        items = table.scan().get('Items', [])
        
        # 1. Filtramos por la ciudad exacta (ignorando mayúsculas/minúsculas)
        eventos_ciudad = [item for item in items if item.get('ciudad', '').lower() == ciudad.lower()]
        
        # 2. Si encontramos eventos locales, los devolvemos
        if eventos_ciudad:
            return {"eventos": eventos_ciudad[:5]}
            
        # 3. EL SALVAVIDAS: Si su ciudad está vacía, devolvemos hasta 5 eventos aleatorios
        eventos_fallback = random.sample(items, min(len(items), 5))
        return {"eventos": eventos_fallback}
        
    except Exception as e:
        print(f"❌ Error al recuperar eventos por ciudad: {e}")
        return {"eventos": []}

def _safe_int(value, default=0):
    try:
        return int(value)
    except (TypeError, ValueError):
        return default

def _normalize_event(item: dict):
    plazas_disponibles = _safe_int(item.get('plazas_disponibles'), 0)
    plazas_totales = _safe_int(item.get('plazas_totales'), plazas_disponibles if plazas_disponibles > 0 else 10)
    return {
        **item,
        "plazas_disponibles": plazas_disponibles,
        "plazas_totales": plazas_totales,
    }

@app.get("/api/events")
def get_all_events():
    """Devuelve el catálogo completo de eventos con plazas normalizadas para frontend."""
    try:
        table = dynamodb.Table('Eventos')
        items = table.scan().get('Items', [])
        eventos = [_normalize_event(item) for item in items]
        return {"eventos": eventos}
    except Exception as e:
        print(f"❌ Error al recuperar todos los eventos: {e}")
        return {"eventos": []}

# --- Ejecución ---
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)


class SubscribeRequest(BaseModel):
    id_usuario: str
    id_evento: str
    email: str
    titulo_evento: str
    ciudad: str

@app.post("/api/events/subscribe")
def subscribe_to_event(req: SubscribeRequest):
    """Guarda la inscripción, prepara el correo y genera link de Google Calendar"""
    try:
        # 1. GUARDAR EN DYNAMODB
        tabla = dynamodb.Table('Inscripciones_Voluntariado')
        nueva_inscripcion = {
            'id_inscripcion': str(uuid.uuid4()),
            'id_voluntario': req.id_usuario,
            'id_evento': req.id_evento,
            'fecha_inscripcion': datetime.now().isoformat(),
            'estado': 'Confirmada'
        }
        tabla.put_item(Item=nueva_inscripcion)

        # 2. GENERAR LINK DE GOOGLE CALENDAR
        titulo_url = urllib.parse.quote(f"❤ Voluntariado Cáritas: {req.titulo_evento}")
        detalles_url = urllib.parse.quote(f"Gracias por apuntarte como voluntario.\n\nActividad: {req.titulo_evento}\nLugar: {req.ciudad}")
        ubicacion_url = urllib.parse.quote(req.ciudad)
        
        gcal_link = f"https://calendar.google.com/calendar/render?action=TEMPLATE&text={titulo_url}&details={detalles_url}&location={ubicacion_url}"

        # 3. ENVÍO DE EMAIL CON DISEÑO GOURMET (HTML)
        print(f"\n✅ [EMAIL ENVIADO EXITO] -> Destinatario: {req.email}")
        
        msg = MIMEMultipart("alternative")
        msg['Subject'] = f"Confirmación de tu misión: {req.titulo_evento} ❤️"
        msg['From'] = SMTP_USER
        msg['To'] = req.email

        # --- PLANTILLA HTML PREMIUM ---
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f5;">
            <div style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                
                <div style="background-color: #dc2626; padding: 40px 20px; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 28px; letter-spacing: -0.5px;">¡Inscripción Confirmada!</h1>
                </div>
                
                <div style="padding: 40px 30px;">
                    <p style="font-size: 16px; color: #475569; line-height: 1.6; margin-top: 0;">
                        Hola,<br><br>
                        ¡Gracias por dar el paso! Tu participación ayuda a hacer un mundo un poco mejor. Te confirmamos que tu plaza ha sido reservada con éxito en nuestra red de Cáritas.
                    </p>
                    
                    <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 20px; border-radius: 8px; margin: 30px 0;">
                        <h3 style="margin: 0 0 10px 0; color: #991b1b; font-size: 18px;">Detalles de la Misión</h3>
                        <p style="margin: 5px 0; color: #334155; font-size: 15px;"><strong>📌 Actividad:</strong> {req.titulo_evento}</p>
                        <p style="margin: 5px 0; color: #334155; font-size: 15px;"><strong>📍 Ubicación:</strong> {req.ciudad}</p>
                        <p style="margin: 5px 0; color: #334155; font-size: 15px;"><strong>🟢 Estado:</strong> Confirmado</p>
                    </div>

                    <div style="text-align: center; margin-top: 40px;">
                        <a href="{gcal_link}" style="background-color: #0f172a; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px; display: inline-block;">
                            📅 Añadir a mi calendario
                        </a>
                    </div>
                </div>
                
                <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
                    <p style="margin: 0; color: #94a3b8; font-size: 13px;">
                        Comunidad Cáritas - Plataforma de Voluntariado Inteligente<br>
                        Por favor, no respondas a este correo.
                    </p>
                </div>
                
            </div>
        </body>
        </html>
        """

        # Adjuntamos el HTML al mensaje
        msg.attach(MIMEText(html_content, 'html'))

        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as server:
            server.login(SMTP_USER, SMTP_PASS)
            server.send_message(msg)

        return {"status": "success", "gcal_link": gcal_link}

    except Exception as e:
        print(f"❌ Error en inscripción: {e}")
        raise HTTPException(status_code=500, detail="Error al procesar la inscripción")

  
# --- CREAR EVENTO ---
@app.post("/api/events/create")
async def create_event(event_data: EventCreate):
    """Crea un evento en la BD y lo inyecta en el cerebro de la IA (OpenSearch)"""
    try:
        import uuid
        event_id = f"evt-{str(uuid.uuid4())[:8]}"
        
        # Preparamos el diccionario para DynamoDB
        nuevo_evento = event_data.dict()
        nuevo_evento['id_evento'] = event_id
        nuevo_evento['plazas_disponibles'] = str(nuevo_evento['plazas_disponibles']) # DynamoDB prefiere strings para los números a veces
        
        # 1. Guardamos en la base de datos real
        dynamodb.Table('Eventos').put_item(Item=nuevo_evento)
        
        # 2. MAGIA: Lo convertimos en Vector y lo enviamos a OpenSearch
        texto_busqueda = f"{event_data.titulo} en {event_data.ciudad}. {event_data.descripcion_detallada}"
        await sync_to_opensearch("eventos_index", event_id, texto_busqueda)
        
        return {"status": "success", "evento": nuevo_evento}
    except Exception as e:
        print(f"❌ Error al crear evento: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ---------------------------------------------------------
# --- OBTENER DATOS DE ITEMS -----

@app.get("/api/inventory")
def get_full_inventory():
    """Devuelve todo el catálogo de objetos disponibles"""
    try:
        table = dynamodb.Table('Inventario_Objetos')
        items = table.scan().get('Items', [])
        return {"items": items}
    except Exception as e:
        return {"items": []}


# -------------------------------------------------------
# --- OBTENER HISTORIAL
@app.get("/api/user/activity/{user_id}")
@app.get("/api/user/activity/{user_id}")
def get_user_activity(user_id: str):
    """Recupera la actividad y calcula el estado de la pipeline (Tracking)"""
    try:
        inscripciones = dynamodb.Table('Inscripciones_Voluntariado').scan().get('Items', [])
        mis_inscripciones = [i for i in inscripciones if i.get('id_voluntario') == user_id]
        
        todos_eventos = dynamodb.Table('Eventos').scan().get('Items', [])
        
        # Eventos que YO he creado (Mis donaciones o Mis solicitudes)
        mis_eventos_creados = [e for e in todos_eventos if e.get('id_creador') == user_id]
        
        actividad_voluntario = []
        for ins in mis_inscripciones:
            evt = next((e for e in todos_eventos if e['id_evento'] == ins['id_evento']), None)
            if evt:
                actividad_voluntario.append({
                    "id": ins['id_inscripcion'],
                    "titulo": evt['titulo'],
                    "fecha": evt['fecha'],
                    "tipo": "voluntariado",
                    "estado": ins.get('estado', 'Confirmado')
                })

        donaciones = []
        solicitudes = []
        for e in mis_eventos_creados:
            tiene_voluntario = any(ins.get('id_evento') == e['id_evento'] for ins in inscripciones)
            estado_real_evento = e.get('estado', 'Activo') # Miramos si ya está completado en la BD

            if estado_real_evento == 'Completado':
                estado_pipeline = "Entregado" # 🟢 Paso 3
            elif tiene_voluntario:
                estado_pipeline = "En Camino" # 🟡 Paso 2
            else:
                estado_pipeline = "Pendiente" # 🔵 Paso 1
            
            item = {"id": e['id_evento'], "titulo": e['titulo'], "fecha": e['fecha'], "estado": estado_pipeline}
            
            if "RECOGIDA" in e['titulo']: donaciones.append(item)
            if "ENTREGA" in e['titulo']: solicitudes.append(item)

        return {
            "voluntariado": actividad_voluntario,
            "donaciones": donaciones,
            "solicitudes": solicitudes
        }
    except Exception as e:
        print(f"Error actividad: {e}")
        return {"voluntariado": [], "donaciones": [], "solicitudes": []}

@app.post("/api/user/activity/cancel")
async def cancel_activity(payload: dict = Body(...)):
    """Cancela una inscripción o elimina un evento creado"""
    try:
        user_id = payload.get('user_id')
        item_id = payload.get('item_id')
        tipo = payload.get('tipo') # 'voluntariado', 'donacion' o 'solicitud'

        if tipo == 'voluntariado':
            # Borramos la inscripción
            dynamodb.Table('Inscripciones_Voluntariado').delete_item(Key={'id_inscripcion': item_id})
        else:
            # Borramos el evento de recogida/entrega
            dynamodb.Table('Eventos').delete_item(Key={'id_evento': item_id})
            
        return {"status": "success", "message": "Cancelado correctamente"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/events/complete")
def complete_event(payload: dict = Body(...)):
    """El voluntario o admin marca la misión como terminada y notifica al creador"""
    try:
        provided_id = payload.get('id_evento')
        
        tabla_eventos = dynamodb.Table('Eventos')
        tabla_inscripciones = dynamodb.Table('Inscripciones_Voluntariado')
        
        # 1. Intentar buscar si el ID es directamente un Evento
        evento_res = tabla_eventos.get_item(Key={'id_evento': provided_id})
        id_evento_real = provided_id
        
        # 2. Si no lo encuentra, ES EL VOLUNTARIO pulsando (viene con id_inscripcion)
        if 'Item' not in evento_res:
            inscripcion_res = tabla_inscripciones.get_item(Key={'id_inscripcion': provided_id})
            if 'Item' not in inscripcion_res:
                raise Exception("No se encontró ni el evento ni la inscripción en la base de datos.")
            
            # Sacamos el ID real del evento desde la inscripción del voluntario
            id_evento_real = inscripcion_res['Item']['id_evento']
            
            # Actualizamos también la inscripción a 'Completado' para que el voluntario vea su tarea cerrada
            tabla_inscripciones.update_item(
                Key={'id_inscripcion': provided_id},
                UpdateExpression="SET estado = :e",
                ExpressionAttributeValues={':e': 'Completado'}
            )
            
            # Volvemos a buscar el evento ya con el ID correcto
            evento_res = tabla_eventos.get_item(Key={'id_evento': id_evento_real})
            
        evento = evento_res['Item']
        id_creador = evento.get('id_creador')
        titulo_evento = evento.get('titulo', 'tu donación')

        # 3. Actualizamos el EVENTO GENERAL para que la barra de progreso del donante llegue al final
        tabla_eventos.update_item(
            Key={'id_evento': id_evento_real},
            UpdateExpression="SET estado = :e",
            ExpressionAttributeValues={':e': 'Completado'}
        )

        # 4. Buscar el email del creador (donante) y enviar el correo de agradecimiento
        if id_creador and id_creador != "N/A":
            tabla_usuarios = dynamodb.Table('Usuarios')
            usuario_res = tabla_usuarios.get_item(Key={'id_usuario': id_creador})
            
            if 'Item' in usuario_res:
                email_creador = usuario_res['Item'].get('email')
                
                if email_creador:
                    print(f"📧 Enviando email de agradecimiento a: {email_creador}")
                    
                    msg = MIMEMultipart("alternative")
                    msg['Subject'] = f"¡Misión Cumplida! Gracias por tu ayuda 💚"
                    msg['From'] = SMTP_USER
                    msg['To'] = email_creador
                    
                    html_content = f"""
                    <!DOCTYPE html>
                    <html>
                    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f5;">
                        <div style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                            <div style="background-color: #10b981; padding: 40px 20px; text-align: center;">
                                <h1 style="color: #ffffff; margin: 0; font-size: 28px; letter-spacing: -0.5px;">¡Entrega Completada!</h1>
                            </div>
                            <div style="padding: 40px 30px;">
                                <p style="font-size: 16px; color: #475569; line-height: 1.6; margin-top: 0;">
                                    Hola,<br><br>
                                    Te escribimos para darte una gran noticia: tu paquete <strong>"{titulo_evento}"</strong> ha llegado a su destino final.
                                </p>
                                <div style="background-color: #ecfdf5; border-left: 4px solid #10b981; padding: 20px; border-radius: 8px; margin: 30px 0;">
                                    <h3 style="margin: 0 0 10px 0; color: #047857; font-size: 18px;">Impacto Confirmado 🌟</h3>
                                    <p style="margin: 5px 0; color: #334155; font-size: 15px;">
                                        Tu solidaridad ya está marcando la diferencia. Gracias a personas como tú, hacemos de nuestra comunidad un lugar mucho mejor. ¡Mil gracias en nombre de todo el equipo!
                                    </p>
                                </div>
                            </div>
                            <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
                                <p style="margin: 0; color: #94a3b8; font-size: 13px;">Comunidad Cáritas - Plataforma de Voluntariado Inteligente</p>
                            </div>
                        </div>
                    </body>
                    </html>
                    """
                    msg.attach(MIMEText(html_content, 'html', 'utf-8'))
                    
                    try:
                        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as server:
                            server.login(SMTP_USER, SMTP_PASS)
                            server.send_message(msg)
                    except Exception as e_mail:
                        print(f"⚠️ Error al enviar el email: {e_mail}")

        return {"status": "success"}
        
    except Exception as e:
        print(f"❌ Error crítico en complete_event: {e}")
        return {"status": "error", "message": str(e)}