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

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sentence_transformers import SentenceTransformer

# 👇 AQUÍ IMPORTAMOS TU MAGIA DE IA 👇
from AI_reco.ai_services import predict_volunteer_match, obtener_recomendaciones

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

# (Aquí puedes mantener los de donante y beneficiario igual de simplificados si quieres)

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
    """Recupera hasta 5 eventos filtrados por la ciudad del usuario"""
    try:
        table = dynamodb.Table('Eventos')
        items = table.scan().get('Items', [])
        
        # Filtramos por ciudad (ignorando mayúsculas/minúsculas)
        eventos_ciudad = [item for item in items if item.get('ciudad', '').lower() == ciudad.lower()]
        
        return {"eventos": eventos_ciudad[:5]} # Devolvemos máximo 5
    except Exception as e:
        print(f"❌ Error al recuperar eventos por ciudad: {e}")
        return {"eventos": []}

# --- Ejecución ---
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)