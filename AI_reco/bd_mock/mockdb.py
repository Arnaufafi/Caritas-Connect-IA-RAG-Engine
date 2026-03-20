import boto3
import uuid
import requests
import json
import csv
import os
from sentence_transformers import SentenceTransformer

# ---------------------------------------------------------
# 0. CONFIGURACIÓN E INICIALIZACIÓN
# ---------------------------------------------------------

print("⏳ Cargando modelo de Inteligencia Artificial (MiniLM-L12)...")
model_embed = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')

dynamodb = boto3.resource(
    'dynamodb', 
    endpoint_url='http://localhost:8000', 
    region_name='eu-west-1', 
    aws_access_key_id='mock', 
    aws_secret_access_key='mock'
)

OS_URL = "http://localhost:9200"

# ---------------------------------------------------------
# 1. FUNCIONES DE BASE DE DATOS Y RAG
# ---------------------------------------------------------

def crear_tabla_dynamo(nombre_tabla, nombre_pk):
    try:
        table = dynamodb.create_table(
            TableName=nombre_tabla,
            KeySchema=[{'AttributeName': nombre_pk, 'KeyType': 'HASH'}],
            AttributeDefinitions=[{'AttributeName': nombre_pk, 'AttributeType': 'S'}],
            ProvisionedThroughput={'ReadCapacityUnits': 5, 'WriteCapacityUnits': 5}
        )
        table.wait_until_exists()
        print(f"✅ [DynamoDB] Tabla '{nombre_tabla}' creada.")
    except Exception:
        print(f"⚠️ [DynamoDB] La tabla '{nombre_tabla}' ya existe.")

def crear_indice_opensearch(nombre_indice):
    settings = {
        "settings": {"index": {"knn": True, "knn.algo_param.ef_search": 100}},
        "mappings": {
            "properties": {
                "id": {"type": "keyword"},
                "vector_field": {
                    "type": "knn_vector",
                    "dimension": 384, 
                    "method": {"name": "hnsw", "space_type": "l2", "engine": "lucene"}
                },
                "texto_busqueda": {"type": "text"}
            }
        }
    }
    requests.delete(f"{OS_URL}/{nombre_indice}")
    response = requests.put(f"{OS_URL}/{nombre_indice}", json=settings, headers={'Content-Type': 'application/json'})
    if response.status_code == 200:
        print(f"✅ [OpenSearch] Índice '{nombre_indice}' preparado.")
    else:
        print(f"❌ [OpenSearch] Error: {response.text}")

def insertar_dual(tabla_dynamo, index_os, item_dict, id_key, texto_para_vectorizar):
    dynamodb.Table(tabla_dynamo).put_item(Item=item_dict)
    
    if index_os and texto_para_vectorizar:
        vector = model_embed.encode([texto_para_vectorizar])[0].tolist()
        payload_os = {
            "id": item_dict[id_key],
            "vector_field": vector,
            "texto_busqueda": texto_para_vectorizar
        }
        requests.post(f"{OS_URL}/{index_os}/_doc/{item_dict[id_key]}", json=payload_os)

# ---------------------------------------------------------
# 2. FUNCIONES DE LECTURA DE CSV
# ---------------------------------------------------------

def limpiar_diccionario(d):
    return {k.strip(): v.strip() for k, v in d.items() if k and k.strip() and v and v.strip()}

def abrir_csv_seguro(ruta):
    """Intenta abrir el CSV con diferentes encodings para evitar errores de Excel"""
    for encoding in ['utf-8-sig', 'latin1', 'utf-8']:
        try:
            with open(ruta, mode='r', encoding=encoding) as f:
                return list(csv.DictReader(f))
        except UnicodeDecodeError:
            continue
    return []

def cargar_csv_rag(ruta_archivo, tabla_dynamo, index_os, id_key, func_texto_rag):
    print(f"📂 Procesando {tabla_dynamo}...")
    filas = abrir_csv_seguro(ruta_archivo)
    if not filas:
        print(f"❌ No se pudo leer {ruta_archivo}")
        return

    contador = 0
    for fila in filas:
        item_limpio = limpiar_diccionario(fila)
        if not item_limpio: continue
        
        if id_key not in item_limpio or not item_limpio[id_key]:
            item_limpio[id_key] = str(uuid.uuid4())
            
        texto_rag = func_texto_rag(item_limpio)
        insertar_dual(tabla_dynamo, index_os, item_limpio, id_key, texto_rag)
        contador += 1
    print(f"✔️ {contador} registros en {tabla_dynamo}.")

def cargar_usuarios_csv(ruta):
    print(f"📂 Cargando Usuarios...")
    filas = abrir_csv_seguro(ruta)
    tabla = dynamodb.Table('Usuarios')
    contador = 0
    for fila in filas:
        item = limpiar_diccionario(fila)
        if item:
            tabla.put_item(Item=item)
            contador += 1
    print(f"✔️ {contador} usuarios cargados.")

