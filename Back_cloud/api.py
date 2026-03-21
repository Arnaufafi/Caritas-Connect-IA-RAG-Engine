from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
import boto3
import requests
import uuid
from sentence_transformers import SentenceTransformer
from groq import Groq

app = FastAPI(title="Cáritas AI - API Core")

# --- Configuraciones e Inicialización ---
model_embed = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')
dynamodb = boto3.resource('dynamodb', endpoint_url='http://localhost:8000', region_name='eu-west-1')
OS_URL = "http://localhost:9200"
groq_client = Groq(api_key="TU_API_KEY_DE_GROQ")

# --- Modelos Pydantic ---
class User(BaseModel):
    id_usuario: str
    email: str
    rol: List[str]
    nombre: str

class MatchRequest(BaseModel):
    id_actor: str # ID del Voluntario, Donante o Beneficiario

# ---------------------------------------------------------
# 1. AUTENTICACIÓN Y USUARIOS
# ---------------------------------------------------------

@app.post("/auth/login")
async def auth_login(login_data: dict):
    # Aquí iría la lógica de verificación de password_hash
    table = dynamodb.Table('Usuarios')
    response = table.get_item(Key={'id_usuario': login_data['id_usuario']})
    if 'Item' not in response:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return {"token": "mock-jwt-token", "user": response['Item']}

@app.get("/users", response_model=List[User])
async def get_users():
    table = dynamodb.Table('Usuarios')
    return table.scan()['Items']

# ---------------------------------------------------------
# 2. GESTIÓN DE PERFILES (Dual Write)
# ---------------------------------------------------------

async def sync_to_opensearch(index, id_val, texto):
    vector = model_embed.encode([texto])[0].tolist()
    payload = {"id": id_val, "vector_field": vector, "texto_busqueda": texto}
    requests.post(f"{OS_URL}/{index}/_doc/{id_val}", json=payload)

@app.put("/volunteers/{id_voluntario}")
async def update_volunteer(id_voluntario: str, data: dict):
    table = dynamodb.Table('Voluntarios')
    # Guardar en Dynamo
    table.put_item(Item=data)
    # Sincronizar vector en OpenSearch (Habilidades + Ciudad)
    texto_rag = f"{data.get('descripcion_habilidades')} en {data.get('ciudad')}"
    await sync_to_opensearch('voluntarios_index', id_voluntario, texto_rag)
    return {"status": "updated"}

# ---------------------------------------------------------
# 3. EVENTOS Y CAMPAÑAS
# ---------------------------------------------------------

@app.post("/events/volunteer")
async def create_volunteer_event(event: dict):
    event['id_evento'] = str(uuid.uuid4())
    table = dynamodb.Table('Eventos')
    table.put_item(Item=event)
    # Vectorizar para RAG
    texto_rag = f"{event['titulo']}. {event['descripcion_detallada']}"
    await sync_to_opensearch('eventos_index', event['id_evento'], texto_rag)
    return event

# ---------------------------------------------------------
# 4. MOTORES DE IA (RAG CORE)
# ---------------------------------------------------------

def get_ai_justification(prompt_context):
    chat_completion = groq_client.chat.completions.create(
        messages=[{"role": "user", "content": prompt_context}],
        model="llama3-8b-8192",
    )
    return chat_completion.choices[0].message.content

@app.post("/predict/volunteer-match")
async def predict_volunteer_match(request: MatchRequest):
    # 1. Obtener perfil del voluntario de Dynamo
    vol_table = dynamodb.Table('Voluntarios')
    vol = vol_table.get_item(Key={'id_voluntario': request.id_actor})['Item']
    
    # 2. Buscar eventos similares en OpenSearch (k-NN)
    vector = model_embed.encode([f"{vol['descripcion_habilidades']} en {vol['ciudad']}"])[0].tolist()
    query = {
        "size": 2,
        "query": {"knn": {"vector_field": {"vector": vector, "k": 2}}}
    }
    os_res = requests.post(f"{OS_URL}/eventos_index/_search", json=query).json()
    
    matches = []
    for hit in os_res['hits']['hits']:
        # 3. Generar justificación con LLM
        contexto = f"Voluntario: {vol['nombre']}, habilidades: {vol['descripcion_habilidades']}. Evento: {hit['_source']['texto_busqueda']}. Escribe una invitación breve y motivadora."
        justification = get_ai_justification(contexto)
        
        matches.append({
            "id_evento": hit['_id'],
            "match_percentage": round(hit['_score'] * 100, 2),
            "justification": justification
        })
    
    return {"eventos": matches}

@app.post("/predict/beneficiary-objects")
async def predict_beneficiary_objects(request: MatchRequest):
    # 1. Obtener situación del beneficiario
    ben_table = dynamodb.Table('Beneficiarios')
    ben = ben_table.get_item(Key={'id_beneficiario': request.id_actor})['Item']
    
    # 2. Buscar objetos en inventario que cubran la necesidad
    vector = model_embed.encode([f"{ben['resumen_situacion']} {ben['condiciones_vivienda']}"])[0].tolist()
    query = {
        "size": 3,
        "query": {"knn": {"vector_field": {"vector": vector, "k": 3}}}
    }
    os_res = requests.post(f"{OS_URL}/objetos_index/_search", json=query).json()
    
    recursos = []
    for hit in os_res['hits']['hits']:
        # 3. Justificación con IA
        contexto = f"Situación: {ben['resumen_situacion']}. Recurso: {hit['_source']['texto_busqueda']}. Explica brevemente por qué se asigna este recurso."
        recursos.append({
            "id_objeto": hit['_id'],
            "nombre": hit['_source']['texto_busqueda'].split('.')[0],
            "justification": get_ai_justification(contexto)
        })
        
    return {"recursos_asignados": {"objetos": recursos}}

# --- Ejecución ---
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)