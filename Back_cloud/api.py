from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Any
import boto3
import requests
import uuid
import traceback
from datetime import datetime
from sentence_transformers import SentenceTransformer
from groq import Groq

app = FastAPI(title="Cáritas AI - Back Cloud Core")

# --- 1. CONFIGURACIÓN DE CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- 2. INICIALIZACIÓN DE SERVICIOS ---
print("⏳ Cargando modelos y servicios...")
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
    groq_client = Groq(api_key="TU_API_KEY_DE_GROQ")
except Exception as e:
    print(f"❌ Error al inicializar servicios: {e}")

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

# --- 4. SALVAVIDAS: CREACIÓN DE TODAS LAS TABLAS ---
def init_db():
    tablas_necesarias = {
        'Usuarios': 'id_usuario',
        'Voluntarios': 'id_voluntario',
        'Donantes': 'id_donante',
        'Beneficiarios': 'id_beneficiario'
    }
    try:
        tablas_existentes = dynamodb.meta.client.list_tables()['TableNames']
        for nombre_tabla, pk in tablas_necesarias.items():
            if nombre_tabla not in tablas_existentes:
                print(f"📦 Creando tabla '{nombre_tabla}'...")
                dynamodb.create_table(
                    TableName=nombre_tabla,
                    KeySchema=[{'AttributeName': pk, 'KeyType': 'HASH'}],
                    AttributeDefinitions=[{'AttributeName': pk, 'AttributeType': 'S'}],
                    ProvisionedThroughput={'ReadCapacityUnits': 5, 'WriteCapacityUnits': 5}
                ).wait_until_exists()
                print(f"✅ Tabla '{nombre_tabla}' lista.")
    except Exception as e:
        print(f"⚠️ Error verificando tablas DB. ¿Está Docker corriendo en el puerto 8000? Detalles: {e}")

init_db()

# --- 5. HELPERS ---
def append_user_role(id_usuario: str, nuevo_rol: str):
    """Añade el nuevo rol sin borrar los anteriores en DynamoDB"""
    try:
        table = dynamodb.Table('Usuarios')
        res = table.get_item(Key={'id_usuario': id_usuario})
        if 'Item' in res:
            roles_actuales = res['Item'].get('rol', [])
            if nuevo_rol not in roles_actuales:
                nuevos_roles = [nuevo_rol] if roles_actuales == ["Pendiente"] else roles_actuales + [nuevo_rol]
                table.update_item(
                    Key={'id_usuario': id_usuario},
                    UpdateExpression="SET rol = :r",
                    ExpressionAttributeValues={':r': nuevos_roles}
                )
                print(f"✅ Roles del usuario actualizados a: {nuevos_roles}")
    except Exception as e:
        print(f"⚠️ Error actualizando rol: {e}")

async def sync_to_opensearch(index: str, id_val: str, texto: str):
    try:
        vector = model_embed.encode([texto])[0].tolist()
        payload = {"id": id_val, "vector_field": vector, "texto_busqueda": texto}
        requests.post(f"{OS_URL}/{index}/_doc/{id_val}", json=payload, timeout=2)
    except:
        print(f"⚠️ OpenSearch no disponible para {index}. (Ignorar si no estás probando IA aún)")

# ---------------------------------------------------------
# 6. ENDPOINTS DE AUTENTICACIÓN
# ---------------------------------------------------------

@app.post("/auth/signup")
async def auth_signup(user_data: UserSignUp):
    try:
        # Validación anti-cuelgues de DynamoDB
        if not user_data.email.strip() or not user_data.password.strip():
            raise HTTPException(status_code=400, detail="El email y la contraseña no pueden estar vacíos")

        table = dynamodb.Table('Usuarios')
        user_id = str(uuid.uuid4())
        
        new_user = {
            "id_usuario": user_id,
            "email": user_data.email.strip(),
            "password_hash": f"hashed_{user_data.password.strip()}",
            "rol": user_data.rol,
            "fecha_registro": datetime.now().isoformat()
        }
        
        table.put_item(Item=new_user)
        print(f"👤 Nuevo usuario registrado: {user_data.email}")
        return {"message": "OK", "id_usuario": user_id, "user": new_user}
    
    except HTTPException as he:
        raise he # Dejamos pasar el 400 limpiamente
    except Exception as e:
        print("\n❌ --- ERROR CRÍTICO EN SIGNUP ---")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/auth/login")
async def auth_login(login_data: dict = Body(...)):
    try:
        email_buscado = login_data.get('email', '').strip()
        if not email_buscado:
            raise HTTPException(status_code=400, detail="Por favor, introduce tu email")

        table = dynamodb.Table('Usuarios')
        response = table.scan()
        user = next((item for item in response.get('Items', []) if item.get('email') == email_buscado), None)
        
        if not user:
            print(f"❌ Intento de login fallido: '{email_buscado}' no encontrado")
            raise HTTPException(status_code=404, detail="Usuario no encontrado. ¿Te has registrado?")
            
        print(f"🔑 Login exitoso: {email_buscado}")
        return {"token": "mock-jwt-token", "user": user}
    except HTTPException as he:
        raise he
    except Exception as e:
        print("\n❌ --- ERROR CRÍTICO EN LOGIN ---")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail="Error interno del servidor")

# ---------------------------------------------------------
# 7. ENDPOINTS DE PERFILES
# ---------------------------------------------------------

def clean_dict(d: dict):
    """Limpia strings vacíos que rompen DynamoDB"""
    return {k: (v if v != "" else "N/A") for k, v in d.items()}

@app.post("/profiles/volunteer")
async def create_volunteer_profile(profile: VolunteerProfile):
    try:
        table = dynamodb.Table('Voluntarios')
        item = clean_dict(profile.dict())
        
        # El ID de voluntario es el mismo que el de usuario
        item['id_voluntario'] = profile.id_usuario
        del item['id_usuario']
        
        table.put_item(Item=item)
        append_user_role(profile.id_usuario, "Voluntario")
        
        texto = f"Voluntario {profile.nombre} en {profile.ciudad}. Habilidades: {profile.descripcion_habilidades}"
        await sync_to_opensearch("voluntarios_index", item['id_voluntario'], texto)
        
        return {"status": "OK", "id": item['id_voluntario']}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/profiles/donor")
async def create_donor_profile(profile: DonorProfile):
    try:
        table = dynamodb.Table('Donantes')
        item = clean_dict(profile.dict())
        
        item['id_donante'] = profile.id_usuario
        del item['id_usuario']
        
        table.put_item(Item=item)
        append_user_role(profile.id_usuario, "Donante")
        
        texto = f"Donante {profile.tipo_donante} en {profile.ciudad}. {profile.descripcion}. Prefiere: {', '.join(profile.preferencias_donacion)}"
        await sync_to_opensearch("donantes_index", item['id_donante'], texto)
        
        return {"status": "OK", "id": item['id_donante']}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/profiles/beneficiary")
async def create_beneficiary_profile(profile: BeneficiaryProfile):
    try:
        table = dynamodb.Table('Beneficiarios')
        item = clean_dict(profile.dict())
        
        item['id_beneficiario'] = profile.id_usuario
        del item['id_usuario']
        
        table.put_item(Item=item)
        append_user_role(profile.id_usuario, "Beneficiario")
        
        texto = f"Situación: {profile.resumen_situacion}. Vivienda: {profile.condiciones_vivienda}"
        await sync_to_opensearch("beneficiarios_index", item['id_beneficiario'], texto)
        
        return {"status": "OK", "id": item['id_beneficiario']}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

# --- Ejecución ---
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)