def cargar_sedes_csv(ruta_archivo):
    print(f"📂 Procesando Sedes Reales...")
    # Para este archivo usamos reader normal por su estructura especial de cabeceras
    try:
        with open(ruta_archivo, mode='r', encoding='utf-8-sig') as f:
            lector = list(csv.reader(f))
    except:
        with open(ruta_archivo, mode='r', encoding='latin1') as f:
            lector = list(csv.reader(f))
            
    encabezados = []
    for fila in lector:
        if fila and "CÀRITAS" in fila[0]:
            encabezados = fila
            break
            
    tabla_sedes = dynamodb.Table('Sedes_Caritas')
    contador = 0
    for fila in lector:
        if not fila or len(fila) < 2 or not fila[1].strip() or "CÀRITAS" in fila[0]: 
            continue
        item_limpio = limpiar_diccionario(dict(zip(encabezados, fila)))
        if item_limpio:
            item_limpio['id_sede'] = str(uuid.uuid4())
            tabla_sedes.put_item(Item=item_limpio)
            contador += 1
    print(f"✔️ {contador} sedes cargadas.")

# ---------------------------------------------------------
# 3. EJECUCIÓN: CREACIÓN DE ESTRUCTURAS
# ---------------------------------------------------------

print("\n--- INICIANDO PREPARACIÓN DE BASES DE DATOS ---")

tablas_config = {
    'Usuarios': 'id_usuario',
    'Voluntarios': 'id_voluntario',
    'Donantes': 'id_donante',
    'Eventos': 'id_evento',
    'Campanas_Donacion': 'id_campana',
    'Inscripciones_Voluntariado': 'id_inscripcion',
    'Registro_Donaciones': 'id_donacion',
    'Beneficiarios': 'id_beneficiario',
    'Inventario_Objetos': 'id_objeto',
    'Sedes_Caritas': 'id_sede'
}

for tabla, pk in tablas_config.items():
    crear_tabla_dynamo(tabla, pk)

indices_os = ['beneficiarios_index', 'voluntarios_index', 'donantes_index', 'eventos_index', 'campanas_index', 'objetos_index']
for indice in indices_os:
    crear_indice_opensearch(indice)

# ---------------------------------------------------------
# 4. EJECUCIÓN: CARGA DESDE LA CARPETA 'data'
# ---------------------------------------------------------

print("\n--- CARGANDO DATOS DESDE CSV ---")

# 1. Usuarios (Sin RAG)
cargar_usuarios_csv('data/usuarios.csv')

# 2. Voluntarios (Con RAG)
cargar_csv_rag(
    ruta_archivo='data/voluntarios.csv',
    tabla_dynamo='Voluntarios',
    index_os='voluntarios_index',
    id_key='id_voluntario',
    func_texto_rag=lambda r: f"{r.get('descripcion_habilidades', '')} en {r.get('ciudad', '')}"
)

# 3. Donantes (Con RAG)
cargar_csv_rag(
    ruta_archivo='data/donantes.csv',
    tabla_dynamo='Donantes',
    index_os='donantes_index',
    id_key='id_donante',
    func_texto_rag=lambda r: f"{r.get('descripcion', '')} Preferencias: {r.get('preferencias_donacion', '')} en {r.get('ciudad', '')}"
)

# 4. Campañas (Con RAG)
cargar_csv_rag(
    ruta_archivo='data/campañas.csv',
    tabla_dynamo='Campanas_Donacion',
    index_os='campanas_index',
    id_key='id_campana',
    func_texto_rag=lambda r: f"{r.get('titulo', '')}: {r.get('descripcion_necesidad', '')}"
)

# 5. Eventos (Con RAG)
cargar_csv_rag(
    ruta_archivo='data/eventos.csv',
    tabla_dynamo='Eventos',
    index_os='eventos_index',
    id_key='id_evento',
    func_texto_rag=lambda r: f"{r.get('titulo', '')} en {r.get('ciudad', '')} {r.get('codigo_postal', '')}. {r.get('descripcion_detallada', '')}"
)

# 6. Objetos (Con RAG)
cargar_csv_rag(
    ruta_archivo='data/objetos.csv',
    tabla_dynamo='Inventario_Objetos',
    index_os='objetos_index',
    id_key='id_objeto',
    func_texto_rag=lambda r: f"{r.get('nombre', '')}: {r.get('descripcion', '')}"
)

# 7. Beneficiarios (Con RAG)
cargar_csv_rag(
    ruta_archivo='data/beneficiarios.csv',
    tabla_dynamo='Beneficiarios',
    index_os='beneficiarios_index',
    id_key='id_beneficiario',
    func_texto_rag=lambda r: f"{r.get('resumen_situacion', '')} {r.get('condiciones_vivienda', '')}"
)

# 8. Sedes Reales
cargar_sedes_csv('data/adreces_i_telefons.csv')

print("\n🚀 ¡TODO EL SISTEMA LISTO Y POBLADO!")